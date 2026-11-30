import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { request as httpRequest } from 'node:http';
import { configFromEnv, createApp } from '../src/server.js';

function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function call(base, method, path, { body, token, headers = {} } = {}) {
  const r = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await r.text();
  return { status: r.status, body: text ? JSON.parse(text) : null };
}

describe('demo mode', () => {
  let server;
  let base;
  before(async () => {
    server = await listen(createApp(configFromEnv({})));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => server.close());

  const session = async (external_ref = 'CUST-DEMO-0001', acting_as) =>
    (await call(base, 'POST', '/session', { body: { external_ref, acting_as } })).body;

  test('mints a cps_ session pointing at the mock API', async () => {
    const s = await session();
    assert.match(s.token, /^cps_demo_/);
    assert.equal(s.mode, 'demo');
    assert.equal(s.base_url, base);
    assert.deepEqual(s.capabilities, ['consents:write', 'requests:read', 'requests:write']);
  });

  test('refuses customers outside the allow-list', async () => {
    const r = await call(base, 'POST', '/session', { body: { external_ref: 'SOMEONE-ELSE' } });
    assert.equal(r.status, 403);
  });

  test('consent journey: notice in two languages, grant, check, withdraw', async () => {
    const { token } = await session();
    const me = await call(base, 'GET', '/v1/me', { token });
    assert.equal(me.body.external_ref, 'CUST-DEMO-0001');

    const en = (await call(base, 'GET', '/v1/me/notice?language=en', { token })).body;
    const hi = (await call(base, 'GET', '/v1/me/notice?language=hi', { token })).body;
    const ta = (await call(base, 'GET', '/v1/me/notice?language=ta', { token })).body;
    assert.equal(en.purposes.length, 3);
    assert.equal(hi.language, 'hi');
    assert.notEqual(hi.title, en.title);
    assert.equal(ta.language, 'en', 'falls back to English');

    const marketing = en.purposes.find((p) => p.code === 'marketing');
    const key = 'idem-1';
    const grant = await call(base, 'POST', '/v1/me/consents', {
      token,
      headers: { 'idempotency-key': key },
      body: { notice_id: en.id, purpose_ids: [marketing.id], channel: 'mobile_app' }
    });
    assert.equal(grant.status, 201);
    const replay = await call(base, 'POST', '/v1/me/consents', {
      token,
      headers: { 'idempotency-key': key },
      body: { notice_id: en.id, purpose_ids: [marketing.id], channel: 'mobile_app' }
    });
    assert.equal(replay.body[0].id, grant.body[0].id, 'Idempotency-Key replays the first response');

    let check = await call(base, 'POST', '/consent-check', { body: { external_ref: 'CUST-DEMO-0001', purpose_code: 'marketing' } });
    assert.equal(check.body.allowed, true);
    assert.equal(check.body.consent_id, grant.body[0].id);
    assert.match(check.body.ledger_hash, /^[0-9a-f]{64}$/);

    const active = (await call(base, 'GET', '/v1/me/consents?active_only=true', { token })).body;
    assert.equal(active.length, 1);
    const w = await call(base, 'POST', `/v1/me/consents/${active[0].id}/withdraw`, { token, body: { reason: 'No longer needed' } });
    assert.equal(w.body.status, 'withdrawn');
    check = await call(base, 'POST', '/consent-check', { body: { external_ref: 'CUST-DEMO-0001', purpose_code: 'marketing' } });
    assert.equal(check.body.allowed, false);
  });

  test('rights journey: file each type and list with the seeded WhatsApp request', async () => {
    const { token } = await session();
    const bodies = [
      { request_type: 'access', details: { note: 'Please send a summary' } },
      { request_type: 'correction', details: { fields: { address_line_1: '12 Demo Road' } } },
      { request_type: 'erasure', details: { reason: 'Closed my account' } },
      { request_type: 'grievance', details: { description: 'My erasure request is late' } }
    ];
    for (const b of bodies) {
      const r = await call(base, 'POST', '/v1/me/data-requests', { token, body: { ...b, channel: 'app' } });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      assert.equal(r.body.status, 'received');
      assert.equal(r.body.channel, 'app');
    }
    const bad = await call(base, 'POST', '/v1/me/data-requests', { token, body: { request_type: 'correction', details: {} } });
    assert.equal(bad.status, 422);
    assert.ok(Array.isArray(bad.body.detail));
    const list = (await call(base, 'GET', '/v1/me/data-requests', { token })).body;
    assert.ok(list.some((r) => r.channel === 'whatsapp'));
    assert.equal(list.length, 5);
  });

  test('guardian rule (s.9): a minor needs a guardian session', async () => {
    const child = await session('CUST-DEMO-CHILD-7');
    const n = (await call(base, 'GET', '/v1/me/notice', { token: child.token })).body;
    const refused = await call(base, 'POST', '/v1/me/consents', {
      token: child.token,
      body: { notice_id: n.id, purpose_ids: [n.purposes[0].id], channel: 'mobile_app' }
    });
    assert.equal(refused.status, 422);
    assert.match(refused.body.detail, /acting_as=guardian/);

    const guardian = await session('CUST-DEMO-CHILD-7', 'guardian');
    assert.equal(guardian.acting_as, 'guardian');
    const ok = await call(base, 'POST', '/v1/me/consents', {
      token: guardian.token,
      body: { notice_id: n.id, purpose_ids: [n.purposes[0].id], channel: 'mobile_app' }
    });
    assert.equal(ok.status, 201);

    const adultAsGuardian = await call(base, 'POST', '/session', { body: { external_ref: 'CUST-DEMO-0001', acting_as: 'guardian' } });
    assert.equal(adultAsGuardian.status, 422);
  });

  test('an organisation path (/o/<slug>) serves the mock too, so the same URL works later in live mode', async () => {
    const customers = (await call(base, 'GET', '/o/onfi-demo-bank/demo-customers')).body;
    assert.ok(customers.some((c) => c.external_ref === 'CUST-DEMO-0001'));
    const s = (await call(base, 'POST', '/o/onfi-demo-bank/session', { body: { external_ref: 'CUST-DEMO-0001' } })).body;
    assert.match(s.token, /^cps_demo_/);
    assert.equal(s.base_url, base, 'the SDK talks to the mock /v1/me at the root');
    assert.equal((await call(base, 'POST', '/o/Not_A_Slug/session', { body: { external_ref: 'CUST-DEMO-0001' } })).status, 404);
  });

  test('/organization brands the app: the demo organisations by path, Demo Bank otherwise', async () => {
    assert.deepEqual((await call(base, 'GET', '/organization')).body, { slug: 'demo', name: 'Demo Bank', re_type: 'Bank' });
    assert.deepEqual((await call(base, 'GET', '/o/onfi-demo-nbfc/organization')).body, { slug: 'onfi-demo-nbfc', name: 'OnFi Demo Finance', re_type: 'NBFC' });
    assert.equal((await call(base, 'GET', '/o/some-bank/organization')).body.name, 'Demo Bank');
  });

  test('CORS only for the origins in CORS_ORIGINS', async () => {
    const s = await listen(createApp(configFromEnv({ CORS_ORIGINS: 'http://localhost:8081' })));
    const b = `http://127.0.0.1:${s.address().port}`;
    try {
      const ok = await fetch(b + '/organization', { headers: { origin: 'http://localhost:8081' } });
      assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:8081');
      const other = await fetch(b + '/organization', { headers: { origin: 'https://evil.example' } });
      assert.equal(other.headers.get('access-control-allow-origin'), null);
      const pre = await fetch(b + '/session', { method: 'OPTIONS', headers: { origin: 'http://localhost:8081' } });
      assert.equal(pre.status, 204);
    } finally {
      s.close();
    }
    const none = await fetch(base + '/organization', { headers: { origin: 'http://localhost:8081' } });
    assert.equal(none.headers.get('access-control-allow-origin'), null, 'off by default');
  });

  test('401 without a valid token; logout revokes', async () => {
    assert.equal((await call(base, 'GET', '/v1/me')).status, 401);
    const { token } = await session();
    assert.equal((await call(base, 'POST', '/v1/me/logout', { token })).status, 204);
    assert.equal((await call(base, 'GET', '/v1/me', { token })).status, 401);
  });
});

describe('live mode', () => {
  test('needs a cdm_ key and a base URL', () => {
    assert.throws(() => configFromEnv({ CONSENZY_MODE: 'live' }));
    assert.throws(() => configFromEnv({ CONSENZY_MODE: 'live', CONSENZY_BASE_URL: 'https://consenzy.example', CONSENZY_API_KEY: 'cps_x' }));
  });

  test('mints through Consenzy with the org key and never returns it', async () => {
    const calls = [];
    const fakeFetch = async (url, init) => {
      calls.push({ url: String(url), init });
      return new Response(
        JSON.stringify({ token: 'cps_live', session_id: 's', principal_id: 'p', expires_at: 'x', acting_as: 'data_principal', capabilities: [] }),
        { status: 201, headers: { 'content-type': 'application/json' } }
      );
    };
    const config = { ...configFromEnv({ CONSENZY_MODE: 'live', CONSENZY_BASE_URL: 'https://consenzy.example', CONSENZY_API_KEY: 'cdm_test_only' }), fetch: fakeFetch };
    const server = await listen(createApp(config));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const r = await call(base, 'POST', '/session', { body: { external_ref: 'CUST-DEMO-0001' } });
      assert.equal(r.status, 200);
      assert.equal(r.body.token, 'cps_live');
      assert.equal(r.body.base_url, 'https://consenzy.example');
      assert.equal(calls[0].url, 'https://consenzy.example/v1/principal-sessions');
      assert.equal(calls[0].init.headers.authorization, 'Bearer cdm_test_only');
      assert.ok(!JSON.stringify(r.body).includes('cdm_'));
      assert.equal((await call(base, 'GET', '/v1/me')).status, 404, 'no mock API in live mode');
    } finally {
      server.close();
    }
  });
});

