import { ConsentApiError } from './chunk-GTEMUXFS.js';

/* @onfinance/consenzy. Copyright 2026 OnFinance. SPDX-License-Identifier: Apache-2.0 */

// src/widget/i18n.ts
var en = {
  noticeFallbackTitle: "Your privacy choices",
  choosePurposes: "Choose what you agree to. Nothing is selected until you select it.",
  acceptSelected: "Accept selected",
  rejectAll: "Reject all",
  language: "Language",
  dataCategories: "Data used",
  retentionDays: "Kept for {n} days",
  retentionUnspecified: "Retention period as stated in the notice",
  loading: "Loading\u2026",
  saving: "Saving\u2026",
  saved: "Your choices have been saved.",
  rejected: "You have not given consent for any of these purposes.",
  withdrawHint: "You can withdraw your consent at any time, as easily as you gave it.",
  error: "Something went wrong. Please try again.",
  retry: "Try again",
  poweredBy: "Consent managed by Consenzy",
  bannerLabel: "Consent notice (Consenzy)",
  managerTitle: "Your consents",
  managerLabel: "Manage your consents (Consenzy)",
  managerEmpty: "You have no active consents.",
  withdraw: "Withdraw",
  withdrawFor: "Withdraw consent for {name}",
  withdrawn: "Consent for {name} has been withdrawn.",
  givenOn: "Given on {date}",
  expiresOn: "Expires on {date}",
  rightsTitle: "Exercise your data rights",
  rightsLabel: "Data rights request (Consenzy)",
  requestType: "What would you like to do?",
  requestTypes: {
    access: "Get a summary of my data",
    correction: "Correct my data",
    completion: "Complete my data",
    updating: "Update my data",
    erasure: "Erase my data",
    grievance: "Raise a grievance",
    nomination: "Nominate someone to act for me"
  },
  note: "Note (optional)",
  fieldName: "Field to change",
  fieldValue: "Correct value",
  addField: "Add another field",
  removeField: "Remove",
  invalidFieldName: "Use lowercase letters, digits and underscores, starting with a letter (e.g. address_line1).",
  reason: "Reason (optional)",
  description: "Describe your grievance",
  related: "Related request (optional)",
  none: "None",
  nomineeName: "Nominee's full name",
  relationship: "Relationship to you",
  nomineeEmail: "Nominee's email",
  nomineePhone: "Nominee's phone (e.g. +919876543210)",
  contactRequired: "Give the nominee's email or phone number.",
  required: "This field is required.",
  submit: "Submit request",
  submitted: "Request received. Reference {id}. We will respond by {date}.",
  yourRequests: "Your requests",
  dueBy: "Response due by {date}",
  statuses: {
    received: "Received",
    in_progress: "In progress",
    awaiting_principal: "Awaiting your reply",
    completed: "Completed",
    rejected: "Rejected",
    withdrawn: "Withdrawn"
  }
};
var hi = {
  noticeFallbackTitle: "\u0906\u092A\u0915\u0940 \u0917\u094B\u092A\u0928\u0940\u092F\u0924\u093E \u0938\u0902\u092C\u0902\u0927\u0940 \u092A\u0938\u0902\u0926",
  choosePurposes: "\u091A\u0941\u0928\u0947\u0902 \u0915\u093F \u0906\u092A \u0915\u093F\u0938\u0915\u0947 \u0932\u093F\u090F \u0938\u0939\u092E\u0924\u093F \u0926\u0947\u0924\u0947 \u0939\u0948\u0902\u0964 \u091C\u092C \u0924\u0915 \u0906\u092A \u0938\u094D\u0935\u092F\u0902 \u0928 \u091A\u0941\u0928\u0947\u0902, \u0915\u0941\u091B \u092D\u0940 \u091A\u092F\u0928\u093F\u0924 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964",
  acceptSelected: "\u091A\u092F\u0928\u093F\u0924 \u0938\u094D\u0935\u0940\u0915\u093E\u0930 \u0915\u0930\u0947\u0902",
  rejectAll: "\u0938\u092D\u0940 \u0905\u0938\u094D\u0935\u0940\u0915\u093E\u0930 \u0915\u0930\u0947\u0902",
  language: "\u092D\u093E\u0937\u093E",
  dataCategories: "\u0909\u092A\u092F\u094B\u0917 \u0915\u093F\u092F\u093E \u091C\u093E\u0928\u0947 \u0935\u093E\u0932\u093E \u0921\u0947\u091F\u093E",
  retentionDays: "{n} \u0926\u093F\u0928\u094B\u0902 \u0924\u0915 \u0930\u0916\u093E \u091C\u093E\u090F\u0917\u093E",
  retentionUnspecified: "\u0930\u0916\u0928\u0947 \u0915\u0940 \u0905\u0935\u0927\u093F \u0938\u0942\u091A\u0928\u093E \u092E\u0947\u0902 \u092C\u0924\u093E\u090F \u0905\u0928\u0941\u0938\u093E\u0930",
  loading: "\u0932\u094B\u0921 \u0939\u094B \u0930\u0939\u093E \u0939\u0948\u2026",
  saving: "\u0938\u0939\u0947\u091C\u093E \u091C\u093E \u0930\u0939\u093E \u0939\u0948\u2026",
  saved: "\u0906\u092A\u0915\u0940 \u092A\u0938\u0902\u0926 \u0938\u0939\u0947\u091C \u0932\u0940 \u0917\u0908 \u0939\u0948\u0964",
  rejected: "\u0906\u092A\u0928\u0947 \u0907\u0928\u092E\u0947\u0902 \u0938\u0947 \u0915\u093F\u0938\u0940 \u092D\u0940 \u0909\u0926\u094D\u0926\u0947\u0936\u094D\u092F \u0915\u0947 \u0932\u093F\u090F \u0938\u0939\u092E\u0924\u093F \u0928\u0939\u0940\u0902 \u0926\u0940 \u0939\u0948\u0964",
  withdrawHint: "\u0906\u092A \u0915\u093F\u0938\u0940 \u092D\u0940 \u0938\u092E\u092F \u0905\u092A\u0928\u0940 \u0938\u0939\u092E\u0924\u093F \u0909\u0924\u0928\u0940 \u0939\u0940 \u0906\u0938\u093E\u0928\u0940 \u0938\u0947 \u0935\u093E\u092A\u0938 \u0932\u0947 \u0938\u0915\u0924\u0947 \u0939\u0948\u0902 \u091C\u093F\u0924\u0928\u0940 \u0906\u0938\u093E\u0928\u0940 \u0938\u0947 \u0906\u092A\u0928\u0947 \u0926\u0940 \u0925\u0940\u0964",
  error: "\u0915\u0941\u091B \u0917\u0932\u0924 \u0939\u094B \u0917\u092F\u093E\u0964 \u0915\u0943\u092A\u092F\u093E \u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902\u0964",
  retry: "\u092A\u0941\u0928\u0903 \u092A\u094D\u0930\u092F\u093E\u0938 \u0915\u0930\u0947\u0902",
  poweredBy: "\u0938\u0939\u092E\u0924\u093F \u092A\u094D\u0930\u092C\u0902\u0927\u0928: Consenzy",
  bannerLabel: "\u0938\u0939\u092E\u0924\u093F \u0938\u0942\u091A\u0928\u093E (Consenzy)",
  managerTitle: "\u0906\u092A\u0915\u0940 \u0938\u0939\u092E\u0924\u093F\u092F\u093E\u0901",
  managerLabel: "\u0905\u092A\u0928\u0940 \u0938\u0939\u092E\u0924\u093F\u092F\u093E\u0901 \u092A\u094D\u0930\u092C\u0902\u0927\u093F\u0924 \u0915\u0930\u0947\u0902 (Consenzy)",
  managerEmpty: "\u0906\u092A\u0915\u0940 \u0915\u094B\u0908 \u0938\u0915\u094D\u0930\u093F\u092F \u0938\u0939\u092E\u0924\u093F \u0928\u0939\u0940\u0902 \u0939\u0948\u0964",
  withdraw: "\u0935\u093E\u092A\u0938 \u0932\u0947\u0902",
  withdrawFor: "{name} \u0915\u0947 \u0932\u093F\u090F \u0938\u0939\u092E\u0924\u093F \u0935\u093E\u092A\u0938 \u0932\u0947\u0902",
  withdrawn: "{name} \u0915\u0947 \u0932\u093F\u090F \u0938\u0939\u092E\u0924\u093F \u0935\u093E\u092A\u0938 \u0932\u0947 \u0932\u0940 \u0917\u0908 \u0939\u0948\u0964",
  givenOn: "{date} \u0915\u094B \u0926\u0940 \u0917\u0908",
  expiresOn: "{date} \u0915\u094B \u0938\u092E\u093E\u092A\u094D\u0924",
  rightsTitle: "\u0905\u092A\u0928\u0947 \u0921\u0947\u091F\u093E \u0905\u0927\u093F\u0915\u093E\u0930\u094B\u0902 \u0915\u093E \u0909\u092A\u092F\u094B\u0917 \u0915\u0930\u0947\u0902",
  rightsLabel: "\u0921\u0947\u091F\u093E \u0905\u0927\u093F\u0915\u093E\u0930 \u0905\u0928\u0941\u0930\u094B\u0927 (Consenzy)",
  requestType: "\u0906\u092A \u0915\u094D\u092F\u093E \u0915\u0930\u0928\u093E \u091A\u093E\u0939\u0924\u0947 \u0939\u0948\u0902?",
  requestTypes: {
    access: "\u092E\u0947\u0930\u0947 \u0921\u0947\u091F\u093E \u0915\u093E \u0938\u093E\u0930\u093E\u0902\u0936 \u092A\u094D\u0930\u093E\u092A\u094D\u0924 \u0915\u0930\u0947\u0902",
    correction: "\u092E\u0947\u0930\u093E \u0921\u0947\u091F\u093E \u0938\u0941\u0927\u093E\u0930\u0947\u0902",
    completion: "\u092E\u0947\u0930\u093E \u0921\u0947\u091F\u093E \u092A\u0942\u0930\u093E \u0915\u0930\u0947\u0902",
    updating: "\u092E\u0947\u0930\u093E \u0921\u0947\u091F\u093E \u0905\u092A\u0921\u0947\u091F \u0915\u0930\u0947\u0902",
    erasure: "\u092E\u0947\u0930\u093E \u0921\u0947\u091F\u093E \u092E\u093F\u091F\u093E\u090F\u0901",
    grievance: "\u0936\u093F\u0915\u093E\u092F\u0924 \u0926\u0930\u094D\u091C \u0915\u0930\u0947\u0902",
    nomination: "\u092E\u0947\u0930\u0940 \u0913\u0930 \u0938\u0947 \u0915\u093E\u0930\u094D\u092F \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u0915\u093F\u0938\u0940 \u0915\u094B \u0928\u093E\u092E\u093F\u0924 \u0915\u0930\u0947\u0902"
  },
  note: "\u091F\u093F\u092A\u094D\u092A\u0923\u0940 (\u0935\u0948\u0915\u0932\u094D\u092A\u093F\u0915)",
  fieldName: "\u092C\u0926\u0932\u0928\u0947 \u0935\u093E\u0932\u093E \u092B\u093C\u0940\u0932\u094D\u0921",
  fieldValue: "\u0938\u0939\u0940 \u092E\u093E\u0928",
  addField: "\u090F\u0915 \u0914\u0930 \u092B\u093C\u0940\u0932\u094D\u0921 \u091C\u094B\u0921\u093C\u0947\u0902",
  removeField: "\u0939\u091F\u093E\u090F\u0901",
  invalidFieldName: "\u091B\u094B\u091F\u0947 \u0905\u0902\u0917\u094D\u0930\u0947\u091C\u093C\u0940 \u0905\u0915\u094D\u0937\u0930, \u0905\u0902\u0915 \u0914\u0930 \u0905\u0902\u0921\u0930\u0938\u094D\u0915\u094B\u0930 \u0915\u093E \u0909\u092A\u092F\u094B\u0917 \u0915\u0930\u0947\u0902, \u0936\u0941\u0930\u0941\u0906\u0924 \u0905\u0915\u094D\u0937\u0930 \u0938\u0947 \u0915\u0930\u0947\u0902 (\u091C\u0948\u0938\u0947 address_line1)\u0964",
  reason: "\u0915\u093E\u0930\u0923 (\u0935\u0948\u0915\u0932\u094D\u092A\u093F\u0915)",
  description: "\u0905\u092A\u0928\u0940 \u0936\u093F\u0915\u093E\u092F\u0924 \u0915\u093E \u0935\u093F\u0935\u0930\u0923 \u0926\u0947\u0902",
  related: "\u0938\u0902\u092C\u0902\u0927\u093F\u0924 \u0905\u0928\u0941\u0930\u094B\u0927 (\u0935\u0948\u0915\u0932\u094D\u092A\u093F\u0915)",
  none: "\u0915\u094B\u0908 \u0928\u0939\u0940\u0902",
  nomineeName: "\u0928\u093E\u092E\u093F\u0924 \u0935\u094D\u092F\u0915\u094D\u0924\u093F \u0915\u093E \u092A\u0942\u0930\u093E \u0928\u093E\u092E",
  relationship: "\u0906\u092A\u0938\u0947 \u0938\u0902\u092C\u0902\u0927",
  nomineeEmail: "\u0928\u093E\u092E\u093F\u0924 \u0935\u094D\u092F\u0915\u094D\u0924\u093F \u0915\u093E \u0908\u092E\u0947\u0932",
  nomineePhone: "\u0928\u093E\u092E\u093F\u0924 \u0935\u094D\u092F\u0915\u094D\u0924\u093F \u0915\u093E \u092B\u093C\u094B\u0928 (\u091C\u0948\u0938\u0947 +919876543210)",
  contactRequired: "\u0928\u093E\u092E\u093F\u0924 \u0935\u094D\u092F\u0915\u094D\u0924\u093F \u0915\u093E \u0908\u092E\u0947\u0932 \u092F\u093E \u092B\u093C\u094B\u0928 \u0928\u0902\u092C\u0930 \u0926\u0947\u0902\u0964",
  required: "\u092F\u0939 \u092B\u093C\u0940\u0932\u094D\u0921 \u0906\u0935\u0936\u094D\u092F\u0915 \u0939\u0948\u0964",
  submit: "\u0905\u0928\u0941\u0930\u094B\u0927 \u092D\u0947\u091C\u0947\u0902",
  submitted: "\u0905\u0928\u0941\u0930\u094B\u0927 \u092A\u094D\u0930\u093E\u092A\u094D\u0924 \u0939\u0941\u0906\u0964 \u0938\u0902\u0926\u0930\u094D\u092D {id}\u0964 \u0939\u092E {date} \u0924\u0915 \u0909\u0924\u094D\u0924\u0930 \u0926\u0947\u0902\u0917\u0947\u0964",
  yourRequests: "\u0906\u092A\u0915\u0947 \u0905\u0928\u0941\u0930\u094B\u0927",
  dueBy: "\u0909\u0924\u094D\u0924\u0930 \u0915\u0940 \u0905\u0902\u0924\u093F\u092E \u0924\u093F\u0925\u093F {date}",
  statuses: {
    received: "\u092A\u094D\u0930\u093E\u092A\u094D\u0924",
    in_progress: "\u092A\u094D\u0930\u0917\u0924\u093F \u092E\u0947\u0902",
    awaiting_principal: "\u0906\u092A\u0915\u0947 \u0909\u0924\u094D\u0924\u0930 \u0915\u0940 \u092A\u094D\u0930\u0924\u0940\u0915\u094D\u0937\u093E",
    completed: "\u092A\u0942\u0930\u094D\u0923",
    rejected: "\u0905\u0938\u094D\u0935\u0940\u0915\u0943\u0924",
    withdrawn: "\u0935\u093E\u092A\u0938 \u0932\u093F\u092F\u093E \u0917\u092F\u093E"
  }
};
var catalogs = { en, hi };
function registerStrings(language, strings) {
  catalogs[language] = { ...en, ...catalogs[language] ?? {}, ...strings };
}
function stringsFor(language) {
  return catalogs[language ?? "en"] ?? en;
}
function format(template, values) {
  return template.replace(/\{(\w+)\}/g, (m, key) => key in values ? String(values[key]) : m);
}
var LANGUAGE_NAMES = {
  en: "English",
  as: "\u0985\u09B8\u09AE\u09C0\u09AF\u09BC\u09BE",
  bn: "\u09AC\u09BE\u0982\u09B2\u09BE",
  brx: "\u092C\u0921\u093C\u094B",
  doi: "\u0921\u094B\u0917\u0930\u0940",
  gu: "\u0A97\u0AC1\u0A9C\u0AB0\u0ABE\u0AA4\u0AC0",
  hi: "\u0939\u093F\u0928\u094D\u0926\u0940",
  kn: "\u0C95\u0CA8\u0CCD\u0CA8\u0CA1",
  ks: "\u06A9\u0672\u0634\u064F\u0631",
  kok: "\u0915\u094B\u0902\u0915\u0923\u0940",
  mai: "\u092E\u0948\u0925\u093F\u0932\u0940",
  ml: "\u0D2E\u0D32\u0D2F\u0D3E\u0D33\u0D02",
  mni: "\uABC3\uABE4\uABC7\uABE9\uABC2\uABE3\uABDF",
  mr: "\u092E\u0930\u093E\u0920\u0940",
  ne: "\u0928\u0947\u092A\u093E\u0932\u0940",
  or: "\u0B13\u0B21\u0B3C\u0B3F\u0B06",
  pa: "\u0A2A\u0A70\u0A1C\u0A3E\u0A2C\u0A40",
  sa: "\u0938\u0902\u0938\u094D\u0915\u0943\u0924\u092E\u094D",
  sat: "\u1C65\u1C5F\u1C71\u1C5B\u1C5F\u1C72\u1C64",
  sd: "\u0633\u0646\u068C\u064A",
  ta: "\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD",
  te: "\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41",
  ur: "\u0627\u0631\u062F\u0648"
};
var RTL = /* @__PURE__ */ new Set(["ur", "ks", "sd"]);
function directionFor(language) {
  return RTL.has(language) ? "rtl" : "ltr";
}
function formatDate(iso, language) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(`${language}-IN`, { year: "numeric", month: "short", day: "numeric" }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

// src/widget/styles.ts
var STYLES = `
:host {
  --_font: var(--cdm-font-family, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", sans-serif);
  --_size: var(--cdm-font-size, 15px);
  --_text: var(--cdm-text, #1b1f24);
  --_muted: var(--cdm-muted, #57606a);
  --_bg: var(--cdm-bg, #ffffff);
  --_surface: var(--cdm-surface, #f6f8fa);
  --_border: var(--cdm-border, #d0d7de);
  --_accent: var(--cdm-accent, #0b5cad);
  --_accent-text: var(--cdm-accent-text, #ffffff);
  --_danger: var(--cdm-danger, #b42318);
  --_success: var(--cdm-success, #1a7f37);
  --_radius: var(--cdm-radius, 8px);
  --_gap: var(--cdm-gap, 12px);
  --_focus: var(--cdm-focus, #b45309); /* amber-700: >= 4.5:1 on white (WCAG 1.4.11 / 2.4.13) */
  --_max: var(--cdm-max-width, 720px);
  display: block;
  color: var(--_text);
  font-family: var(--_font);
  font-size: var(--_size);
  line-height: 1.5;
}
@media (prefers-color-scheme: dark) {
  :host {
    --_text: var(--cdm-text, #e6edf3);
    --_muted: var(--cdm-muted, #9da7b3);
    --_bg: var(--cdm-bg, #0d1117);
    --_surface: var(--cdm-surface, #161b22);
    --_border: var(--cdm-border, #30363d);
    --_accent: var(--cdm-accent, #4493f8);
    --_accent-text: var(--cdm-accent-text, #0d1117);
    --_danger: var(--cdm-danger, #f85149);
    --_success: var(--cdm-success, #3fb950);
  }
}
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
.card {
  max-width: var(--_max);
  background: var(--_bg);
  border: 1px solid var(--_border);
  border-radius: var(--_radius);
  padding: calc(var(--_gap) * 1.5);
  display: grid;
  gap: var(--_gap);
}
.head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--_gap); }
h2 { font-size: 1.2em; margin: 0; line-height: 1.3; }
h3 { font-size: 1em; margin: 0; }
p { margin: 0; }
.body { white-space: pre-line; max-height: 40vh; overflow: auto; }
.muted { color: var(--_muted); font-size: 0.9em; }
fieldset { border: 0; margin: 0; padding: 0; display: grid; gap: calc(var(--_gap) * 0.75); min-width: 0; }
legend { padding: 0; margin-bottom: calc(var(--_gap) * 0.5); font-weight: 600; }
.purpose, .row {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 10px;
  padding: var(--_gap);
  background: var(--_surface);
  border: 1px solid var(--_border);
  border-radius: var(--_radius);
}
.row { grid-template-columns: 1fr auto; align-items: center; }
.purpose input[type="checkbox"] { width: 1.25em; height: 1.25em; margin: 2px 0 0; accent-color: var(--_accent); }
.purpose label { font-weight: 600; cursor: pointer; }
.purpose .meta { grid-column: 2; display: grid; gap: 2px; }
ul.chips { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px; }
ul.chips li { border: 1px solid var(--_border); border-radius: 999px; padding: 0 8px; font-size: 0.85em; }
.actions { display: flex; flex-wrap: wrap; gap: var(--_gap); }
.actions .choice { flex: 1 1 12em; }
button, select, input, textarea { font: inherit; color: inherit; }
button {
  min-height: 44px;
  padding: 8px 16px;
  border-radius: var(--_radius);
  border: 2px solid var(--_accent);
  background: var(--_bg);
  color: var(--_accent);
  font-weight: 600;
  cursor: pointer;
}
/* "Accept selected" and "Reject all" share this exact style: equal prominence, no nudging. */
button.choice { background: var(--_accent); color: var(--_accent-text); }
button.link { border-color: transparent; background: transparent; min-height: 0; padding: 4px 8px; }
button[disabled] { opacity: 0.6; cursor: not-allowed; }
select, input, textarea {
  min-height: 40px;
  padding: 6px 10px;
  border: 1px solid var(--_border);
  border-radius: var(--_radius);
  background: var(--_bg);
  width: 100%;
}
textarea { min-height: 6em; resize: vertical; }
.lang { display: flex; align-items: center; gap: 6px; }
.lang select { width: auto; }
.field { display: grid; gap: 4px; }
.field label { font-weight: 600; }
.pair { display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; align-items: end; }
.status { color: var(--_success); font-weight: 600; }
.error { color: var(--_danger); font-weight: 600; }
.field .error { font-weight: 400; font-size: 0.9em; }
ul.list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.footer { font-size: 0.8em; color: var(--_muted); text-align: end; }
:focus { outline: none; }
:focus-visible, input[type="checkbox"]:focus-visible { outline: 3px solid var(--_focus); outline-offset: 2px; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
@media (max-width: 480px) { .pair { grid-template-columns: 1fr; } }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
`;

// src/widget/base.ts
var HTMLElementBase = typeof HTMLElement !== "undefined" ? HTMLElement : class {
};
var uid = 0;
function nextId(prefix) {
  uid += 1;
  return `cdm-${prefix}-${uid}`;
}
function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === void 0 || value === null || value === false) continue;
    if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === "class") {
      node.className = String(value);
    } else if (value === true) {
      node.setAttribute(key, "");
    } else {
      node.setAttribute(key, String(value));
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === void 0 || child === false) continue;
    node.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}
