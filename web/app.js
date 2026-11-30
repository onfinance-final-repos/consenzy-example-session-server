// Web bank: the browser example for Consenzy (README "Web bank"). A net-banking site themed to whichever organisation
// it is served for (/o/<slug>/), with the same screens as the mobile apps (../../DESIGN.md in the apps' workspace).
//
// What is real: sign-in and sign-up go through this server's /o/<slug>/session and /signup (it holds the org keys);
// consent, preferences and rights requests use Consenzy's own drop-in widgets (@onfinance/consenzy/widget) on a
// short-lived principal session (cps_…); the offers gate is the server-side check (POST /consent-check). What is fake:
// every balance, transaction and offer below.
import { ConsentSession } from './vendor/consenzy/index.js';
import { mountConsentBanner, mountConsentManager, mountRightsRequest } from './vendor/consenzy/widget.js';

const BASE = location.pathname.replace(/\/+$/, '');
const SLUG = BASE.split('/').pop() || 'demo';
const STORE_KEY = `consenzy-web-bank:${SLUG}`;
const APP_HEADER = { 'x-consenzy-app': 'web' };
const MARKETING = 'marketing';

// ---------------------------------------------------------------------------------------------------------------
// Branding and the fake banking content (DESIGN.md sections 1 and 3)

const THEMES = {
  Bank: { primary: '#1D4ED8', primaryDark: '#1E3A8A', tint: '#EFF4FF', tagline: 'Banking that respects your data' },
  NBFC: { primary: '#0F766E', primaryDark: '#134E4A', tint: '#E8FAF6', tagline: 'Loans in minutes, on your terms' },
  Insurer: { primary: '#15803D', primaryDark: '#14532D', tint: '#ECFBF1', tagline: 'Cover for every stage of life' },
  AMC: { primary: '#6D28D9', primaryDark: '#4C1D95', tint: '#F4EFFF', tagline: 'Invest with clarity' },
  Payments: { primary: '#C2410C', primaryDark: '#7C2D12', tint: '#FFF3EC', tagline: 'Pay anyone, instantly' }
};

const CONTENT = {
  Bank: {
    hero: { label: 'Savings account ••4821', amount: '₹2,45,80,560.50', sub: () => 'Available balance' },
    actions: [['Send money', 'send'], ['Pay bills', 'receipt'], ['Cards', 'card'], ['Statements', 'file']],
    activity: [['Salary credit', '25 Nov', 1250000], ['Food order', 'Today', -486], ['Electricity bill', '24 Nov', -2140], ['UPI to Ravi', '23 Nov', -1200], ['Interest credit', '21 Nov', 162312.4]],
    offers: [
      ['Pre-approved personal loan', 'Up to ₹50,00,000 at 10.5% p.a., money in your account in minutes', 'cash'],
      ['Cashback credit card', '5% back on groceries and bills, no joining fee', 'card'],
      ['Fixed deposit at 7.4%', '444-day deposit, start with ₹1,00,000', 'trend']
    ]
  },
  NBFC: {
    hero: { label: 'Home loan ••7710', amount: '₹1,18,45,800.00', sub: () => 'Outstanding · next EMI ₹1,12,450 on 5 Dec' },
    actions: [['Pay EMI', 'calendar'], ['Loan statement', 'file'], ['Top-up loan', 'plusCircle'], ['Foreclose', 'lockOpen']],
    activity: [['EMI paid', '5 Nov', -112450], ['EMI paid', '5 Oct', -112450], ['Part prepayment', '18 Sep', -1000000], ['Loan disbursed', '2 Jul', 15000000], ['Processing fee', '2 Jul', -29500]],
    offers: [
      ['Top-up loan', 'Up to ₹25,00,000 more on your current loan, same EMI date', 'plusCircle'],
      ['Gold loan at 0.9% a month', 'Cash against gold in 30 minutes at a branch near you', 'gem'],
      ['Business loan', 'Up to ₹2,00,00,000 for your business', 'briefcase']
    ]
  },
  Insurer: {
    hero: { label: 'Term life cover', amount: '₹5,00,00,000', sub: () => 'Policy ••5521 · premium ₹62,400 due 12 Jan' },
    actions: [['Pay premium', 'card'], ['File a claim', 'filePlus'], ['Policy documents', 'folder'], ['Add nominee', 'userPlus']],
    activity: [['Premium paid', '12 Jan', -62400], ['Claim settled', '3 Dec', 18240], ['Health check-up booked', '28 Nov'], ['Policy renewed', '12 Jan'], ['Wellness reward', '20 Nov', 500]],
    offers: [
      ['Health top-up', '₹1 crore extra cover from ₹1,499 a month', 'heart'],
      ['Critical illness rider', 'Lump sum on diagnosis of 34 illnesses', 'shield'],
      ['Wellness rewards', 'Walk 8,000 steps a day, save up to 10% on renewal', 'pulse']
    ]
  },
  AMC: {
    hero: { label: 'Portfolio value', amount: '₹3,48,25,310.75', sub: () => '+₹42,18,420.10 (13.8%) all time' },
    actions: [['Invest', 'plusCircle'], ['Start SIP', 'repeat'], ['Redeem', 'arrowDownLeft'], ['Statements', 'file']],
    activity: [['SIP · Flexi Cap Fund', '5 Nov', -50000], ['Dividend · Balanced Advantage', '1 Nov', 124000], ['Redemption · Liquid Fund', '20 Oct', 1000000], ['SIP · Midcap Fund', '5 Oct', -25000], ['Lump sum · Index Fund', '12 Sep', -2500000]],
    offers: [
      ['New fund offer: Midcap Opportunities', 'Open till 15 Dec, start with ₹500', 'rocket'],
      ['Tax saver (ELSS)', 'Save up to ₹46,800 in tax under section 80C', 'shield'],
      ['Step-up SIP', 'Raise your SIP 10% a year automatically', 'trend']
    ]
  },
  Payments: {
    hero: { label: 'Linked bank balance', amount: '₹1,32,48,900.00', sub: (first) => `UPI ID: ${first.toLowerCase()}@onfipay` },
    actions: [['Scan & pay', 'qr'], ['Pay contacts', 'users'], ['Recharge', 'phone'], ['Bills', 'receipt']],
    activity: [['Paid to Tea stall', 'Today', -30], ['Received from Ravi', 'Today', 500], ['Mobile recharge', '26 Nov', -299], ['Cashback', '26 Nov', 25], ['Electricity bill', '24 Nov', -1840]],
    offers: [
      ['10% cashback on bills', 'Up to ₹100 on your next electricity or gas bill', 'zap'],
      ['Refer and earn', '₹100 for you and a friend on their first payment', 'gift'],
      ['Wallet top-up bonus', 'Add ₹2,000, get ₹50 back', 'wallet']
    ]
  }
};