describe('live mode, several organisations (CONSENZY_ORGS_FILE)', () => {
  const doc = {
    base_url: 'https://consenzy.example',
    default_org: 'demo-bank',
    orgs: [
      {
        slug: 'demo-bank',
        name: 'Demo Bank',
        re_type: 'Bank',
        api_key: 'cdm_bank_key',
        app_keys: { flutter: 'cdm_bank_flutter', ios: 'cdm_bank_ios' },
        customers: [
          { external_ref: 'CUST-DEMO-0001', label: 'Asha (adult)', acts_through_guardian: false },
          { external_ref: 'CUST-DEMO-CHILD-7', label: 'Kabir, 12', acts_through_guardian: true }
        ]
      },
      {
        slug: 'demo-nbfc',
        name: 'Demo Finance',
        re_type: 'NBFC',
        api_key: 'cdm_nbfc_key',
        customers: [{ external_ref: 'CUST-DEMO-0001', label: 'Asha (adult)', acts_through_guardian: false }]
      }
    ]
  };
  const env = { CONSENZY_MODE: 'live', CONSENZY_ORGS_FILE: '/orgs.json' };
  const read = (d) => () => JSON.stringify(d);

  let server;
  let base;
  const calls = [];
  before(async () => {
    const fakeFetch = async (url, init) => {
      calls.push({ url: String(url), auth: init.headers.authorization, body: JSON.parse(init.body) });
      const out = String(url).endsWith('/v1/consents/check')
        ? { status: 200, body: { allowed: true, basis: 'consent', consent_id: 'c', ledger_event_id: 1, ledger_hash: 'h' } }
        : { status: 201, body: { token: 'cps_live', session_id: 's', principal_id: 'p', expires_at: 'x', acting_as: 'data_principal', capabilities: [] } };
      return new Response(JSON.stringify(out.body), { status: out.status, headers: { 'content-type': 'application/json' } });
    };
    server = await listen(createApp({ ...configFromEnv(env, read(doc)), fetch: fakeFetch }));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => server.close());

  test('each organisation mints with its own key under /o/<slug>', async () => {
    calls.length = 0;
    const bank = await call(base, 'POST', '/o/demo-bank/session', { body: { external_ref: 'CUST-DEMO-0001' } });
    const nbfc = await call(base, 'POST', '/o/demo-nbfc/session', { body: { external_ref: 'CUST-DEMO-0001' } });
    assert.equal(bank.status, 200);
    assert.equal(nbfc.status, 200);
    assert.equal(bank.body.base_url, 'https://consenzy.example');
    assert.deepEqual(calls.map((c) => [c.url, c.auth]), [
      ['https://consenzy.example/v1/principal-sessions', 'Bearer cdm_bank_key'],
      ['https://consenzy.example/v1/principal-sessions', 'Bearer cdm_nbfc_key']
    ]);
    assert.ok(!JSON.stringify([bank.body, nbfc.body]).includes('cdm_'));
  });

  test('the routes at / serve the default organisation', async () => {
    calls.length = 0;
    const r = await call(base, 'POST', '/consent-check', { body: { external_ref: 'CUST-DEMO-0001', purpose_code: 'marketing' } });
    assert.equal(r.status, 200);
    assert.equal(r.body.allowed, true);
    assert.equal(calls[0].auth, 'Bearer cdm_bank_key');
    assert.deepEqual(calls[0].body, { external_ref: 'CUST-DEMO-0001', purpose_code: 'marketing' });
  });

  test('customers are per organisation', async () => {
    const bank = (await call(base, 'GET', '/o/demo-bank/demo-customers')).body;
    const nbfc = (await call(base, 'GET', '/o/demo-nbfc/demo-customers')).body;
    assert.deepEqual(bank.map((c) => c.external_ref), ['CUST-DEMO-0001', 'CUST-DEMO-CHILD-7']);
    assert.equal(bank[0].label, 'Asha (adult)');
    assert.equal(bank[1].acts_through_guardian, true);
    assert.deepEqual(nbfc.map((c) => c.external_ref), ['CUST-DEMO-0001']);
    const r = await call(base, 'POST', '/o/demo-nbfc/session', { body: { external_ref: 'CUST-DEMO-CHILD-7', acting_as: 'guardian' } });
    assert.equal(r.status, 403, 'a customer of another organisation is refused');
  });

  test('/organization names each organisation, never its key', async () => {
    const r = (await call(base, 'GET', '/o/demo-nbfc/organization')).body;
    assert.deepEqual(r, { slug: 'demo-nbfc', name: 'Demo Finance', re_type: 'NBFC' });
    assert.equal((await call(base, 'GET', '/organization')).body.slug, 'demo-bank');
  });

  test('unknown organisation is 404; /orgs lists URLs, never keys', async () => {
    assert.equal((await call(base, 'POST', '/o/nope/session', { body: { external_ref: 'CUST-DEMO-0001' } })).status, 404);
    const orgs = (await call(base, 'GET', '/orgs')).body;
    assert.deepEqual(orgs.map((o) => [o.slug, o.re_type, o.default, o.session_server_url]), [
      ['demo-bank', 'Bank', true, `${base}/o/demo-bank`],
      ['demo-nbfc', 'NBFC', false, `${base}/o/demo-nbfc`]
    ]);
    const page = await fetch(base + '/').then((r) => r.text());
    assert.ok(page.includes(`${base}/o/demo-nbfc`));
    assert.ok(!JSON.stringify(orgs).includes('cdm_') && !page.includes('cdm_'));
    assert.equal((await call(base, 'GET', '/healthz')).body.organizations, 2);
  });

  test('behind a tunnel (TRUST_PROXY=1) the URLs use the forwarded https host', async () => {
    const app = createApp({ ...configFromEnv({ ...env, TRUST_PROXY: '1' }, read(doc)) });
    const s = await listen(app);
    try {
      const r = await call(`http://127.0.0.1:${s.address().port}`, 'GET', '/orgs', {
        headers: { 'x-forwarded-proto': 'https', 'x-forwarded-host': 'demo.trycloudflare.com' }
      });
      assert.equal(r.body[1].session_server_url, 'https://demo.trycloudflare.com/o/demo-nbfc');
    } finally {
      s.close();
    }
  });

  test("an app naming itself (X-Consenzy-App) mints with that app's key; others use the organisation's", async () => {
    calls.length = 0;
    const session = (app, slug = 'demo-bank') =>
      call(base, 'POST', `/o/${slug}/session`, { body: { external_ref: 'CUST-DEMO-0001' }, headers: app ? { 'x-consenzy-app': app } : {} });
    for (const r of [await session('flutter'), await session('IOS'), await session('android'), await session(), await session('watch'), await session('flutter', 'demo-nbfc')])
      assert.equal(r.status, 200);
    await call(base, 'POST', '/o/demo-bank/consent-check', { body: { external_ref: 'CUST-DEMO-0001', purpose_code: 'marketing' }, headers: { 'x-consenzy-app': 'flutter' } });
    assert.deepEqual(calls.map((c) => c.auth), [
      'Bearer cdm_bank_flutter', // Flutter's own key
      'Bearer cdm_bank_ios', // case-insensitive
      'Bearer cdm_bank_key', // no Android key in this organisation: its own key
      'Bearer cdm_bank_key', // no header
      'Bearer cdm_bank_key', // unknown app
      'Bearer cdm_nbfc_key', // the NBFC has no app keys
      'Bearer cdm_bank_flutter' // the other calls use the app's key too
    ]);
  });

  test('refuses a bad file', () => {
    const bad = (d) => () => configFromEnv(env, read(d));
    assert.throws(bad({ ...doc, orgs: [{ ...doc.orgs[0], app_keys: { flutter: 'cps_x' } }] }), /app_keys\.flutter must be an org API key/);
    assert.throws(bad({ ...doc, orgs: [{ ...doc.orgs[0], app_keys: { desktop: 'cdm_x' } }] }), /app_keys\.desktop is not one of/);
    assert.throws(bad({ ...doc, orgs: [{ ...doc.orgs[0], app_keys: ['cdm_x'] }] }), /app_keys must be an object/);
    assert.throws(bad({ ...doc, orgs: [] }), /non-empty/);
    assert.throws(bad({ ...doc, orgs: [{ ...doc.orgs[0], api_key: 'cps_x' }] }), /cdm_/);
    assert.throws(bad({ ...doc, orgs: [doc.orgs[0], doc.orgs[0]] }), /duplicate/);
    assert.throws(bad({ ...doc, default_org: 'missing' }), /default_org/);
    assert.throws(bad({ orgs: doc.orgs }), /base_url/);
  });
});

describe('open an account (POST /signup)', () => {
  test('validates name, Indian mobile and optional email', async () => {
    const { parseSignup } = await import('../src/server.js');
    assert.match(parseSignup({}).error, /full name/);
    assert.match(parseSignup({ full_name: 'Meera Rao', phone: '12345' }).error, /10-digit/);
    assert.match(parseSignup({ full_name: 'Meera Rao', phone: '9876543210', email: 'nope' }).error, /email/);
    assert.deepEqual(parseSignup({ full_name: '  Meera   Rao ', phone: '+91 98765-43210', preferred_language: 'hi' }).value, {
      full_name: 'Meera Rao',
      phone: '+919876543210',
      email: null,
      preferred_language: 'hi'
    });
  });

  test('demo mode: the new customer can sign in and is listed', async () => {
    const server = await listen(createApp(configFromEnv({})));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const r = await call(base, 'POST', '/o/onfi-demo-bank/signup', { body: { full_name: 'Meera Rao', phone: '9876543210' } });
      assert.equal(r.status, 201);
      assert.match(r.body.external_ref, /^CUST-[A-HJ-NP-Z2-9]{8}$/);
      assert.equal(r.body.label, 'Meera Rao (new customer)');
      const listed = (await call(base, 'GET', '/demo-customers')).body.map((c) => c.external_ref);
      assert.ok(listed.includes(r.body.external_ref));
      const s = await call(base, 'POST', '/session', { body: { external_ref: r.body.external_ref } });
      assert.equal(s.status, 200);
      const consents = await call(base, 'GET', '/v1/me/consents', { token: s.body.token });
      assert.deepEqual(consents.body, [], 'a new customer has no consents, so the app asks for privacy choices');
      assert.equal((await call(base, 'POST', '/signup', { body: { full_name: '', phone: '9876543210' } })).status, 422);
    } finally {
      server.close();
    }
  });

  test('live mode: creates the principal with that organisation key, lists them, remembers them', async () => {
    const { mkdtempSync, readFileSync, statSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const file = join(mkdtempSync(join(tmpdir(), 'signups-')), 'signups.json');
    const doc = {
      base_url: 'https://consenzy.example',
      orgs: [
        { slug: 'demo-bank', name: 'Demo Bank', api_key: 'cdm_bank_key', customers: [{ external_ref: 'CUST-DEMO-0001', label: 'Asha' }] },
        { slug: 'demo-nbfc', name: 'Demo Finance', api_key: 'cdm_nbfc_key', customers: [{ external_ref: 'CUST-DEMO-0001', label: 'Asha' }] }
      ]
    };
    const calls = [];
    let status = 201;
    const fakeFetch = async (url, init) => {
      calls.push({ url: String(url), auth: init.headers.authorization, body: JSON.parse(init.body) });
      return new Response(JSON.stringify(status === 201 ? { id: 'p1' } : { detail: 'API key lacks scope config:write' }), { status, headers: { 'content-type': 'application/json' } });
    };
    const env = { CONSENZY_MODE: 'live', CONSENZY_ORGS_FILE: '/orgs.json', SIGNUPS_FILE: file, MAX_SIGNUPS: '2' };
    const make = () => createApp({ ...configFromEnv(env, () => JSON.stringify(doc)), fetch: fakeFetch });
    let server = await listen(make());
    let base = `http://127.0.0.1:${server.address().port}`;
    try {
      const r = await call(base, 'POST', '/o/demo-nbfc/signup', { body: { full_name: 'Meera Rao', phone: '9876543210', email: 'meera@onfinance.in', preferred_language: 'hi' } });
      assert.equal(r.status, 201);
      assert.equal(r.body.label, 'Meera Rao (new customer)');
      assert.deepEqual(calls[0], {
        url: 'https://consenzy.example/v1/principals',
        auth: 'Bearer cdm_nbfc_key',
        body: { external_ref: r.body.external_ref, full_name: 'Meera Rao', phone: '+919876543210', email: 'meera@onfinance.in', preferred_language: 'hi' }
      });
      const nbfc = (await call(base, 'GET', '/o/demo-nbfc/demo-customers')).body.map((c) => c.external_ref);
      const bank = (await call(base, 'GET', '/o/demo-bank/demo-customers')).body.map((c) => c.external_ref);
      assert.ok(nbfc.includes(r.body.external_ref));
      assert.ok(!bank.includes(r.body.external_ref), 'only in the organisation that created them');
      assert.equal((statSync(file).mode & 0o777).toString(8), '600');
      assert.equal(JSON.parse(readFileSync(file, 'utf8'))['demo-nbfc'][0].external_ref, r.body.external_ref);

      status = 403;
      const refused = await call(base, 'POST', '/o/demo-bank/signup', { body: { full_name: 'Ravi', phone: '9876543211' } });
      assert.equal(refused.status, 502);
      assert.match(refused.body.detail, /config:write/);

      server.close();
      server = await listen(make());
      base = `http://127.0.0.1:${server.address().port}`;
      const after = (await call(base, 'GET', '/o/demo-nbfc/demo-customers')).body.map((c) => c.external_ref);
      assert.ok(after.includes(r.body.external_ref), 'remembered across a restart');

      status = 201;
      assert.equal((await call(base, 'POST', '/o/demo-bank/signup', { body: { full_name: 'A', phone: '9876543212' } })).status, 201);
      assert.equal((await call(base, 'POST', '/o/demo-bank/signup', { body: { full_name: 'B', phone: '9876543213' } })).status, 201);
      assert.equal((await call(base, 'POST', '/o/demo-bank/signup', { body: { full_name: 'C', phone: '9876543214' } })).status, 429, 'MAX_SIGNUPS');
    } finally {
      server.close();
    }
  });
});

describe('web bank (web/)', () => {
  test('demo mode: serves the site per organisation, its assets, and a same-origin session', async () => {
    const server = await listen(createApp(configFromEnv({})));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const page = await fetch(`${base}/o/onfi-demo-bank/`);
      assert.equal(page.status, 200);
      assert.match(page.headers.get('content-type'), /text\/html/);
      assert.match(page.headers.get('content-security-policy'), /script-src 'self'/);
      assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
      assert.match(await page.text(), /\/web\/app\.js/);
      for (const asset of ['/web/app.js', '/web/styles.css', '/web/vendor/consenzy/index.js', '/web/vendor/consenzy/widget.js']) {
        const r = await fetch(base + asset);
        assert.equal(r.status, 200, asset);
        await r.arrayBuffer();
      }
      assert.equal((await fetch(`${base}/web/nope.js`)).status, 404);
      assert.match(await (await fetch(`${base}/`)).text(), /Open the web bank/);
      const s = await call(base, 'POST', '/o/onfi-demo-bank/session', { body: { external_ref: 'CUST-DEMO-0001' }, headers: { 'x-consenzy-app': 'web' } });
      assert.equal(s.status, 200);
      assert.equal(s.body.base_url, base, 'the mock /v1/me is on this same origin');
    } finally {
      server.close();
    }
  });

  describe('live mode', () => {
    const doc = {
      base_url: 'https://consenzy.example',
      orgs: [
        {
          slug: 'demo-bank',
          name: 'Demo Bank',
          api_key: 'cdm_bank_key',
          app_keys: { web: 'cdm_bank_web' },
          customers: [{ external_ref: 'CUST-DEMO-0001', label: 'Asha', acts_through_guardian: false }]
        },
        { slug: 'demo-nbfc', name: 'Demo Finance', api_key: 'cdm_nbfc_key', customers: [{ external_ref: 'CUST-DEMO-0001', label: 'Asha', acts_through_guardian: false }] }
      ]
    };
    let server;
    let base;
    const calls = [];
    before(async () => {
      const fakeFetch = async (url, init) => {
        calls.push({ url: String(url), method: init.method, headers: init.headers, body: init.body ? Buffer.from(init.body).toString() : undefined });
        if (String(url).endsWith('/v1/principal-sessions'))
          return new Response(JSON.stringify({ token: 'cps_live', expires_at: 'x', acting_as: 'data_principal', capabilities: [] }), { status: 201, headers: { 'content-type': 'application/json' } });
        return new Response(JSON.stringify({ ok: true }), { status: 201, headers: { 'content-type': 'application/json', 'retry-after': '3', 'set-cookie': 'a=b' } });
      };
      const config = configFromEnv({ CONSENZY_MODE: 'live', CONSENZY_ORGS_FILE: '/orgs.json' }, () => JSON.stringify(doc));
      server = await listen(createApp({ ...config, fetch: fakeFetch }));
      base = `http://127.0.0.1:${server.address().port}`;
    });
    after(() => server.close());

    test('a web session uses the web key and points the browser at the relay', async () => {
      calls.length = 0;
      const s = await call(base, 'POST', '/o/demo-bank/session', { body: { external_ref: 'CUST-DEMO-0001' }, headers: { 'x-consenzy-app': 'web' } });
      assert.equal(s.status, 200);
      assert.equal(s.body.base_url, `${base}/consenzy`);
      assert.equal(calls[0].headers.authorization, 'Bearer cdm_bank_web');
      const app = await call(base, 'POST', '/o/demo-bank/session', { body: { external_ref: 'CUST-DEMO-0001' }, headers: { 'x-consenzy-app': 'android' } });
      assert.equal(app.body.base_url, 'https://consenzy.example', 'the apps still call Consenzy directly');
      const nbfc = await call(base, 'POST', '/o/demo-nbfc/session', { body: { external_ref: 'CUST-DEMO-0001' }, headers: { 'x-consenzy-app': 'web' } });
      assert.equal(calls.at(-1).headers.authorization, 'Bearer cdm_nbfc_key', 'no web key: the organisation key');
      assert.equal(nbfc.body.base_url, `${base}/consenzy`);
    });

    test('the relay passes /v1/me calls on with the principal session only', async () => {
      calls.length = 0;
      const r = await fetch(`${base}/consenzy/v1/me/consents`, {
        method: 'POST',
        headers: { authorization: 'Bearer cps_live', 'content-type': 'application/json', 'idempotency-key': 'k-1', cookie: 'portal=1', 'x-consenzy-app': 'web' },
        body: '{"notice_id":"n","purpose_ids":["p"],"channel":"web"}'
      });
      assert.equal(r.status, 201);
      assert.equal(r.headers.get('retry-after'), '3');
      assert.equal(r.headers.get('set-cookie'), null);
      assert.equal(r.headers.get('cache-control'), 'no-store');
      assert.equal(calls[0].url, 'https://consenzy.example/v1/me/consents');
      assert.equal(calls[0].method, 'POST');
      assert.equal(calls[0].body, '{"notice_id":"n","purpose_ids":["p"],"channel":"web"}');
      assert.equal(calls[0].headers.authorization, 'Bearer cps_live');
      assert.equal(calls[0].headers['idempotency-key'], 'k-1');
      assert.equal(calls[0].headers['content-type'], 'application/json');
      for (const h of Object.keys(calls[0].headers))
        assert.ok(['authorization', 'content-type', 'accept', 'accept-language', 'idempotency-key', 'user-agent'].includes(h), `${h} must not be relayed`);

      await fetch(`${base}/consenzy/v1/me?x=1`, { headers: { authorization: 'Bearer cps_live' } });
      await fetch(`${base}/consenzy/v1/me/notice?language=hi`, { headers: { authorization: 'Bearer cps_live' } });
      assert.deepEqual(calls.slice(1).map((c) => [c.method, c.url]), [
        ['GET', 'https://consenzy.example/v1/me?x=1'],
        ['GET', 'https://consenzy.example/v1/me/notice?language=hi']
      ]);
    });

    test('the relay refuses org keys, other methods and paths outside /v1/me', async () => {
      calls.length = 0;
      assert.equal((await fetch(`${base}/consenzy/v1/me`)).status, 401);
      assert.equal((await fetch(`${base}/consenzy/v1/me`, { headers: { authorization: 'Bearer cdm_bank_key' } })).status, 401);
      assert.equal((await fetch(`${base}/consenzy/v1/me`, { method: 'DELETE', headers: { authorization: 'Bearer cps_live' } })).status, 405);
      const raw = await new Promise((resolve, reject) => {
        const req = httpRequest(`${base}/consenzy/v1/me/%2e%2e/consents`, { headers: { authorization: 'Bearer cps_live' } }, (res) => {
          res.resume();
          resolve(res.statusCode);
        });
        req.on('error', reject);
        req.end();
      });
      assert.equal(raw, 404);
      assert.equal(calls.length, 0, 'nothing reached Consenzy');
    });
  });
});