var CdmElement = class extends HTMLElementBase {
  constructor() {
    super();
    this._session = null;
    this.connected = false;
    this.root = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = STYLES;
    this.root.append(style);
  }
  static get observedAttributes() {
    return ["language"];
  }
  /** A ConsentSession (set as a property, never an attribute: it is not serialisable). */
  get session() {
    return this._session;
  }
  set session(value) {
    this._session = value;
    if (this.connected && value) void this.load();
  }
  get language() {
    return this.getAttribute("language") || "en";
  }
  set language(value) {
    this.setAttribute("language", value);
  }
  get t() {
    return stringsFor(this.language);
  }
  connectedCallback() {
    if (Object.prototype.hasOwnProperty.call(this, "session")) {
      const value = this.session ?? null;
      delete this.session;
      this._session = value;
    }
    this.connected = true;
    if (this._session) void this.load();
    else this.render();
  }
  disconnectedCallback() {
    this.connected = false;
  }
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this.connected) return;
    this.onAttributeChanged(name);
  }
  onAttributeChanged(name) {
    if (name === "language" && this._session) void this.load();
  }
  /** Replace everything except the stylesheet, restoring focus to the element with the same data-focus key. */
  mount(content) {
    const active = this.root.activeElement;
    const focusKey = active?.getAttribute("data-focus") ?? null;
    while (this.root.childNodes.length > 1) this.root.lastChild.remove();
    content.setAttribute("lang", this.language);
    content.setAttribute("dir", directionFor(this.language));
    this.root.append(content);
    if (focusKey) {
      const next = this.root.querySelector(`[data-focus="${focusKey}"]`);
      next?.focus();
    }
  }
  emit(type, detail) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }
  errorText(err) {
    if (err instanceof ConsentApiError && (err.status === 400 || err.status === 404 || err.status === 409 || err.status === 422)) {
      return `${this.t.error} (${err.detailMessage})`;
    }
    return this.t.error;
  }
  footer() {
    return h("p", { class: "footer" }, this.t.poweredBy);
  }
  fmt(template, values) {
    return format(template, values);
  }
  focusLater(selector) {
    queueMicrotask(() => this.root.querySelector(selector)?.focus());
  }
};
function defineElement(name, ctor) {
  if (typeof customElements === "undefined") return;
  if (!customElements.get(name)) customElements.define(name, ctor);
}