// Lucide-style 24×24 stroke icons (paths only; drawn with currentColor).
const ICONS = {
  send: ['M22 2 11 13', 'M22 2 15 22l-4-9-9-4 20-7z'],
  receipt: ['M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z', 'M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8', 'M12 17.5v-11'],
  card: ['M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M2 10h20'],
  file: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M16 13H8', 'M16 17H8'],
  filePlus: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M12 18v-6', 'M9 15h6'],
  calendar: ['M8 2v4', 'M16 2v4', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M3 10h18'],
  plusCircle: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M8 12h8', 'M12 8v8'],
  lock: ['M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M7 11V7a5 5 0 0 1 10 0v4'],
  lockOpen: ['M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M7 11V7a5 5 0 0 1 9.9-1'],
  folder: ['M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z'],
  userPlus: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M19 8v6', 'M22 11h-6'],
  repeat: ['m17 2 4 4-4 4', 'M3 11v-1a4 4 0 0 1 4-4h14', 'm7 22-4-4 4-4', 'M21 13v1a4 4 0 0 1-4 4H3'],
  arrowDownLeft: ['M17 7 7 17', 'M17 17H7V7'],
  arrowUpRight: ['M7 7h10v10', 'M7 17 17 7'],
  qr: ['M3 3h5v5H3z', 'M16 3h5v5h-5z', 'M3 16h5v5H3z', 'M21 16h-3a2 2 0 0 0-2 2v3', 'M12 7v3a2 2 0 0 1-2 2H7', 'M16 12h1', 'M12 16v5'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  phone: ['M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M12 18h.01'],
  shield: ['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'],
  shieldCheck: ['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z', 'm9 12 2 2 4-4'],
  gift: ['M3 8h18v4H3z', 'M12 8v13', 'M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7', 'M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5'],
  sparkle: ['M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z', 'M19 17v4', 'M17 19h4'],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  home: ['m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10'],
  tag: ['M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z', 'M7.5 7.5h.01'],
  user: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
  logOut: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'],
  eye: ['M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  eyeOff: ['M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68', 'M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61', 'M14.12 14.12a3 3 0 1 1-4.24-4.24', 'm2 2 20 20'],
  chevron: ['m9 18 6-6-6-6'],
  alert: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 8v4', 'M12 16h.01'],
  trend: ['M22 7 13.5 15.5 8.5 10.5 2 17', 'M16 7h6v6'],
  cash: ['M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 12h.01', 'M18 12h.01'],
  gem: ['M6 3h12l4 6-10 13L2 9z', 'M2 9h20', 'M12 22 8 9l2-6', 'm14 3 2 6-4 13'],
  briefcase: ['M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z', 'M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2'],
  heart: ['M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z'],
  pulse: ['M22 12h-4l-3 9L9 3l-3 9H2'],
  rocket: ['M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z', 'm12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z'],
  zap: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'],
  wallet: ['M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1', 'M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4'],
  close: ['M18 6 6 18', 'm6 6 12 12'],
  check: ['M20 6 9 17l-5-5'],
  book: ['M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20']
};

// ---------------------------------------------------------------------------------------------------------------
// Small DOM helpers (no innerHTML: every string from the server or the customer goes in as text)

function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

function icon(name, size = 20) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' }))
    svg.setAttribute(k, String(v));
  for (const d of ICONS[name] ?? ICONS.alert) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}

let toastTimer;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}

function groupIndian(amount) {
  const [whole, frac] = Math.abs(amount).toFixed(2).split('.');
  const last3 = whole.slice(-3);
  const rest = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest ? `${rest},${last3}` : last3}.${frac}`;
}
const signedINR = (n) => `${n < 0 ? '−' : '+'}₹${groupIndian(n)}`;
const displayName = (label) => label.split(/[(,·]/)[0].trim() || label;
const firstName = (label) => displayName(label).split(/\s+/)[0] ?? label;
const initialsOf = (label) => displayName(label).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
const logoInitials = (name) => name.replace(/^OnFi\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
const greeting = (d = new Date()) => (d.getHours() < 12 ? 'Good morning' : d.getHours() < 17 ? 'Good afternoon' : 'Good evening');
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtTime = (iso) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// ---------------------------------------------------------------------------------------------------------------
// This server's routes (it holds the org keys; the browser never sees one)

class ServerError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function api(method, path, body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { ...APP_HEADER, ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ServerError('The bank server is unreachable. Check your connection and try again.', 0);
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* not JSON */
  }
  if (!res.ok) {
    const d = data?.detail;
    throw new ServerError(typeof d === 'string' ? d : Array.isArray(d) && d[0]?.msg ? d[0].msg : `HTTP ${res.status}`, res.status);
  }
  return data;
}

function errorText(err) {
  if (err instanceof ServerError) return err.message;
  const msg = err?.detailMessage ?? err?.message;
  return msg ? String(msg) : 'Something went wrong. Try again.';
}

// ---------------------------------------------------------------------------------------------------------------
// State

const state = {
  org: { slug: SLUG, name: 'Demo Bank', re_type: 'Bank' },
  customers: [],
  customer: null, // {external_ref, label, acts_through_guardian}
  actingAs: 'data_principal',
  grant: null, // the latest /session response (token not shown anywhere)
  session: null, // ConsentSession
  me: null,
  hideBalance: false
};

const reType = () => (state.org.re_type && THEMES[state.org.re_type] ? state.org.re_type : 'Bank');
const theme = () => THEMES[reType()];
const content = () => CONTENT[reType()];
const isChildSelf = () => state.customer?.acts_through_guardian && state.actingAs !== 'guardian';

function applyTheme() {
  const t = theme();
  const root = document.documentElement.style;
  root.setProperty('--primary', t.primary);
  root.setProperty('--primary-dark', t.primaryDark);
  root.setProperty('--tint', t.tint);
  document.title = `${state.org.name} · Net banking`;
}

function saveSignIn() {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify({ customer: state.customer, actingAs: state.actingAs }));
  } catch {
    /* private mode: stay signed in for this page only */
  }
}

function loadSignIn() {
  try {
    return JSON.parse(sessionStorage.getItem(STORE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

function clearSignIn() {
  try {
    sessionStorage.removeItem(STORE_KEY);
  } catch {
    /* nothing stored */
  }
}

async function mint() {
  const grant = await api('POST', '/session', { external_ref: state.customer.external_ref, acting_as: state.actingAs });
  state.grant = grant;
  return grant;
}

async function signIn(customer, actingAs) {
  state.customer = customer;
  state.actingAs = actingAs;
  let first = await mint();
  // The SDK asks for a fresh session 30 s before this one expires; the server mints it with the same customer.
  state.session = new ConsentSession({
    baseUrl: first.base_url,
    sessionProvider: async () => {
      const g = first ?? (await mint());
      first = null;
      return { token: g.token, expires_at: g.expires_at };
    }
  });
  state.me = await state.session.me();
  saveSignIn();
  const any = await state.session.listConsents({ limit: 1 });
  return any.length === 0;
}

async function signOut() {
  try {
    await state.session?.logout();
  } catch {
    /* the session ends on its own within 15 minutes */
  }
  state.session = null;
  state.customer = null;
  state.grant = null;
  state.me = null;
  clearSignIn();
  go('#/signin');
}

async function marketingCheck() {
  return api('POST', '/consent-check', { external_ref: state.customer.external_ref, purpose_code: MARKETING });
}

async function enableMarketing() {
  const notice = await state.session.currentNotice(state.me?.preferred_language);
  const purpose = notice.purposes.find((p) => p.code === MARKETING);
  if (!purpose) throw new Error('This notice has no marketing purpose');
  return state.session.giveConsent({ noticeId: notice.id, purposeIds: [purpose.id], channel: 'web' });
}

// ---------------------------------------------------------------------------------------------------------------
// Routing

const SIGNED_IN = ['#/home', '#/offers', '#/privacy', '#/profile', '#/consent'];

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function route() {
  const hash = location.hash || '#/signin';
  if (SIGNED_IN.includes(hash) && !state.session) return '#/signin';
  if ((hash === '#/signin' || hash === '#/signup') && state.session) return '#/home';
  return SIGNED_IN.includes(hash) || hash === '#/signup' ? hash : state.session ? '#/home' : '#/signin';
}

function render() {
  const r = route();
  if (r !== (location.hash || '#/signin')) {
    history.replaceState(null, '', r);
  }
  const app = document.getElementById('app');
  const view =
    r === '#/signin' ? signInView() :
    r === '#/signup' ? signUpView() :
    r === '#/consent' ? shell(firstRunView(), null) :
    r === '#/offers' ? shell(offersView(), 'offers') :
    r === '#/privacy' ? shell(privacyView(), 'privacy') :
    r === '#/profile' ? shell(profileView(), 'profile') :
    shell(homeView(), 'home');
  app.replaceChildren(view);
  window.scrollTo(0, 0);
  app.querySelector('h1')?.focus({ preventScroll: true });
}

// ---------------------------------------------------------------------------------------------------------------
// Shared pieces

function logo(size = 'md') {
  return h('span', { class: `logo logo-${size}`, 'aria-hidden': 'true' }, logoInitials(state.org.name));
}

function footer() {
  const live = state.grant?.mode === 'live';
  return h(
    'footer',
    { class: 'site-footer' },
    h('span', null, 'Secured by Consenzy · DPDP Act, 2023'),
    h('span', null, `${state.org.name} · demo site · ${live ? 'consents are recorded in Consenzy' : 'demo mode: synthetic data on this server'}`)
  );
}

const NAV = [
  ['home', 'Home', 'home'],
  ['offers', 'Offers', 'tag'],
  ['privacy', 'Privacy', 'shield'],
  ['profile', 'Profile', 'user']
];

function shell(main, active) {
  const name = state.customer ? displayName(state.customer.label) : '';
  const header = h(
    'header',
    { class: 'topbar' },
    h('div', { class: 'topbar-in' },
      h('a', { class: 'brand', href: '#/home' }, logo('sm'), h('span', { class: 'brand-name' }, state.org.name)),
      active
        ? h('nav', { class: 'topnav', 'aria-label': 'Main' },
            NAV.map(([key, label, ic]) => h('a', { href: `#/${key}`, class: key === active ? 'active' : null, 'aria-current': key === active ? 'page' : null }, icon(ic, 18), label)))
        : h('span', { class: 'spacer' }),
      h('div', { class: 'topbar-user' },
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Notifications', onclick: () => toast('Demo only: no new notifications') }, icon('bell')),
        h('span', { class: 'avatar avatar-sm', 'aria-hidden': 'true' }, initialsOf(state.customer?.label ?? '?')),
        h('span', { class: 'user-name' }, name),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Log out', title: 'Log out', onclick: () => void signOut() }, icon('logOut'))
      )
    )
  );
  const banner =
    state.actingAs === 'guardian'
      ? h('div', { class: 'guardian-banner' }, icon('users', 16), `Managing ${firstName(state.customer.label)}'s account as parent or guardian`)
      : null;
  const tabbar = active
    ? h('nav', { class: 'tabbar', 'aria-label': 'Main' },
        NAV.map(([key, label, ic]) => h('a', { href: `#/${key}`, class: key === active ? 'active' : null, 'aria-current': key === active ? 'page' : null }, icon(ic, 22), h('span', null, label))))
    : null;
  return h('div', { class: 'shell' }, header, banner, h('main', { class: 'page' }, main), footer(), tabbar);
}

