import { ConsentError, ConsentNetworkError, ConsentApiError, ConsentTimeoutError } from './chunk-GTEMUXFS.js';

/* @onfinance/consenzy. Copyright 2026 OnFinance. SPDX-License-Identifier: Apache-2.0 */

// src/http.ts
var RETRYABLE_STATUS = (s) => s === 429 || s >= 500;
var MAX_RETRIES = 3;
var HttpClient = class {
  constructor(options) {
    /** Overridable for tests. */
    this.sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    if (!options || typeof options.baseUrl !== "string" || !/^https?:\/\//i.test(options.baseUrl)) {
      throw new ConsentError("baseUrl must be an absolute http(s) URL");
    }
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.fetchImpl = options.fetch;
    this.timeoutMs = options.timeoutMs ?? 15e3;
    this.retry = {
      maxRetries: Math.max(0, Math.min(MAX_RETRIES, options.retry?.maxRetries ?? MAX_RETRIES)),
      baseDelayMs: options.retry?.baseDelayMs ?? 250,
      maxDelayMs: options.retry?.maxDelayMs ?? 4e3
    };
    this.headers = { ...options.headers ?? {} };
  }
  async request(req) {
    const retryable = req.method === "GET" || req.idempotencyKey !== void 0;
    const maxAttempts = retryable ? this.retry.maxRetries + 1 : 1;
    const url = this.baseUrl + req.path + buildQuery(req.query);
    const headers = {
      Accept: "application/json",
      ...this.headers,
      Authorization: `Bearer ${req.token}`
    };
    if (req.binary) headers.Accept = "*/*";
    if (req.rawBody !== void 0) headers["Content-Type"] = req.rawBody.contentType;
    else if (req.body !== void 0) headers["Content-Type"] = "application/json";
    if (req.idempotencyKey !== void 0) headers["Idempotency-Key"] = req.idempotencyKey;
    const body = req.rawBody !== void 0 ? req.rawBody.data : req.body === void 0 ? void 0 : JSON.stringify(req.body);
    for (let attempt = 1; ; attempt++) {
      let response;
      try {
        response = await this.attempt(url, { method: req.method, headers, body }, req);
      } catch (err) {
        if (isUserAbort(req.signal) || !(err instanceof ConsentNetworkError) || attempt >= maxAttempts) throw err;
        await this.sleep(this.backoff(attempt));
        continue;
      }
      if (response.ok && req.binary) {
        const bytes = response.arrayBuffer ? new Uint8Array(await response.arrayBuffer()) : new TextEncoder().encode(await response.text());
        const data = {
          bytes,
          contentType: response.headers.get("Content-Type"),
          etag: response.headers.get("ETag")
        };
        return { status: response.status, data, idempotentReplay: false };
      }
      if (response.ok) {
        const text = await response.text();
        return {
          status: response.status,
          data: text ? safeJson(text) : void 0,
          idempotentReplay: (response.headers.get("Idempotent-Replay") ?? "").toLowerCase() === "true"
        };
      }
      const inFlight = response.status === 409 && req.idempotencyKey !== void 0;
      if ((RETRYABLE_STATUS(response.status) || inFlight) && attempt < maxAttempts && !isUserAbort(req.signal)) {
        await this.sleep(this.backoff(attempt, response.headers.get("Retry-After")));
        continue;
      }
      throw new ConsentApiError({
        status: response.status,
        detail: await readDetail(response),
        method: req.method,
        path: req.path
      });
    }
  }
  async attempt(url, init, req) {
    const fetchImpl = this.fetchImpl ?? globalThis.fetch;
    if (typeof fetchImpl !== "function") {
      throw new ConsentError("global fetch is not available; pass `fetch` in the client options (Node >= 18 has it built in)");
    }
    if (req.signal?.aborted) throw new ConsentError("request aborted", { cause: req.signal.reason });
    const timeoutMs = req.timeoutMs ?? this.timeoutMs;
    const controller = typeof AbortController === "function" ? new AbortController() : void 0;
    let timedOut = false;
    const timer = controller ? setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs) : void 0;
    const onAbort = () => controller?.abort(req.signal?.reason);
    req.signal?.addEventListener("abort", onAbort, { once: true });
    try {
      const response = await fetchImpl(url, { ...init, signal: controller?.signal ?? req.signal });
      return response;
    } catch (err) {
      if (timedOut) throw new ConsentTimeoutError(timeoutMs, { cause: err });
      if (req.signal?.aborted) throw new ConsentError("request aborted", { cause: err });
      throw new ConsentNetworkError(`network error calling ${init.method} ${url}: ${errorMessage(err)}`, { cause: err });
    } finally {
      if (timer !== void 0) clearTimeout(timer);
      req.signal?.removeEventListener("abort", onAbort);
    }
  }
  /** Full-jitter exponential backoff; honours Retry-After (seconds) up to maxDelayMs. */
  backoff(attempt, retryAfter) {
    const ceiling = Math.min(this.retry.maxDelayMs, this.retry.baseDelayMs * 2 ** (attempt - 1));
    const jittered = Math.random() * ceiling;
    const hinted = retryAfter && /^\d+$/.test(retryAfter.trim()) ? Number(retryAfter) * 1e3 : 0;
    return Math.min(this.retry.maxDelayMs, Math.max(jittered, hinted));
  }
};
function isUserAbort(signal) {
  return !!signal?.aborted;
}
function errorMessage(err) {
  return err instanceof Error ? err.message : String(err);
}
function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
async function readDetail(response) {
  let text = "";
  try {
    text = await response.text();
  } catch {
    return null;
  }
  if (!text) return null;
  const parsed = safeJson(text);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && "detail" in parsed) {
    return parsed.detail;
  }
  return typeof parsed === "string" ? parsed.slice(0, 1e3) : parsed;
}
function buildQuery(query) {
  if (!query) return "";
  const parts = [];
  for (const [key, value] of Object.entries(query)) {
    if (value === void 0 || value === null) continue;
    for (const v of Array.isArray(value) ? value : [value]) {
      if (v === void 0 || v === null) continue;
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
    }
  }
  return parts.length ? `?${parts.join("&")}` : "";
}
function encodePath(segment, what = "id") {
  if (typeof segment !== "string" || segment === "") throw new ConsentError(`${what} must be a non-empty string`);
  const decodedDots = segment.replace(/%2e/gi, ".");
  if (decodedDots === "." || decodedDots === "..") throw new ConsentError(`${what} must not be "." or ".."`);
  return encodeURIComponent(segment);
}
var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var LEDGER_HASH_RE = /^[0-9a-f]{64}$/i;
function uuidSegment(id, what = "id") {
  if (typeof id !== "string" || !UUID_RE.test(id)) throw new ConsentError(`${what} must be a UUID`);
  return id.toLowerCase();
}
function ledgerHashSegment(hash) {
  if (typeof hash !== "string" || !LEDGER_HASH_RE.test(hash)) {
    throw new ConsentError("ledgerHash must be 64 hexadecimal characters");
  }
  return hash.toLowerCase();
}
function uuidv4() {
  const c = typeof crypto !== "undefined" ? crypto : void 0;
  if (c?.randomUUID) return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(bytes);
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  bytes[6] = bytes[6] & 15 | 64;
  bytes[8] = bytes[8] & 63 | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
function isBrowser() {
  const g = globalThis;
  return typeof g.window !== "undefined" && typeof g.document !== "undefined";
}

export { HttpClient, encodePath, isBrowser, ledgerHashSegment, uuidSegment, uuidv4 };