// src/widget/banner.ts
var ConsentBannerElement = class extends CdmElement {
  constructor() {
    super(...arguments);
    this.state = { kind: "idle" };
    this.selected = /* @__PURE__ */ new Set();
    this.loadSeq = 0;
  }
  static get observedAttributes() {
    return ["language", "languages", "channel"];
  }
  /** Languages offered in the switcher (attribute `languages="en,hi,ta"`). Default en,hi. */
  get languages() {
    const raw = this.getAttribute("languages") || "en,hi";
    const list = raw.split(",").map((s) => s.trim()).filter((s) => s in LANGUAGE_NAMES);
    return list.length ? list : ["en", "hi"];
  }
  get channel() {
    return this.getAttribute("channel") === "mobile_app" ? "mobile_app" : "web";
  }
  /** Purpose ids currently ticked by the person. */
  get selectedPurposeIds() {
    return [...this.selected];
  }
  onAttributeChanged(name) {
    if (name === "language") super.onAttributeChanged(name);
    else this.render();
  }
  async load() {
    const session = this.session;
    if (!session) return;
    const seq = ++this.loadSeq;
    this.state = { kind: "loading" };
    this.render();
    try {
      const notice = await session.currentNotice(this.language);
      if (seq !== this.loadSeq) return;
      const ids = new Set(notice.purposes.map((p) => p.id));
      for (const id of [...this.selected]) if (!ids.has(id)) this.selected.delete(id);
      this.state = { kind: "ready", notice, saving: false };
    } catch (err) {
      if (seq !== this.loadSeq) return;
      this.state = { kind: "error", message: this.errorText(err) };
    }
    this.render();
  }
  async accept() {
    if (this.state.kind !== "ready" || this.state.saving || !this.session) return;
    const notice = this.state.notice;
    const purposeIds = notice.purposes.filter((p) => this.selected.has(p.id)).map((p) => p.id);
    if (purposeIds.length === 0) {
      this.finish({ action: "rejected", noticeId: notice.id, granted: [], selectedPurposeIds: [], declinedPurposeIds: notice.purposes.map((p) => p.id) });
      return;
    }
    this.state = { kind: "ready", notice, saving: true };
    this.render();
    try {
      const granted = await this.session.giveConsent({ noticeId: notice.id, purposeIds, channel: this.channel });
      this.finish({
        action: "accepted",
        noticeId: notice.id,
        granted,
        selectedPurposeIds: purposeIds,
        declinedPurposeIds: notice.purposes.filter((p) => !this.selected.has(p.id)).map((p) => p.id)
      });
    } catch (err) {
      this.state = { kind: "ready", notice, saving: false, error: this.errorText(err) };
      this.render();
      this.emit("cdm-error", { error: err });
    }
  }
  reject() {
    if (this.state.kind !== "ready" || this.state.saving) return;
    const notice = this.state.notice;
    this.selected.clear();
    this.finish({ action: "rejected", noticeId: notice.id, granted: [], selectedPurposeIds: [], declinedPurposeIds: notice.purposes.map((p) => p.id) });
  }
  finish(result) {
    this.state = { kind: "done", result };
    this.render();
    this.focusLater("[data-status]");
    this.emit("cdm-consent-done", result);
    this.onDone?.(result);
  }
  render() {
    const t = this.t;
    const titleId = nextId("title");
    const brandId = nextId("brand");
    const state = this.state;
    const langSelectId = nextId("lang");
    const languageSwitcher = h(
      "div",
      { class: "lang" },
      h("label", { for: langSelectId }, t.language),
      h(
        "select",
        {
          id: langSelectId,
          "data-focus": "language",
          disabled: state.kind === "ready" && state.saving,
          onchange: (e) => {
            this.language = e.target.value;
          }
        },
        this.languages.map(
          (code) => h("option", { value: code, selected: code === this.language, lang: code }, LANGUAGE_NAMES[code])
        )
      )
    );
    let title = t.noticeFallbackTitle;
    const content = [];
    if (state.kind === "idle" || state.kind === "loading") {
      content.push(h("p", { role: "status", "aria-live": "polite" }, t.loading));
    } else if (state.kind === "error") {
      content.push(
        h("p", { class: "error", role: "alert" }, state.message),
        h("div", { class: "actions" }, h("button", { type: "button", "data-focus": "retry", onclick: () => void this.load() }, t.retry))
      );
    } else if (state.kind === "done") {
      content.push(
        h(
          "p",
          { class: "status", role: "status", "aria-live": "polite", tabindex: "-1", "data-status": "" },
          state.result.action === "accepted" ? t.saved : t.rejected
        ),
        h("p", { class: "muted" }, t.withdrawHint)
      );
    } else {
      const { notice, saving, error } = state;
      title = notice.title;
      const descId = nextId("desc");
      content.push(
        h("div", { class: "body", id: descId, lang: notice.language, tabindex: "0" }, notice.body),
        h(
          "fieldset",
          { "aria-describedby": descId, disabled: saving },
          h("legend", {}, t.choosePurposes),
          notice.purposes.map((p) => this.purposeRow(p))
        ),
        error ? h("p", { class: "error", role: "alert" }, error) : null,
        h(
          "div",
          { class: "actions" },
          h("button", { type: "button", class: "choice", "data-action": "accept", "data-focus": "accept", disabled: saving, onclick: () => void this.accept() }, saving ? t.saving : t.acceptSelected),
          h("button", { type: "button", class: "choice", "data-action": "reject", "data-focus": "reject", disabled: saving, onclick: () => this.reject() }, t.rejectAll)
        ),
        h("p", { class: "muted" }, t.withdrawHint)
      );
    }
    this.mount(
      h(
        "section",
        { class: "card", "aria-labelledby": `${titleId} ${brandId}`, "aria-busy": state.kind === "loading" || state.kind === "ready" && state.saving ? "true" : void 0 },
        h("div", { class: "head" }, h("h2", { id: titleId }, title), languageSwitcher),
        content,
        h("span", { class: "sr-only", id: brandId }, t.bannerLabel),
        this.footer()
      )
    );
  }
  purposeRow(p) {
    const t = this.t;
    const inputId = nextId("purpose");
    const metaId = nextId("meta");
    const checkbox = h("input", {
      type: "checkbox",
      id: inputId,
      name: "purpose",
      value: p.id,
      "data-purpose-id": p.id,
      "data-focus": `purpose-${p.id}`,
      "aria-describedby": metaId,
      onchange: (e) => {
        const input = e.target;
        if (input.checked) this.selected.add(p.id);
        else this.selected.delete(p.id);
      }
    });
    checkbox.checked = this.selected.has(p.id);
    return h(
      "div",
      { class: "purpose" },
      checkbox,
      h("label", { for: inputId }, p.name),
      h(
        "div",
        { class: "meta", id: metaId },
        h("p", {}, p.description),
        p.data_categories.length ? h("div", {}, h("span", { class: "muted" }, `${t.dataCategories}: `), h("ul", { class: "chips" }, p.data_categories.map((c) => h("li", {}, c)))) : null,
        h("p", { class: "muted" }, p.retention_days ? this.fmt(t.retentionDays, { n: p.retention_days }) : t.retentionUnspecified)
      )
    );
  }
};