function card(...children) {
  return h('section', { class: 'card' }, ...children);
}

function themeWidget(el) {
  el.classList.add('cdm');
  el.addEventListener('cdm-error', (e) => toast(errorText(e.detail?.error)));
  return el;
}

function openDialog(title, body, { wide = false } = {}) {
  const dlg = h('dialog', { class: `dialog${wide ? ' dialog-wide' : ''}`, 'aria-label': title },
    h('div', { class: 'dialog-head' },
      h('h2', null, title),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => dlg.close() }, icon('close'))),
    h('div', { class: 'dialog-body' }, body));
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}

// ---------------------------------------------------------------------------------------------------------------
// 4.1 Sign-in

function signInView() {
  const t = theme();
  const list = h('div', { class: 'customer-list', role: 'list' });
  const error = h('p', { class: 'form-error', role: 'alert' });

  const busy = (on) => {
    for (const b of list.querySelectorAll('button')) b.disabled = on;
  };

  async function start(customer, actingAs) {
    error.textContent = '';
    busy(true);
    try {
      const firstRun = await signIn(customer, actingAs);
      go(firstRun ? '#/consent' : '#/home');
    } catch (err) {
      state.session = null;
      error.textContent = errorText(err);
      busy(false);
    }
  }

  function pick(c) {
    if (!c.acts_through_guardian) return void start(c, 'data_principal');
    const first = firstName(c.label);
    const dlg = openDialog(`Sign in for ${first}`, [
      h('p', { class: 'muted' }, `${first} is a minor. Under the DPDP Act (s.9) a parent or guardian gives consent for them.`),
      h('div', { class: 'stack' },
        h('button', { class: 'btn btn-secondary', type: 'button', 'data-testid': 'minor-as-child', onclick: () => { dlg.close(); void start(c, 'data_principal'); } }, `Continue as ${first} (child)`),
        h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'minor-as-guardian', onclick: () => { dlg.close(); void start(c, 'guardian'); } }, 'Continue as parent or guardian'))
    ]);
  }

  if (!state.customers.length) list.append(h('p', { class: 'muted' }, 'No customers yet. Open an account to start.'));
  for (const c of state.customers) {
    list.append(
      h('button', { class: 'customer', type: 'button', role: 'listitem', 'data-testid': `customer-${c.external_ref}`, onclick: () => pick(c) },
        h('span', { class: 'avatar', 'aria-hidden': 'true' }, initialsOf(c.label)),
        h('span', { class: 'customer-text' },
          h('span', { class: 'customer-name' }, c.label),
          h('span', { class: 'caption' }, c.external_ref),
          c.acts_through_guardian ? h('span', { class: 'pill pill-warn' }, 'Minor · guardian consent') : null),
        icon('chevron', 18))
    );
  }

  return h('div', { class: 'signin' },
    h('aside', { class: 'signin-brand' },
      h('div', { class: 'deco deco-a' }), h('div', { class: 'deco deco-b' }),
      h('div', { class: 'signin-brand-in' },
        logo('lg'),
        h('p', { class: 'signin-org' }, state.org.name),
        h('p', { class: 'signin-tagline' }, t.tagline),
        h('ul', { class: 'signin-points' },
          h('li', null, icon('shieldCheck', 18), 'We ask before we use your data'),
          h('li', null, icon('lockOpen', 18), 'Change or withdraw consent anytime'),
          h('li', null, icon('file', 18), 'See, correct or erase what we hold')))),
    h('main', { class: 'signin-main' },
      h('div', { class: 'signin-card' },
        h('h1', { tabindex: '-1' }, 'Log in to net banking'),
        h('p', { class: 'muted' }, 'Demo customers. Pick one to sign in.'),
        list,
        error,
        h('a', { class: 'btn btn-primary btn-block', href: '#/signup', 'data-testid': 'open-account' }, 'Open an account'),
        h('p', { class: 'caption center' }, 'Secured by Consenzy · DPDP Act, 2023'))));
}

