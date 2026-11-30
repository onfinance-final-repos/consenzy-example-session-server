/* @onfinance/consenzy. Copyright 2026 OnFinance. SPDX-License-Identifier: Apache-2.0 */

// src/errors.ts
var ConsentError = class extends Error {
  constructor(message, options) {
    super(message);
    this.name = "ConsentError";
    if (options && "cause" in options) this.cause = options.cause;
    Object.setPrototypeOf(this, new.target.prototype);
  }
};
var ConsentApiError = class extends ConsentError {
  constructor(init) {
    super(`${init.method} ${init.path} failed with ${init.status}: ${describeDetail(init.detail, init.status)}`);
    this.name = "ConsentApiError";
    this.status = init.status;
    this.detail = init.detail;
    this.method = init.method;
    this.path = init.path;
  }
  /** FastAPI validation errors (422), if the detail is that shape. */
  get validationErrors() {
    return Array.isArray(this.detail) ? this.detail : [];
  }
  /** Human-readable form of `detail`, suitable for showing to an operator. */
  get detailMessage() {
    return describeDetail(this.detail, this.status);
  }
};
var ConsentNetworkError = class extends ConsentError {
  constructor(message, options) {
    super(message, options);
    this.name = "ConsentNetworkError";
  }
};
var ConsentTimeoutError = class extends ConsentNetworkError {
  constructor(timeoutMs, options) {
    super(`request timed out after ${timeoutMs} ms`, options);
    this.name = "ConsentTimeoutError";
    this.timeoutMs = timeoutMs;
  }
};
var ConsentSecurityError = class extends ConsentError {
  constructor(message) {
    super(message);
    this.name = "ConsentSecurityError";
  }
};
function describeDetail(detail, status) {
  if (detail == null || detail === "") return `HTTP ${status}`;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((e) => {
      const loc = Array.isArray(e?.loc) ? e.loc.filter((p) => p !== "body").join(".") : "";
      return loc ? `${loc}: ${e?.msg ?? "invalid"}` : String(e?.msg ?? "invalid");
    }).join("; ");
  }
  try {
    return JSON.stringify(detail);
  } catch {
    return `HTTP ${status}`;
  }
}

export { ConsentApiError, ConsentError, ConsentNetworkError, ConsentSecurityError, ConsentTimeoutError, describeDetail };