// src/widget/manager.ts
var ConsentManagerElement = class extends CdmElement {
  constructor() {
    super(...arguments);
    this.state = { kind: "idle" };
    this.names = /* @__PURE__ */ new Map();
    this.loadSeq = 0;
  }
  async load() {
    const session = this.session;
    if (!session) return;
    const seq = ++this.loadSeq;
    this.state = { kind: "loading" };
    this.render();
    try {
      const [consents, notice] = await Promise.all([
        session.listConsents({ activeOnly: true }),
        // Purpose names in the person's language; codes are the fallback if this fails.
        session.currentNotice(this.language).catch(() => null)
      ]);
      if (seq !== this.loadSeq) return;
      for (const p of notice?.purposes ?? []) this.names.set(p.id, p.name);
      this.state = { kind: "ready", consents, busy: /* @__PURE__ */ new Set() };
    } catch (err) {
      if (seq !== this.loadSeq) return;
      this.state = { kind: "error", message: this.errorText(err) };
    }
    this.render();
  }
  nameOf(c) {
    return this.names.get(c.purpose_id) ?? c.purpose_code;
  }
  async withdraw(consent) {
    const state = this.state;
    if (state.kind !== "ready" || state.busy.has(consent.id) || !this.session) return;
    state.busy.add(consent.id);
    state.error = void 0;
    state.message = void 0;
    this.render();
    try {
      const updated = await this.session.withdrawConsent(consent.id);
      const index = state.consents.findIndex((c) => c.id === consent.id);
      state.consents = state.consents.filter((c) => c.id !== consent.id);
      state.message = this.fmt(this.t.withdrawn, { name: this.nameOf(consent) });
      state.busy.delete(consent.id);
      this.render();
      const next = state.consents[Math.min(index, state.consents.length - 1)];
      this.focusLater(next ? `[data-focus="withdraw-${next.id}"]` : "[data-status]");
      this.emit("cdm-consent-withdrawn", { consent: updated });
    } catch (err) {
      state.busy.delete(consent.id);
      state.error = this.errorText(err);
      this.render();
      this.emit("cdm-error", { error: err });
    }
  }
  render() {
    const t = this.t;
    const titleId = nextId("title");
    const brandId = nextId("brand");
    const state = this.state;
    const content = [];
    if (state.kind === "idle" || state.kind === "loading") {
      content.push(h("p", { role: "status", "aria-live": "polite" }, t.loading));
    } else if (state.kind === "error") {
      content.push(
        h("p", { class: "error", role: "alert" }, state.message),
        h("div", { class: "actions" }, h("button", { type: "button", "data-focus": "retry", onclick: () => void this.load() }, t.retry))
      );
    } else {
      content.push(
        h("p", { class: "status", role: "status", "aria-live": "polite", tabindex: "-1", "data-status": "" }, state.message ?? ""),
        state.error ? h("p", { class: "error", role: "alert" }, state.error) : null,
        state.consents.length === 0 ? h("p", { class: "muted" }, t.managerEmpty) : h(
          "ul",
          { class: "list" },
          state.consents.map((c) => {
            const name = this.nameOf(c);
            const busy = state.busy.has(c.id);
            return h(
              "li",
              { class: "row", "data-consent-id": c.id },
              h(
                "div",
                {},
                h("h3", {}, name),
                h("p", { class: "muted" }, this.fmt(t.givenOn, { date: formatDate(c.given_at, this.language) })),
                c.expires_at ? h("p", { class: "muted" }, this.fmt(t.expiresOn, { date: formatDate(c.expires_at, this.language) })) : null
              ),
              h(
                "button",
                {
                  type: "button",
                  class: "choice",
                  "data-action": "withdraw",
                  "data-focus": `withdraw-${c.id}`,
                  "aria-label": this.fmt(t.withdrawFor, { name }),
                  disabled: busy,
                  onclick: () => void this.withdraw(c)
                },
                busy ? t.saving : t.withdraw
              )
            );
          })
        ),
        h("p", { class: "muted" }, t.withdrawHint)
      );
    }
    this.mount(
      h(
        "section",
        { class: "card", "aria-labelledby": `${titleId} ${brandId}`, "aria-busy": state.kind === "loading" ? "true" : void 0 },
        h("div", { class: "head" }, h("h2", { id: titleId }, t.managerTitle)),
        content,
        h("span", { class: "sr-only", id: brandId }, t.managerLabel),
        this.footer()
      )
    );
  }
};