// 4.1b Open an account

function signUpView() {
  const error = h('p', { class: 'form-error', role: 'alert' });
  const lang = { value: 'en' };
  const seg = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'Preferred language' });
  for (const [code, label] of [['en', 'English'], ['hi', 'हिन्दी']]) {
    const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(code === 'en'), 'data-testid': `signup-lang-${code}` }, label);
    b.addEventListener('click', () => {
      lang.value = code;
      for (const x of seg.children) x.setAttribute('aria-checked', String(x === b));
    });
    seg.append(b);
  }
  const name = h('input', { id: 'su-name', name: 'name', autocomplete: 'name', required: true, maxlength: '200', 'data-testid': 'signup-name' });
  const phone = h('input', { id: 'su-phone', name: 'phone', inputmode: 'numeric', autocomplete: 'tel-national', maxlength: '10', placeholder: '98765 43210', 'data-testid': 'signup-phone' });
  const email = h('input', { id: 'su-email', name: 'email', type: 'email', autocomplete: 'email', 'data-testid': 'signup-email' });
  const submit = h('button', { class: 'btn btn-primary btn-block', type: 'submit', 'data-testid': 'signup-submit' }, 'Create account');

  const form = h('form', { class: 'form', novalidate: true },
    h('label', { for: 'su-name' }, 'Full name'), name,
    h('label', { for: 'su-phone' }, 'Mobile number'), h('div', { class: 'phone' }, h('span', null, '+91'), phone),
    h('label', { for: 'su-email' }, 'Email (optional)'), email,
    h('span', { class: 'label' }, 'Preferred language'), seg,
    error, submit);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    error.textContent = '';
    const digits = phone.value.replace(/[\s-]/g, '');
    if (!name.value.trim()) return void (error.textContent = 'Enter your full name.');
    if (!/^[6-9]\d{9}$/.test(digits)) return void (error.textContent = 'Enter a 10-digit Indian mobile number.');
    if (email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) return void (error.textContent = 'Enter a valid email address, or leave it empty.');
    submit.disabled = true;
    submit.textContent = 'Creating your account…';
    try {
      const customer = await api('POST', '/signup', { full_name: name.value, phone: digits, email: email.value.trim() || undefined, preferred_language: lang.value });
      state.customers.push(customer);
      await signIn(customer, 'data_principal');
      toast('Account opened. Next, your privacy choices.');
      go('#/consent');
    } catch (err) {
      state.session = null;
      error.textContent = errorText(err);
      submit.disabled = false;
      submit.textContent = 'Create account';
    }
  });

  return h('div', { class: 'narrow-page' },
    h('a', { class: 'back', href: '#/signin' }, '← Back to log in'),
    h('div', { class: 'signin-card' },
      logo('md'),
      h('h1', { tabindex: '-1' }, `Open your ${state.org.name} account`),
      h('p', { class: 'muted' }, 'Takes a minute. We ask for your privacy choices next, and share nothing until you agree.'),
      form,
      h('p', { class: 'caption center' }, `Your details are stored by ${state.org.name} in Consenzy (demo).`)));
}

