import { HttpClient, uuidv4, uuidSegment } from './chunk-N5WFSMGY.js';
export { HttpClient, uuidv4 } from './chunk-N5WFSMGY.js';
import { ConsentSecurityError, ConsentError, ConsentApiError } from './chunk-GTEMUXFS.js';
export { ConsentApiError, ConsentError, ConsentNetworkError, ConsentSecurityError, ConsentTimeoutError, describeDetail } from './chunk-GTEMUXFS.js';

/* @onfinance/consenzy. Copyright 2026 OnFinance. SPDX-License-Identifier: Apache-2.0 */

// src/session.ts
var SESSION_PREFIX = "cps_";
var ORG_KEY_PREFIX = "cdm_";
function assertSessionToken(token) {
  if (typeof token !== "string" || token.length === 0) {
    throw new ConsentSecurityError("sessionProvider must resolve to a principal session token (cps_\u2026)");
  }
  if (token.startsWith(ORG_KEY_PREFIX)) {
    throw new ConsentSecurityError(
      "sessionProvider returned an organisation API key (cdm_\u2026). Org keys are secret and must never reach a browser or mobile app. Mint a principal session on your backend with POST /v1/principal-sessions and return its `token` (cps_\u2026) instead. Rotate the exposed key now."
    );
  }
  if (!token.startsWith(SESSION_PREFIX)) {
    throw new ConsentSecurityError("sessionProvider must resolve to a principal session token starting with cps_");
  }
}
var ConsentSession = class {
  constructor(options) {
    this.token = null;
    this.tokenExpiresAt = Number.POSITIVE_INFINITY;
    this.pending = null;
    this.generation = 0;
    if (!options || typeof options.sessionProvider !== "function") {
      throw new ConsentError("ConsentSession requires a sessionProvider function");
    }
    if (options.apiKey !== void 0) {
      throw new ConsentSecurityError(
        "ConsentSession does not accept an apiKey. Use ConsentServerClient on your server and pass a sessionProvider here."
      );
    }
    this.http = new HttpClient(options);
    this.sessionProvider = options.sessionProvider;
    this.refreshSkewMs = (options.refreshSkewSeconds ?? 30) * 1e3;
  }
  get baseUrl() {
    return this.http.baseUrl;
  }
  /** The signed-in Data Principal. */
  me(options) {
    return this.call({ method: "GET", path: "/v1/me" }, options);
  }
  /** Latest notice in `language` (or the principal's preferred language), falling back to English. */
  currentNotice(language, options) {
    return this.call({ method: "GET", path: "/v1/me/notice", query: { language } }, options);
  }
  listConsents(params = {}, options) {
    return this.call(
      {
        method: "GET",
        path: "/v1/me/consents",
        query: { active_only: params.activeOnly, limit: params.limit, offset: params.offset }
      },
      options
    );
  }
  /** Record consent for exactly the purposes the person selected. Idempotent across retries. */
  giveConsent(input, options) {
    if (!input || !Array.isArray(input.purposeIds) || input.purposeIds.length === 0) {
      return Promise.reject(new ConsentError("giveConsent requires at least one purpose id"));
    }
    const body = {
      notice_id: input.noticeId,
      purpose_ids: [...input.purposeIds],
      channel: input.channel
    };
    if (input.expiresAt) body.expires_at = input.expiresAt;
    return this.call(
      { method: "POST", path: "/v1/me/consents", body, idempotencyKey: options?.idempotencyKey ?? uuidv4() },
      options
    );
  }
  /** Withdraw one consent. As easy as giving it (s.6(4)). */
  async withdrawConsent(consentId, reason, options) {
    const body = reason ? { reason } : {};
    return this.call(
      { method: "POST", path: `/v1/me/consents/${uuidSegment(consentId, "consentId")}/withdraw`, body },
      options
    );
  }
  listDataRequests(params = {}, options) {
    return this.call(
      { method: "GET", path: "/v1/me/data-requests", query: { limit: params.limit, offset: params.offset } },
      options
    );
  }
  /**
   * File a rights request (ss.11–14). `details` is typed per request type. Idempotent across retries.
   * Pass `{ channel: "web" }` from a website (the server records "app" when it is omitted).
   */
  fileDataRequest(type, details, options) {
    const body = { request_type: type, details: details ?? {} };
    if (options?.channel) body.channel = options.channel;
    return this.call(
      {
        method: "POST",
        path: "/v1/me/data-requests",
        body,
        idempotencyKey: options?.idempotencyKey ?? uuidv4()
      },
      options
    );
  }
  /** Personal data breach intimations sent to this principal (DPDP Rules r.7(1)). Always readable. */
  listBreachNotices(params = {}, options) {
    return this.call(
      { method: "GET", path: "/v1/me/breach-notices", query: { limit: params.limit, offset: params.offset } },
      options
    );
  }
  /** Record that the principal has read a breach notice. Idempotent: the first acknowledgement is kept. */
  async acknowledgeBreachNotice(breachId, options) {
    return this.call(
      { method: "POST", path: `/v1/me/breach-notices/${uuidSegment(breachId, "breachId")}/acknowledge` },
      options
    );
  }
  /** Revoke the current session token server-side and forget it. */
  async logout(options) {
    const token = this.token;
    this.clearToken();
    if (!token) return;
    try {
      await this.http.request({ method: "POST", path: "/v1/me/logout", token, ...pick(options) });
    } catch (err) {
      if (!(err instanceof ConsentApiError && err.status === 401)) throw err;
    }
  }
  /** Drop the cached token; the next call asks sessionProvider again. */
  clearToken() {
    this.token = null;
    this.tokenExpiresAt = Number.POSITIVE_INFINITY;
    this.pending = null;
    this.generation++;
  }
  // ---------------------------------------------------------------- internals
  async call(req, options) {
    const full = { ...req, ...pick(options) };
    const first = await this.getToken();
    try {
      return (await this.http.request({ ...full, token: first })).data;
    } catch (err) {
      if (!(err instanceof ConsentApiError && err.status === 401)) throw err;
      if (this.token === first) this.clearToken();
      const second = await this.getToken();
      return (await this.http.request({ ...full, token: second })).data;
    }
  }
  getToken() {
    if (this.token && Date.now() < this.tokenExpiresAt - this.refreshSkewMs) return Promise.resolve(this.token);
    if (!this.pending) {
      const generation = ++this.generation;
      const pending = this.fetchToken().then(
        ({ token, expiresAt }) => {
          if (generation === this.generation) {
            this.token = token;
            this.tokenExpiresAt = expiresAt;
            this.pending = null;
          }
          return token;
        },
        (err) => {
          if (generation === this.generation) this.pending = null;
          throw err;
        }
      );
      this.pending = pending;
    }
    return this.pending;
  }
  async fetchToken() {
    let result;
    try {
      result = await this.sessionProvider();
    } catch (err) {
      throw new ConsentError(`sessionProvider failed: ${err instanceof Error ? err.message : String(err)}`, { cause: err });
    }
    const token = typeof result === "string" ? result : result?.token;
    assertSessionToken(token);
    const expires = typeof result === "object" && result?.expires_at ? Date.parse(result.expires_at) : NaN;
    return { token, expiresAt: Number.isFinite(expires) ? expires : Number.POSITIVE_INFINITY };
  }
};
function pick(options) {
  const out = {};
  if (options?.signal) out.signal = options.signal;
  if (options?.timeoutMs !== void 0) out.timeoutMs = options.timeoutMs;
  return out;
}

// src/types.ts
var LANGUAGES = [
  "en",
  "as",
  "bn",
  "brx",
  "doi",
  "gu",
  "hi",
  "kn",
  "ks",
  "kok",
  "mai",
  "ml",
  "mni",
  "mr",
  "ne",
  "or",
  "pa",
  "sa",
  "sat",
  "sd",
  "ta",
  "te",
  "ur"
];

export { ConsentSession, LANGUAGES, assertSessionToken };