// src/widget/rights.ts
var ALL_TYPES = ["access", "correction", "completion", "updating", "erasure", "grievance", "nomination"];
var DEFAULT_TYPES = ["access", "correction", "erasure", "grievance", "nomination"];
var CORRECTION_TYPES = /* @__PURE__ */ new Set(["correction", "completion", "updating"]);
var FIELD_KEY = /^[a-z][a-z0-9_]{0,63}$/;
var RightsRequestElement = class extends CdmElement {
  constructor() {
    super(...arguments);
    this.state = { phase: "idle", type: "access", correctionRows: 1, requests: [], fieldErrors: {} };
    this.loadSeq = 0;
    this.clearForm = false;
  }
  static get observedAttributes() {
    return ["language", "types", "channel"];
  }
  get types() {
    const raw = this.getAttribute("types");
    if (!raw) return DEFAULT_TYPES;
    const list = raw.split(",").map((s) => s.trim()).filter((s) => ALL_TYPES.includes(s));
    return list.length ? list : DEFAULT_TYPES;
  }
  /** Where requests filed here are recorded as arriving: "web" unless the `channel` attribute says "app". */
  get channel() {
    const raw = this.getAttribute("channel");
    return raw === "app" || raw === "mobile_app" ? "app" : "web";
  }
  onAttributeChanged(name) {
    if (name === "types" && !this.types.includes(this.state.type)) this.state.type = this.types[0];
    this.render();
  }
  async load() {
    const session = this.session;
    if (!session) return;
    const seq = ++this.loadSeq;
    if (!this.types.includes(this.state.type)) this.state.type = this.types[0];
    this.state.phase = "ready";
    this.render();
    try {
      const requests = await session.listDataRequests();
      if (seq !== this.loadSeq) return;
      this.state.requests = requests;
      this.render();
    } catch {
    }
  }
  /** Collect and validate the form. Returns null (and renders errors) when invalid. */
  collect(form) {
    const t = this.t;
    const value = (name) => (form.querySelector(`[name="${name}"]`)?.value ?? "").trim();
    const errors = {};
    const details = {};
    const type = this.state.type;
    if (type === "access") {
      if (value("note")) details.note = value("note");
    } else if (CORRECTION_TYPES.has(type)) {
      const fields = {};
      for (let i = 0; i < this.state.correctionRows; i++) {
        const key = value(`field_${i}`);
        const val = value(`value_${i}`);
        if (!key && !val) continue;
        if (!FIELD_KEY.test(key)) errors[`field_${i}`] = t.invalidFieldName;
        else if (!val) errors[`value_${i}`] = t.required;
        else fields[key] = val;
      }
      if (Object.keys(fields).length === 0 && Object.keys(errors).length === 0) errors.field_0 = t.required;
      details.fields = fields;
      if (value("note")) details.note = value("note");
    } else if (type === "erasure") {
      if (value("reason")) details.reason = value("reason");
    } else if (type === "grievance") {
      if (!value("description")) errors.description = t.required;
      else details.description = value("description");
      if (value("related_request_id")) details.related_request_id = value("related_request_id");
    } else if (type === "nomination") {
      for (const name of ["nominee_name", "relationship"]) {
        if (!value(name)) errors[name] = t.required;
        else details[name] = value(name);
      }
      if (value("nominee_email")) details.nominee_email = value("nominee_email");
      if (value("nominee_phone")) details.nominee_phone = value("nominee_phone");
      if (!details.nominee_email && !details.nominee_phone) errors.nominee_email = t.contactRequired;
    }
    this.state.fieldErrors = errors;
    if (Object.keys(errors).length) {
      this.render();
      this.focusLater('[aria-invalid="true"]');
      return null;
    }
    return details;
  }
  async submit(form) {
    if (this.state.phase === "submitting" || !this.session) return;
    const details = this.collect(form);
    if (!details) return;
    this.state.phase = "submitting";
    this.state.error = void 0;
    this.state.submitted = void 0;
    this.render();
    try {
      const created = await this.session.fileDataRequest(this.state.type, details, { channel: this.channel });
      this.state.submitted = created;
      this.state.requests = [created, ...this.state.requests.filter((r) => r.id !== created.id)];
      this.state.phase = "ready";
      this.state.correctionRows = 1;
      this.clearForm = true;
      this.render();
      this.focusLater("[data-status]");
      this.emit("cdm-request-filed", { request: created });
    } catch (err) {
      this.state.phase = "ready";
      this.state.error = this.errorText(err);
      this.render();
      this.focusLater('[role="alert"]');
      this.emit("cdm-error", { error: err });
    }
  }
  field(name, label, opts = {}) {
    const id = nextId(name);
    const errId = `${id}-err`;
    const error = this.state.fieldErrors[name];
    const attrs = {
      id,
      name,
      "data-focus": `f-${name}`,
      required: !!opts.required,
      "aria-required": opts.required ? "true" : void 0,
      "aria-invalid": error ? "true" : void 0,
      "aria-describedby": error ? errId : void 0,
      autocomplete: opts.autocomplete,
      pattern: opts.pattern
    };
    const control = opts.textarea ? h("textarea", attrs) : h("input", { type: opts.type ?? "text", ...attrs });
    return h(
      "div",
      { class: "field" },
      h("label", { for: id }, label),
      control,
      error ? h("p", { class: "error", id: errId }, error) : null
    );
  }
  typeFields() {
    const t = this.t;
    const type = this.state.type;
    if (type === "access") return [this.field("note", t.note, { textarea: true })];
    if (type === "erasure") return [this.field("reason", t.reason, { textarea: true })];
    if (type === "grievance") {
      const relatedId = nextId("related");
      return [
        this.field("description", t.description, { textarea: true, required: true }),
        this.state.requests.length ? h(
          "div",
          { class: "field" },
          h("label", { for: relatedId }, t.related),
          h(
            "select",
            { id: relatedId, name: "related_request_id", "data-focus": "f-related" },
            h("option", { value: "" }, t.none),
            this.state.requests.map(
              (r) => h("option", { value: r.id }, `${t.requestTypes[r.request_type] ?? r.request_type} \xB7 ${formatDate(r.received_at, this.language)} \xB7 ${r.id.slice(0, 8)}`)
            )
          )
        ) : null
      ];
    }
    if (type === "nomination") {
      return [
        this.field("nominee_name", t.nomineeName, { required: true, autocomplete: "off" }),
        this.field("relationship", t.relationship, { required: true }),
        this.field("nominee_email", t.nomineeEmail, { type: "email", autocomplete: "off" }),
        this.field("nominee_phone", t.nomineePhone, { type: "tel", autocomplete: "off", pattern: "\\+[1-9][0-9]{6,14}" })
      ];
    }
    const rows = [];
    for (let i = 0; i < this.state.correctionRows; i++) {
      rows.push(
        h(
          "div",
          { class: "pair" },
          this.field(`field_${i}`, t.fieldName, { required: i === 0, autocomplete: "off", pattern: "[a-z][a-z0-9_]{0,63}" }),
          this.field(`value_${i}`, t.fieldValue, { required: i === 0 }),
          i > 0 && i === this.state.correctionRows - 1 ? h("button", { type: "button", class: "link", "data-focus": `remove-${i}`, onclick: () => this.setRows(this.state.correctionRows - 1) }, t.removeField) : h("span", {})
        )
      );
    }
    return [
      ...rows,
      this.state.correctionRows < 50 ? h("div", {}, h("button", { type: "button", class: "link", "data-focus": "add-field", onclick: () => this.setRows(this.state.correctionRows + 1) }, `+ ${t.addField}`)) : null,
      this.field("note", t.note, { textarea: true })
    ];
  }
  setRows(n) {
    this.state.correctionRows = Math.max(1, Math.min(50, n));
    this.render();
    this.focusLater(`[data-focus="f-field_${this.state.correctionRows - 1}"]`);
  }
  render() {
    const snapshot = /* @__PURE__ */ new Map();
    if (!this.clearForm) {
      this.root.querySelectorAll("form [name]").forEach((el) => {
        if (el.name !== "request_type") snapshot.set(el.name, el.value);
      });
    }
    this.clearForm = false;
    this.renderView();
    this.root.querySelectorAll("form [name]").forEach((el) => {
      const v = snapshot.get(el.name);
      if (v !== void 0) el.value = v;
    });
  }
  renderView() {
    const t = this.t;
    const titleId = nextId("title");
    const brandId = nextId("brand");
    const typeId = nextId("type");
    const s = this.state;
    const submitting = s.phase === "submitting";
    const form = h(
      "form",
      {
        novalidate: true,
        "aria-busy": submitting ? "true" : void 0,
        onsubmit: (e) => {
          e.preventDefault();
          void this.submit(e.currentTarget);
        }
      },
      h(
        "fieldset",
        { disabled: submitting || s.phase === "idle" },
        h(
          "div",
          { class: "field" },
          h("label", { for: typeId }, t.requestType),
          h(
            "select",
            {
              id: typeId,
              name: "request_type",
              "data-focus": "type",
              onchange: (e) => {
                this.state.type = e.target.value;
                this.state.fieldErrors = {};
                this.state.correctionRows = 1;
                this.render();
              }
            },
            this.types.map((type) => h("option", { value: type, selected: type === s.type }, t.requestTypes[type]))
          )
        ),
        this.typeFields(),
        h("div", { class: "actions" }, h("button", { type: "submit", class: "choice", "data-action": "submit", "data-focus": "submit" }, submitting ? t.saving : t.submit))
      )
    );
    this.mount(
      h(
        "section",
        { class: "card", "aria-labelledby": `${titleId} ${brandId}` },
        h("div", { class: "head" }, h("h2", { id: titleId }, t.rightsTitle)),
        s.submitted ? h(
          "p",
          { class: "status", role: "status", "aria-live": "polite", tabindex: "-1", "data-status": "" },
          this.fmt(t.submitted, { id: s.submitted.id.slice(0, 8), date: formatDate(s.submitted.due_at, this.language) })
        ) : null,
        s.error ? h("p", { class: "error", role: "alert", tabindex: "-1" }, s.error) : null,
        form,
        s.requests.length ? h(
          "div",
          {},
          h("h3", {}, t.yourRequests),
          h(
            "ul",
            { class: "list" },
            s.requests.map(
              (r) => h(
                "li",
                { class: "row", "data-request-id": r.id },
                h(
                  "div",
                  {},
                  h("strong", {}, t.requestTypes[r.request_type] ?? r.request_type),
                  h("p", { class: "muted" }, `${t.statuses[r.status] ?? r.status} \xB7 ${this.fmt(t.dueBy, { date: formatDate(r.due_at, this.language) })}`)
                ),
                h("span", { class: "muted" }, r.id.slice(0, 8))
              )
            )
          )
        ) : null,
        h("span", { class: "sr-only", id: brandId }, t.rightsLabel),
        this.footer()
      )
    );
  }
};