// ---------------------------------------------------------------------------------------------------------------
// 4.2 First-run consent: Consenzy's consent banner, every purpose unticked

function firstRunView() {
  const first = firstName(state.customer.label);
  const head = h('div', { class: 'consent-head' },
    h('span', { class: 'round-icon' }, icon('shieldCheck', 26)),
    h('h1', { tabindex: '-1' }, state.actingAs === 'guardian' ? `Privacy choices for ${first}` : 'Your privacy choices'),
    h('p', { class: 'muted' }, state.actingAs === 'guardian' ? `You are giving consent as ${first}'s parent or guardian.` : `${state.org.name} asks before using your data. Tick only what you agree to.`));

  if (isChildSelf()) {
    return h('div', { class: 'narrow-page' }, head,
      h('div', { class: 'notice-warn' }, icon('alert'), h('p', null, `A parent or guardian must give consent for ${first} (DPDP Act s.9).`)),
      h('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: () => go('#/home') }, 'Continue'));
  }

  const holder = h('div', { class: 'widget-card' });
  mountConsentBanner(holder, {
    session: state.session,
    language: state.me?.preferred_language ?? 'en',
    languages: ['en', 'hi'],
    channel: 'web',
    onDone: (result) => {
      toast(result.action === 'accepted' ? `Saved ${result.granted.length} consent${result.granted.length === 1 ? '' : 's'} to the Consenzy ledger.` : 'Nothing recorded. You can choose later in Privacy.');
      go('#/home');
    }
  });
  themeWidget(holder.firstElementChild);
  return h('div', { class: 'narrow-page wide' }, head, holder,
    h('div', { class: 'row-between' },
      h('p', { class: 'caption' }, 'You can change this anytime in Privacy.'),
      h('button', { class: 'btn btn-text', type: 'button', onclick: () => go('#/home') }, 'Not now')));
}

// ---------------------------------------------------------------------------------------------------------------
// 4.3 Home

function homeView() {
  const c = content();
  const first = firstName(state.customer.label);
  const amount = h('p', { class: 'hero-amount' }, state.hideBalance ? '••••••' : c.hero.amount);
  const eye = h('button', { class: 'icon-btn on-primary', type: 'button', 'aria-label': state.hideBalance ? 'Show balance' : 'Hide balance' }, icon(state.hideBalance ? 'eyeOff' : 'eye'));
  eye.addEventListener('click', () => {
    state.hideBalance = !state.hideBalance;
    amount.textContent = state.hideBalance ? '••••••' : c.hero.amount;
    eye.replaceChildren(icon(state.hideBalance ? 'eyeOff' : 'eye'));
    eye.setAttribute('aria-label', state.hideBalance ? 'Show balance' : 'Hide balance');
  });

  const hero = h('section', { class: 'hero' },
    h('div', { class: 'deco deco-a' }), h('div', { class: 'deco deco-b' }),
    h('div', { class: 'hero-top' }, h('p', { class: 'hero-label' }, c.hero.label), eye),
    amount,
    h('p', { class: 'hero-sub' }, c.hero.sub(first)));

  const actions = card(
    h('div', { class: 'actions' },
      c.actions.map(([label, ic]) => h('button', { class: 'action', type: 'button', onclick: () => toast(`Demo only: ${label}`) }, h('span', { class: 'action-icon' }, icon(ic, 22)), h('span', null, label)))));

  const activity = card(
    h('h2', null, 'Recent activity'),
    h('ul', { class: 'activity' },
      c.activity.map(([title, when, amt]) =>
        h('li', null,
          h('span', { class: 'round-icon sm' }, icon(amt == null ? 'calendar' : amt > 0 ? 'arrowDownLeft' : 'arrowUpRight', 18)),
          h('span', { class: 'grow' }, h('span', { class: 'row-title' }, title), h('span', { class: 'caption' }, when)),
          amt == null ? null : h('span', { class: amt > 0 ? 'amt credit' : 'amt' }, signedINR(amt))))));

  const side = h('div', { class: 'side' });
  const nudgeSlot = h('div');
  side.append(nudgeSlot, privacySummaryCard());
  void marketingCheck().then(
    (r) => {
      if (r?.allowed) return;
      const btn = h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'turn-on-offers' }, 'Turn on');
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          await enableMarketing();
          toast('Marketing messages on. Recorded in Consenzy.');
          render();
        } catch (err) {
          toast(errorText(err));
          btn.disabled = false;
        }
      });
      nudgeSlot.replaceChildren(
        h('section', { class: 'card tint-card' },
          h('div', { class: 'row' }, h('span', { class: 'round-icon' }, icon('sparkle')), h('h2', null, 'Offers picked for you')),
          h('p', { class: 'muted' }, 'Turn on marketing messages to see personalised offers.'),
          isChildSelf() ? h('p', { class: 'caption' }, 'A parent or guardian must turn this on for you.') : btn));
    },
    () => undefined
  );

  return h('div', null,
    h('h1', { class: 'greet', tabindex: '-1' }, `${greeting()}, ${first}`),
    h('div', { class: 'home-grid' }, h('div', { class: 'main-col' }, hero, actions, activity), side));
}

