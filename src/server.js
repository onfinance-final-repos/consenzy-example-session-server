// The example apps' backend. It does the two things an app must never do itself, because both need an org API key:
//   POST /session        mint a short-lived principal session (cps_…) for the signed-in customer
//   POST /consent-check  ask the consent ledger whether a purpose is allowed before processing
// In demo mode (the default) it also serves an in-memory mock of the principal API under /v1/me, so the apps run
// without any Consenzy organisation. In live mode it calls your Consenzy deployment with each organisation's own key.
//
// Live mode serves one organisation (CONSENZY_API_KEY) or several (CONSENZY_ORGS_FILE). With several, each has its own
// routes under /o/<slug> (/o/<slug>/session, /o/<slug>/consent-check, /o/<slug>/demo-customers), so an app picks the
// organisation by the session server URL it is given (https://host/o/<slug>); the routes at / serve the default one.
//
// It also serves the web example: a net-banking site at /o/<slug>/ (web/), which signs customers in through these same
// routes and shows Consenzy's drop-in consent widgets. In live mode the browser reaches Consenzy's /v1/me through
// /consenzy/v1/me on this server (see the relay below), so the site works on any tunnel URL without a CORS change.
import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createMockStore, mockPrincipalApi } from './mock.js';

const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/;
const WEB_DIR = fileURLToPath(new URL('../web/', import.meta.url));
// Request and response headers the /v1/me relay passes on; nothing else crosses (no cookies, no forwarded hosts).
const RELAY_REQUEST_HEADERS = ['content-type', 'accept', 'accept-language', 'idempotency-key', 'user-agent'];
const RELAY_RESPONSE_HEADERS = ['content-type', 'retry-after'];

// Demo mode brands the OnFinance demo organisations' paths like the live ones, so an app themed for /o/onfi-demo-nbfc
// looks the same before and after the server is switched to live mode. Any other path gets the fictional Demo Bank.
const DEMO_DIRECTORY = {
  'onfi-demo-bank': { name: 'OnFi Demo Bank', re_type: 'Bank' },
  'onfi-demo-nbfc': { name: 'OnFi Demo Finance', re_type: 'NBFC' },
  'onfi-demo-insurance': { name: 'OnFi Demo Life Insurance', re_type: 'Insurer' },
  'onfi-demo-amc': { name: 'OnFi Demo Mutual Fund', re_type: 'AMC' },
  'onfi-demo-payments': { name: 'OnFi Demo Pay', re_type: 'Payments' }
};

/**
 * @typedef {object} Org
 * @property {string} slug
 * @property {string} name
 * @property {string} [reType]
 * @property {string} [apiKey]          live mode only, server-side only
 * @property {{external_ref: string, label: string, acts_through_guardian: boolean}[]} [customers]
 * @property {string[]} allowedExternalRefs which customers this example may mint sessions for
 */

/**
 * @param {object} config
 * @param {'demo'|'live'} config.mode
 * @param {string} [config.baseUrl]      CONSENZY_BASE_URL (live mode)
 * @param {string} [config.apiKey]       CONSENZY_API_KEY (live mode, one organisation; server-side only)
 * @param {Org[]} [config.orgs]          live mode, several organisations (CONSENZY_ORGS_FILE)
 * @param {string} [config.defaultOrg]   the slug the routes at / serve (default: the first)
 * @param {string[]} config.allowedExternalRefs which customers this example may mint sessions for (one organisation)
 * @param {string} [config.publicUrl]   demo mode: the URL the apps should use for the mock API (default: the request's host)
 * @param {boolean} [config.trustProxy] TRUST_PROXY=1: honour X-Forwarded-Proto / -Host (behind a tunnel)
 * @param {string[]} [config.corsOrigins] CORS_ORIGINS: browser origins allowed in development (e.g. Expo web)
 * @param {typeof fetch} [config.fetch]
 */