// src/widget/index.ts
var ELEMENT_NAMES = {
  banner: "cdm-consent-banner",
  manager: "cdm-consent-manager",
  rights: "cdm-rights-request"
};
function defineConsentElements() {
  if (typeof HTMLElement === "undefined") return;
  defineElement(ELEMENT_NAMES.banner, ConsentBannerElement);
  defineElement(ELEMENT_NAMES.manager, ConsentManagerElement);
  defineElement(ELEMENT_NAMES.rights, RightsRequestElement);
}
defineConsentElements();
function attach(container, element) {
  if (!container || typeof container.appendChild !== "function") {
    throw new TypeError("mount target must be a DOM element");
  }
  container.appendChild(element);
  return { element, unmount: () => element.remove() };
}
function mountConsentBanner(container, options) {
  defineConsentElements();
  const el = document.createElement(ELEMENT_NAMES.banner);
  el.setAttribute("language", options.language ?? "en");
  if (options.languages?.length) el.setAttribute("languages", options.languages.join(","));
  if (options.channel) el.setAttribute("channel", options.channel);
  el.onDone = options.onDone ?? null;
  el.session = options.session;
  return attach(container, el);
}
function mountConsentManager(container, options) {
  defineConsentElements();
  const el = document.createElement(ELEMENT_NAMES.manager);
  el.setAttribute("language", options.language ?? "en");
  el.session = options.session;
  return attach(container, el);
}
function mountRightsRequest(container, options) {
  defineConsentElements();
  const el = document.createElement(ELEMENT_NAMES.rights);
  el.setAttribute("language", options.language ?? "en");
  if (options.types?.length) el.setAttribute("types", options.types.join(","));
  if (options.channel) el.setAttribute("channel", options.channel);
  el.session = options.session;
  return attach(container, el);
}

export { ConsentBannerElement, ConsentManagerElement, ELEMENT_NAMES, LANGUAGE_NAMES, RightsRequestElement, defineConsentElements, mountConsentBanner, mountConsentManager, mountRightsRequest, registerStrings };