function privacySummaryCard() {
  const count = h('p', { class: 'big-number' }, '…');
  const sub = h('p', { class: 'caption' }, 'Loading your choices');
  void state.session.listConsents({ activeOnly: true }).then(
    (list) => {
      count.textContent = String(list.length);
      sub.textContent = list.length === 1 ? 'purpose you allow us to use your data for' : 'purposes you allow us to use your data for';
    },
    () => {
      count.textContent = '–';
      sub.textContent = 'Could not load your choices';
    }
  );
  return h('section', { class: 'card' },
    h('div', { class: 'row' }, h('span', { class: 'round-icon' }, icon('shieldCheck')), h('h2', null, 'Your privacy')),
    count, sub,
    h('a', { class: 'btn btn-secondary btn-block', href: '#/privacy' }, 'Open privacy centre'));
}

// ---------------------------------------------------------------------------------------------------------------
// 4.4 Offers: shown only when the server-side check (Consenzy POST /v1/consents/check) says allowed; fails closed

function offersView() {
  const body = h('div', null, h('p', { class: 'muted' }, 'Checking your consent…'));
  void marketingCheck().then(
    (r) => {
      if (r?.allowed) {
        body.replaceChildren(
          h('div', { class: 'offer-grid' },
            content().offers.map(([title, text, ic]) =>
              h('section', { class: 'card offer' },
                h('span', { class: 'square-icon' }, icon(ic, 22)),
                h('h2', null, title),
                h('p', { class: 'muted' }, text),
                h('button', { class: 'btn btn-text', type: 'button', onclick: () => toast(`Demo only: ${title}`) }, 'View offer →')))),
          r.ledger_hash ? h('p', { class: 'caption' }, `Personalised with your consent · ledger ${r.ledger_hash.slice(0, 10)}…`) : null);
        return;
      }
      const btn = h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'turn-on-offers' }, 'Turn on offers');
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
          await enableMarketing();
          toast('Offers on. Recorded in Consenzy.');
          render();
        } catch (err) {
          toast(errorText(err));
          btn.disabled = false;
        }
      });
      body.replaceChildren(
        h('section', { class: 'card locked' },
          h('span', { class: 'round-icon lg' }, icon('lock', 28)),
          h('h2', null, 'Personalised offers are off'),
          h('p', { class: 'muted' }, 'We use your data for offers only if you agree (DPDP Act s.6). You can turn this off again anytime.'),
          isChildSelf() ? h('p', { class: 'caption' }, 'A parent or guardian must turn this on for you.') : btn));
    },
    () => body.replaceChildren(h('div', { class: 'notice-warn' }, icon('alert'), h('p', null, 'Could not check your consent. Offers stay off.')))
  );
  return h('div', null, h('h1', { tabindex: '-1' }, 'Offers'), body);
}