export function createApp(config) {
  const app = express();
  app.disable('x-powered-by');
  // Behind a tunnel or reverse proxy (TRUST_PROXY=1), take the scheme and host from X-Forwarded-* so the URLs this
  // server prints are the https ones the phone reaches.
  if (config.trustProxy) app.set('trust proxy', true);
  // CORS_ORIGINS: only for running an example app in a browser during development (e.g. Expo web on
  // http://localhost:8081). Mobile apps need no CORS. Exact origins only; nothing by default.
  if (config.corsOrigins?.length) {
    app.use((req, res, next) => {
      const origin = req.get('origin');
      if (origin && config.corsOrigins.includes(origin)) {
        res.set({
          'access-control-allow-origin': origin,
          vary: 'Origin',
          // The SDK sends authorization, idempotency-key and friends to the demo /v1/me: echo what the browser asks.
          'access-control-allow-headers': req.get('access-control-request-headers') || 'content-type',
          'access-control-allow-methods': 'GET, POST'
        });
        if (req.method === 'OPTIONS') return res.status(204).end();
      }
      next();
    });
  }
  const store = config.mode === 'demo' ? createMockStore() : null;
  const doFetch = config.fetch ?? fetch;

  // Live mode: the web example's path to Consenzy's principal API. A real site registers its origin on its web
  // application in Consenzy (Settings › Applications › allowed origins) and calls Consenzy directly; this demo relays
  // instead, because a quick tunnel's URL changes on every restart. Only /v1/me, only with a principal session token
  // (Bearer cps_…), which can act for one customer and nothing else; this server's org keys are never used here.
  // Registered before express.json so the body is passed on byte for byte.
  if (!store) {
    app.use('/consenzy/v1/me', express.raw({ type: () => true, limit: '64kb' }), async (req, res) => {
      const auth = req.get('authorization') ?? '';
      if (!/^Bearer cps_[A-Za-z0-9._~+/=-]+$/.test(auth)) return res.status(401).json({ detail: 'a principal session (Bearer cps_…) is required' });
      if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ detail: 'method not allowed' });
      const target = new URL(`/v1/me${req.url.replace(/^\/(?=\?|$)/, '')}`, config.baseUrl);
      // new URL resolves ../ and %2e%2e: whatever was asked for must still be inside /v1/me.
      if (target.pathname !== '/v1/me' && !target.pathname.startsWith('/v1/me/')) return res.status(404).json({ detail: 'not found' });
      const headers = { authorization: auth };
      for (const h of RELAY_REQUEST_HEADERS) {
        const v = req.get(h);
        if (v) headers[h] = v;
      }
      let upstream;
      try {
        upstream = await doFetch(target, {
          method: req.method,
          headers,
          body: req.method === 'POST' && Buffer.isBuffer(req.body) && req.body.length ? req.body : undefined,
          redirect: 'error',
          signal: AbortSignal.timeout(20_000)
        });
      } catch {
        return res.status(502).json({ detail: 'Consenzy is unreachable' });
      }
      res.status(upstream.status).set('cache-control', 'no-store');
      for (const h of RELAY_RESPONSE_HEADERS) {
        const v = upstream.headers.get(h);
        if (v) res.set(h, v);
      }
      res.send(Buffer.from(await upstream.arrayBuffer()));
    });
  }
  app.use(express.json({ limit: '32kb' }));
  // The web example's scripts and styles (the page itself is served per organisation at /o/<slug>/).
  app.use('/web', express.static(WEB_DIR, { index: false, fallthrough: false, setHeaders: (res) => res.set('x-content-type-options', 'nosniff') }));

  /** @type {Org[]} */
  const orgs = store
    ? [{ slug: 'demo', name: 'Demo Bank', allowedExternalRefs: [...config.allowedExternalRefs] }]
    : config.orgs?.length
      ? config.orgs
      : [{ slug: 'default', name: 'Consenzy organisation', apiKey: config.apiKey, allowedExternalRefs: [...config.allowedExternalRefs] }];
  const bySlug = new Map(orgs.map((o) => [o.slug, o]));
  // Customers who opened an account earlier (SIGNUPS_FILE, live mode): back on each organisation's sign-in list.
  const signups = !store && config.signupsFile ? readSignups(config.signupsFile) : {};
  for (const [slug, list] of Object.entries(signups)) {
    const org = bySlug.get(slug);
    if (!org) continue;
    for (const c of list) addCustomer(org, c);
  }
  let signupCount = 0;
  const defaultOrg = bySlug.get(config.defaultOrg) ?? orgs[0];
  const multi = !store && orgs.length > 1;

  app.get('/healthz', (_req, res) => res.json({ ok: true, mode: config.mode, ...(multi ? { organizations: orgs.length } : {}) }));

  // The organisations this server serves and the session server URL to give each app. Never a key.
  app.get('/orgs', (req, res) => res.json(orgs.map((o) => orgInfo(req, o))));

  app.get('/', (req, res) => {
    const rows = orgs
      .map((o) => {
        const i = orgInfo(req, o);
        const site = `${originOf(req)}/o/${o.slug}/`;
        return (
          `<tr><td>${esc(o.name)}${o.reType ? ` <small>(${esc(o.reType)})</small>` : ''}</td><td><code>${esc(i.session_server_url)}</code></td>` +
          `<td><a href="${esc(site)}">Open the web bank</a></td></tr>`
        );
      })
      .join('');
    res
      .type('html')
      .set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'")
      .send(
        `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Consenzy session server</title>` +
          `<style>body{font:15px system-ui;margin:16px;max-width:720px}td{padding:8px 6px;border-top:1px solid #ddd;vertical-align:top}code{word-break:break-all}</style>` +
          `<h1>Consenzy session server</h1><p>Mode: ${esc(config.mode)}. Paste an organisation's URL into the app's <b>Session server URL</b>, or open its web bank in any browser.</p>` +
          `<table>${rows}</table>`
      );
  });

  const routes = express.Router();

  // The web example (web/index.html): a net-banking site for this organisation. It calls the routes below with
  // X-Consenzy-App: web, and Consenzy's /v1/me on this same origin (demo: the mock; live: the relay above).
  const connectSrc = ["'self'", ...(config.publicUrl ? [new URL(config.publicUrl).origin] : [])].join(' ');
  routes.get('/', (_req, res) => {
    res.sendFile('index.html', {
      root: WEB_DIR,
      headers: {
        'content-security-policy': `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src ${connectSrc}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
        'referrer-policy': 'no-referrer',
        'x-content-type-options': 'nosniff',
        'cache-control': 'no-cache'
      }
    });
  });

  // Who the app is talking to, for its branding: {slug, name, re_type}. Never a key.
  routes.get('/organization', (req, res) => {
    const org = req.consenzyOrg;
    if (store) {
      const known = DEMO_DIRECTORY[req.consenzySlug];
      return res.json(known ? { slug: req.consenzySlug, ...known } : { slug: 'demo', name: 'Demo Bank', re_type: 'Bank' });
    }
    res.json({ slug: org.slug, name: org.name, re_type: org.reType ?? null });
  });

  // Demo customers the apps offer on their sign-in screen (synthetic).
  routes.get('/demo-customers', (req, res) => {
    const org = req.consenzyOrg;
    if (store) {
      return res.json(store.principals.map(({ external_ref, label, acts_through_guardian }) => ({ external_ref, label, acts_through_guardian })));
    }
    const customers = org.customers?.length
      ? org.customers
      : org.allowedExternalRefs.map((external_ref) => ({ external_ref, label: external_ref, acts_through_guardian: false }));
    // The apps show the organisation's name (GET /organization) above this list, so labels stay just the customer.
    res.json(customers);
  });

  // Replace this with your own authentication: derive external_ref from the signed-in user, never trust the client.
  // The allow-list stops this example from becoming an open session-minting service.
  routes.post('/session', async (req, res) => {
    const org = req.consenzyOrg;
    const { external_ref, acting_as = 'data_principal' } = req.body ?? {};
    if (typeof external_ref !== 'string' || !org.allowedExternalRefs.includes(external_ref))
      return res.status(403).json({ detail: 'unknown customer' });
    if (!['data_principal', 'guardian'].includes(acting_as)) return res.status(422).json({ detail: 'acting_as must be data_principal or guardian' });
    const mintBody = { external_ref, acting_as, ttl_seconds: 900 };
    if (store) {
      const out = store.mint(mintBody);
      if (out.status !== 201) return res.status(out.status).json(out.body);
      return res.json({ ...out.body, base_url: config.publicUrl ?? originOf(req), mode: 'demo' });
    }
    const caller = appOf(req);
    const upstream = await callConsenzy(org, '/v1/principal-sessions', mintBody, caller);
    if (upstream.status !== 201) return res.status(upstream.status === 404 ? 404 : 502).json({ detail: upstream.body?.detail ?? 'session mint failed' });
    // The web example reaches /v1/me through this server's relay (same origin); the apps go to Consenzy directly.
    return res.json({ ...upstream.body, base_url: caller === 'web' ? `${originOf(req)}/consenzy` : config.baseUrl, mode: 'live' });
  });

  routes.post('/consent-check', async (req, res) => {
    const org = req.consenzyOrg;
    const { external_ref, purpose_code } = req.body ?? {};
    if (typeof external_ref !== 'string' || !org.allowedExternalRefs.includes(external_ref))
      return res.status(403).json({ detail: 'unknown customer' });
    if (typeof purpose_code !== 'string' || !purpose_code) return res.status(422).json({ detail: 'purpose_code is required' });
    if (store) {
      const out = store.check({ external_ref, purpose_code });
      return res.status(out.status).json(out.body);
    }
    const upstream = await callConsenzy(org, '/v1/consents/check', { external_ref, purpose_code }, appOf(req));
    if (upstream.status !== 200) return res.status(502).json({ detail: upstream.body?.detail ?? 'consent check failed' });
    return res.json(upstream.body);
  });

  // "Open an account": creates the customer (a Data Principal) in the organisation and puts them on its sign-in list.
  // Demo mode adds them to the mock; live mode calls POST /v1/principals with the organisation's key (config:write).
  // Replace with your own onboarding: this example trusts what the app sends and only caps how many it accepts.
  routes.post('/signup', async (req, res) => {
    const org = req.consenzyOrg;
    const parsed = parseSignup(req.body);
    if (parsed.error) return res.status(422).json({ detail: parsed.error });
    if (signupCount >= (config.maxSignups ?? 200)) return res.status(429).json({ detail: 'too many new accounts on this server; restart it or raise MAX_SIGNUPS' });
    const { full_name, phone, email, preferred_language } = parsed.value;
    const external_ref = newExternalRef();
    const customer = { external_ref, label: `${full_name} (new customer)`, acts_through_guardian: false };
    if (store) {
      store.addPrincipal({ external_ref, label: customer.label, preferred_language });
    } else {
      const upstream = await callConsenzy(org, '/v1/principals', { external_ref, full_name, phone, ...(email ? { email } : {}), preferred_language }, appOf(req));
      if (upstream.status === 403) return res.status(502).json({ detail: "this server's key cannot create customers (it needs config:write)" });
      if (upstream.status === 422) return res.status(422).json({ detail: detailText(upstream.body?.detail) ?? 'Consenzy refused these details' });
      if (upstream.status !== 201) return res.status(502).json({ detail: detailText(upstream.body?.detail) ?? 'could not open the account' });
      if (config.signupsFile) {
        (signups[org.slug] ??= []).push(customer);
        writeFileSync(config.signupsFile, JSON.stringify(signups, null, 2), { mode: 0o600 });
      }
    }
    signupCount += 1;
    addCustomer(org, customer);
    res.status(201).json(customer);
  });

  // Demo mode accepts any organisation path (/o/onfi-demo-bank, …) and serves the mock for it, so the URL an app is given
  // today keeps working when the server is restarted in live mode with those organisations.
  {
    app.use(
      '/o/:slug',
      (req, res, next) => {
        const org = store ? (SLUG.test(req.params.slug) ? defaultOrg : undefined) : bySlug.get(req.params.slug);
        if (!org) return res.status(404).json({ detail: 'unknown organisation' });
        req.consenzyOrg = org;
        req.consenzySlug = req.params.slug;
        next();
      },
      routes
    );
  }
  app.use((req, _res, next) => {
    req.consenzyOrg = defaultOrg;
    next();
  }, routes);

  if (store) app.use('/v1/me', mockPrincipalApi(store));
  app.use((_req, res) => res.status(404).json({ detail: 'not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => res.status(err.status ?? 500).json({ detail: err.status ? err.message : 'internal error' }));

  // The URL the caller reached this server at (the forwarded host behind a tunnel when TRUST_PROXY is set).
  function originOf(req) {
    const forwarded = config.trustProxy ? req.get('x-forwarded-host')?.split(',')[0].trim() : undefined;
    return `${req.protocol}://${forwarded || req.get('host')}`;
  }

  function addCustomer(org, c) {
    if (org.allowedExternalRefs.includes(c.external_ref)) return;
    org.allowedExternalRefs.push(c.external_ref);
    if (org.customers) org.customers.push(c);
    else if (!store) org.customers = org.allowedExternalRefs.filter((r) => r !== c.external_ref).map((r) => ({ external_ref: r, label: r, acts_through_guardian: false })).concat(c);
  }

  function orgInfo(req, o) {
    const origin = originOf(req);
    return {
      slug: o.slug,
      name: o.name,
      ...(o.reType ? { re_type: o.reType } : {}),
      default: o === defaultOrg,
      session_server_url: multi ? `${origin}/o/${o.slug}` : origin
    };
  }

  // The key for this call: the calling app's own key (X-Consenzy-App) when the organisation has one, else its own.
  async function callConsenzy(org, path, body, app) {
    const key = (app && org.appKeys?.[app]) || org.apiKey;
    let r;
    try {
      r = await doFetch(new URL(path, config.baseUrl), {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(10_000)
      });
    } catch {
      return { status: 599, body: { detail: 'Consenzy is unreachable' } };
    }
    let json = null;
    try {
      json = await r.json();
    } catch {
      /* empty or non-JSON body */
    }
    return { status: r.status, body: json };
  }

  return app;
}

const NAME_MAX = 200;

/** {full_name, phone, email?, preferred_language?} → normalised values, or the first problem in plain words. */
export function parseSignup(body) {
  const full_name = typeof body?.full_name === 'string' ? body.full_name.trim().replace(/\s+/g, ' ') : '';
  if (!full_name) return { error: 'Enter your full name.' };
  if (full_name.length > NAME_MAX) return { error: `Your name must be ${NAME_MAX} characters or fewer.` };
  const digits = typeof body?.phone === 'string' ? body.phone.replace(/[\s-]/g, '') : '';
  const m = /^(?:\+91|0)?([6-9]\d{9})$/.exec(digits);
  if (!m) return { error: 'Enter a 10-digit Indian mobile number.' };
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address, or leave it empty.' };
  const preferred_language = body?.preferred_language === 'hi' ? 'hi' : 'en';
  return { value: { full_name, phone: `+91${m[1]}`, email: email || null, preferred_language } };
}

/** CUST- and 8 characters a person can read out (no 0/O, 1/I). */
function newExternalRef() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return `CUST-${[...randomBytes(8)].map((b) => alphabet[b % alphabet.length]).join('')}`;
}

function detailText(detail) {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg);
  return null;
}

function readSignups(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/**
 * Parses the CONSENZY_ORGS_FILE document (written by demo-orgs/seed_demo_orgs.py):
 * {"base_url", "default_org"?, "orgs": [{"slug", "name", "re_type"?, "api_key", "customers": [{"external_ref", "label",
 * "acts_through_guardian"}]}]}
 */
/**
 * The apps that may name themselves in the X-Consenzy-App header. In Consenzy each one is a registered application
 * (Settings › Applications) with its own API key, so the sessions it mints, and the consents and requests given in
 * them, record which app they came from.
 */
export const APP_KINDS = ['flutter', 'react_native', 'android', 'ios', 'web'];

/** The calling app, from X-Consenzy-App; undefined when absent or unknown (the organisation's own key is used). */
export function appOf(req) {
  const app = String(req.get('x-consenzy-app') ?? '').trim().toLowerCase();
  return APP_KINDS.includes(app) ? app : undefined;
}

export function orgsFromDocument(doc) {
  if (!doc || !Array.isArray(doc.orgs) || doc.orgs.length === 0) throw new Error('CONSENZY_ORGS_FILE: "orgs" must be a non-empty list');
  const seen = new Set();
  const orgs = doc.orgs.map((o, i) => {
    const where = `CONSENZY_ORGS_FILE orgs[${i}]`;
    if (typeof o.slug !== 'string' || !SLUG.test(o.slug)) throw new Error(`${where}: slug must match ${SLUG}`);
    if (seen.has(o.slug)) throw new Error(`${where}: duplicate slug ${o.slug}`);
    seen.add(o.slug);
    if (typeof o.api_key !== 'string' || !o.api_key.startsWith('cdm_')) throw new Error(`${where} (${o.slug}): api_key must be an org API key (cdm_…)`);
    if (!Array.isArray(o.customers) || o.customers.length === 0) throw new Error(`${where} (${o.slug}): customers must be a non-empty list`);
    const customers = o.customers.map((c) => ({
      external_ref: String(c.external_ref),
      label: String(c.label ?? c.external_ref),
      acts_through_guardian: c.acts_through_guardian === true
    }));
    const appKeys = {};
    if (o.app_keys !== undefined) {
      if (!o.app_keys || typeof o.app_keys !== 'object' || Array.isArray(o.app_keys)) throw new Error(`${where} (${o.slug}): app_keys must be an object`);
      for (const [app, key] of Object.entries(o.app_keys)) {
        if (!APP_KINDS.includes(app)) throw new Error(`${where} (${o.slug}): app_keys.${app} is not one of ${APP_KINDS.join(', ')}`);
        if (typeof key !== 'string' || !key.startsWith('cdm_')) throw new Error(`${where} (${o.slug}): app_keys.${app} must be an org API key (cdm_…)`);
        appKeys[app] = key;
      }
    }
    return {
      slug: o.slug,
      name: String(o.name ?? o.slug),
      reType: o.re_type ? String(o.re_type) : undefined,
      apiKey: o.api_key,
      appKeys,
      customers,
      allowedExternalRefs: customers.map((c) => c.external_ref)
    };
  });
  if (doc.default_org !== undefined && !seen.has(doc.default_org)) throw new Error(`CONSENZY_ORGS_FILE: default_org ${doc.default_org} is not in orgs`);
  return { baseUrl: doc.base_url, orgs, defaultOrg: doc.default_org };
}

/** Reads the configuration from the environment. Demo mode unless CONSENZY_MODE=live. */
export function configFromEnv(env = process.env, readFile = (p) => readFileSync(p, 'utf8')) {
  const mode = env.CONSENZY_MODE === 'live' ? 'live' : 'demo';
  const allowedExternalRefs = (env.ALLOWED_EXTERNAL_REFS ?? 'CUST-DEMO-0001,CUST-DEMO-CHILD-7')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const config = {
    mode,
    baseUrl: env.CONSENZY_BASE_URL,
    apiKey: env.CONSENZY_API_KEY,
    allowedExternalRefs,
    publicUrl: env.PUBLIC_URL || undefined,
    trustProxy: env.TRUST_PROXY === '1' || env.TRUST_PROXY === 'true',
    corsOrigins: (env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    maxSignups: Number(env.MAX_SIGNUPS ?? 200),
    signupsFile: env.SIGNUPS_FILE || undefined
  };
  if (mode === 'live' && env.CONSENZY_ORGS_FILE) {
    const fromFile = orgsFromDocument(JSON.parse(readFile(env.CONSENZY_ORGS_FILE)));
    config.orgs = fromFile.orgs;
    config.defaultOrg = env.CONSENZY_DEFAULT_ORG || fromFile.defaultOrg;
    config.baseUrl = env.CONSENZY_BASE_URL || fromFile.baseUrl;
    config.apiKey = undefined;
    if (!config.baseUrl) throw new Error('live mode needs CONSENZY_BASE_URL or base_url in CONSENZY_ORGS_FILE');
    if (config.defaultOrg && !config.orgs.some((o) => o.slug === config.defaultOrg)) throw new Error(`CONSENZY_DEFAULT_ORG ${config.defaultOrg} is not in CONSENZY_ORGS_FILE`);
    return config;
  }
  if (mode === 'live') {
    if (!env.CONSENZY_BASE_URL || !env.CONSENZY_API_KEY) throw new Error('live mode needs CONSENZY_BASE_URL and CONSENZY_API_KEY (or CONSENZY_ORGS_FILE)');
    if (!env.CONSENZY_API_KEY.startsWith('cdm_')) throw new Error('CONSENZY_API_KEY must be an org API key (cdm_…)');
  }
  return config;
}