// ---------------------------------------------------------------------------------------------------------------
// 4.5 Privacy centre: Consenzy's consent manager and rights-request widgets

function privacyView() {
  const noticeLine = h('p', { class: 'caption' }, 'Privacy notice');
  void state.session.currentNotice(state.me?.preferred_language).then(
    (n) => (noticeLine.textContent = `Privacy notice v${n.version} · ${n.language === 'hi' ? 'हिन्दी' : n.language === 'en' ? 'English' : n.language}`),
    () => undefined
  );

  const manager = h('div', { class: 'widget-card' });
  mountConsentManager(manager, { session: state.session, language: state.me?.preferred_language ?? 'en' });
  const managerEl = themeWidget(manager.firstElementChild);
  managerEl.addEventListener('cdm-consent-withdrawn', () => toast('Consent withdrawn. Recorded in your consent history.'));

  const rights = h('div', { class: 'widget-card' });
  mountRightsRequest(rights, { session: state.session, language: state.me?.preferred_language ?? 'en', channel: 'web' });
  themeWidget(rights.firstElementChild).addEventListener('cdm-request-filed', () => toast('Request sent. We reply within 90 days.'));

  function reviewChoices() {
    const holder = h('div');
    const dlg = openDialog('Your privacy choices', holder, { wide: true });
    mountConsentBanner(holder, {
      session: state.session,
      language: state.me?.preferred_language ?? 'en',
      languages: ['en', 'hi'],
      channel: 'web',
      onDone: (result) => {
        dlg.close();
        if (result.action === 'accepted') toast(`Saved ${result.granted.length} consent${result.granted.length === 1 ? '' : 's'} to the Consenzy ledger.`);
        managerEl.session = state.session; // reload the list
      }
    });
    themeWidget(holder.firstElementChild);
  }

  async function readNotice() {
    try {
      const n = await state.session.currentNotice(state.me?.preferred_language);
      openDialog(n.title, [
        h('p', { class: 'caption' }, `Version ${n.version} · ${n.language}`),
        ...String(n.body).split(/\n{2,}/).map((p) => h('p', { class: 'notice-text' }, p)),
        h('h3', null, 'What we use your data for'),
        h('ul', { class: 'purpose-list' }, n.purposes.map((p) => h('li', null, h('strong', null, p.name), h('span', { class: 'muted' }, ` · ${p.description}`))))
      ], { wide: true });
    } catch (err) {
      toast(errorText(err));
    }
  }

  return h('div', null,
    h('h1', { tabindex: '-1' }, 'Privacy centre'),
    h('section', { class: 'card tint-card privacy-head' },
      h('span', { class: 'round-icon lg' }, icon('shieldCheck', 28)),
      h('div', { class: 'grow' }, h('h2', null, 'Your data, your choice'), noticeLine,
        isChildSelf() ? h('p', { class: 'caption' }, 'A parent or guardian manages consent for you.') : null),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => void readNotice() }, icon('book', 18), 'Read privacy notice'),
        isChildSelf() ? null : h('button', { class: 'btn btn-primary', type: 'button', 'data-testid': 'review-choices', onclick: reviewChoices }, 'Review my choices'))),
    h('div', { class: 'privacy-grid' },
      manager,
      rights));
}

// ---------------------------------------------------------------------------------------------------------------
// 4.6 Profile

function profileView() {
  const g = state.grant ?? {};
  const rows = [
    ['Mode', g.mode === 'live' ? 'Live: a real Consenzy organisation' : 'Demo: synthetic data on this server'],
    ['Organisation', `${state.org.name} (${state.org.slug})`],
    ['Customer reference', state.customer.external_ref],
    ['Signed in as', state.actingAs === 'guardian' ? 'Parent or guardian' : 'Customer'],
    ['Consenzy API', g.base_url ?? '–'],
    ['Session capabilities', (g.capabilities ?? []).join(', ') || '–'],
    ['Session expires', g.expires_at ? fmtTime(g.expires_at) : '–'],
    ['Application', 'Web (X-Consenzy-App: web)']
  ];
  return h('div', null,
    h('h1', { tabindex: '-1' }, 'Profile'),
    h('div', { class: 'profile-grid' },
      h('section', { class: 'card profile-card' },
        h('span', { class: 'avatar avatar-lg', 'aria-hidden': 'true' }, initialsOf(state.customer.label)),
        h('h2', null, displayName(state.customer.label)),
        h('p', { class: 'caption' }, state.customer.external_ref),
        state.actingAs === 'guardian' ? h('span', { class: 'pill' }, 'Guardian') : null,
        h('div', { class: 'stack' },
          h('a', { class: 'btn btn-secondary btn-block', href: '#/privacy' }, 'Privacy centre'),
          h('button', { class: 'btn btn-danger btn-block', type: 'button', onclick: () => void signOut() }, icon('logOut', 18), 'Log out'))),
      h('section', { class: 'card' },
        h('h2', null, 'Session details'),
        h('dl', { class: 'details' }, rows.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])),
        h('p', { class: 'caption' }, 'The session is a short-lived Consenzy principal session (cps_…) for this customer only. The bank server mints it with its own key, which never reaches this page.'))));
}

// ---------------------------------------------------------------------------------------------------------------
// Boot

async function boot() {
  try {
    state.org = await api('GET', '/organization');
  } catch {
    /* keep the Demo Bank branding */
  }
  applyTheme();
  try {
    state.customers = await api('GET', '/demo-customers');
  } catch (err) {
    document.getElementById('app').replaceChildren(
      h('div', { class: 'narrow-page' }, h('div', { class: 'notice-warn' }, icon('alert'), h('p', null, `Could not load customers. ${errorText(err)}`))));
    return;
  }
  const saved = loadSignIn();
  if (saved?.customer) {
    try {
      await signIn(saved.customer, saved.actingAs ?? 'data_principal');
    } catch {
      state.session = null;
      clearSignIn();
    }
  }
  window.addEventListener('hashchange', render);
  render();
}

void boot();
