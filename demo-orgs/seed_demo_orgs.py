#!/usr/bin/env python3
"""Seed the five Consenzy demo organisations through the public organisation API, then write the session server's
multi-organisation config.

Input: the JSON that create_demo_orgs.py printed on the Consenzy server (one key per organisation: the bootstrap key,
or a seeding key the operator issued). Output: a private config file for the example session server in live mode
(each organisation's narrow `sessions:mint` + `consents:check` key and the customers the apps may sign in as).

    python3 demo-orgs/seed_demo_orgs.py --base-url https://consenzy.onfinance.ai \
        --keys ~/.consenzy-demo/bootstrap.json --out ~/.consenzy-demo/session-server.orgs.json
    python3 demo-orgs/seed_demo_orgs.py --dry-run          # print the plan; calls nothing

Per organisation it creates (and on a re-run reuses, never duplicates):
  - processing purposes for that kind of regulated entity, including `marketing` (the example apps' consent check)
    and one legitimate-use purpose (KYC and regulatory reporting, DPDP s.7(d));
  - privacy notice version 1 in English and Hindi over the consent purposes (the notice the apps show);
  - customers CUST-DEMO-0001 (English) and CUST-DEMO-0002 (Hindi) with no consents, for testing on a phone;
    CUST-DEMO-CHILD-7, a 12-year-old whose verified guardian gives consent (s.9); and CUST-DEMO-0003..0010 with
    consents across channels, some withdrawn, and rights requests in different states, so the console has data;
  - an API key `mobile-session-server` holding sessions:mint, consents:check, config:write (open an account) and the
    three capabilities its sessions pass on (consents:write, requests:read, requests:write).

Every person is synthetic: names only, no phone numbers; the guardian addresses are plus-aliases of --contact-email.
An erasure request is never completed (completing one crypto-shreds the customer). Standard library only (3.11+).
--revoke-seed-key revokes the key this script was given once it has finished, leaving only the session server's key.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

USER_AGENT = "consenzy-demo-seeder/1"
SESSION_KEY_NAME = "mobile-session-server"
# A principal session gets only the capabilities its minting key holds, so the key carries the three the apps use.
SESSION_KEY_SCOPES = ["sessions:mint", "consents:check", "config:write", "consents:write", "requests:read", "requests:write"]

# --------------------------------------------------------------------------------------------------- the data

KYC = {
    "code": "kyc_regulatory_reporting",
    "name": "KYC and regulatory reporting",
    "description": "Verify your identity and report to FIU-IND and the Central KYC Records Registry as the Prevention "
                   "of Money Laundering Act, 2002 requires. This does not need your consent and cannot be withdrawn.",
    "data_categories": ["name", "pan", "address", "kyc_document_reference"],
    "legal_basis": "legitimate_use",
    "legitimate_use_clause": "s7d_legal_obligation_to_state",
    "legitimate_use_justification": "PMLA 2002 and the regulator's KYC directions oblige us to report to FIU-IND and CKYCR.",
    "retention_days": 3650,
}


def marketing(what: str, hi_what: str) -> dict:
    return {
        "code": "marketing", "name": "Marketing messages",
        "description": f"Send you offers on {what} by SMS, email, WhatsApp and push notification.",
        "data_categories": ["name", "mobile_number", "email", "product_holdings"],
        "retention_days": 365, "processors": ["Messaging service provider (fictional)"],
        "withdrawal_instructions": "Turn off Marketing messages in the app's Privacy settings, or reply STOP to any message.",
        "hi": hi_what,
    }


ANALYTICS = {
    "code": "analytics", "name": "App analytics",
    "description": "Measure how you use the app and website so we can improve screens and fix problems.",
    "data_categories": ["device_id", "app_usage", "ip_address"], "retention_days": 180,
    "involves_behavioural_tracking": True, "processors": ["Product analytics provider (fictional)"],
    "withdrawal_instructions": "Turn off App analytics in the app's Privacy settings.",
}

ORGS: dict[str, dict[str, Any]] = {
    "onfi-demo-bank": {
        "kind_en": "bank", "kind_hi": "बैंक",
        "purposes": [
            marketing("savings accounts, cards and loans", "बचत खाते, कार्ड और ऋण"),
            ANALYTICS,
            {"code": "credit_offers", "name": "Pre-approved credit offers",
             "description": "Use your transaction history to work out personalised loan and credit card offers.",
             "data_categories": ["transactions", "account_balance", "income"], "retention_days": 730},
            {"code": "whatsapp_banking", "name": "WhatsApp banking",
             "description": "Send balance, transaction and statement alerts and answer service requests on WhatsApp.",
             "data_categories": ["mobile_number", "masked_account_number", "transaction_alerts"],
             "retention_days": 365, "processors": ["WhatsApp Business solution provider (fictional)"]},
        ],
        "people": ["Asha Verma", "Ravi Kumar", "Kabir Verma", "Neha Joshi", "Arjun Nair", "Pooja Reddy",
                   "Sanjay Gupta", "Fatima Khan", "Deepak Yadav", "Lakshmi Pillai", "Harpreet Kaur"],
        "erasure_reason": "Closing my credit card; please erase the data you no longer need.",
    },
    "onfi-demo-nbfc": {
        "kind_en": "lender", "kind_hi": "ऋणदाता",
        "purposes": [
            marketing("personal, gold and business loans", "व्यक्तिगत, स्वर्ण और व्यवसाय ऋण"),
            ANALYTICS,
            {"code": "account_aggregator_statements", "name": "Bank statements through an Account Aggregator",
             "description": "Fetch your bank statements through an RBI-licensed Account Aggregator to assess your loan "
                            "application.",
             "data_categories": ["bank_statements", "income", "transactions"], "retention_days": 180,
             "processors": ["Account Aggregator (fictional)"]},
            {"code": "emi_reminders", "name": "EMI reminders on WhatsApp",
             "description": "Remind you of upcoming EMIs and confirm payments on WhatsApp.",
             "data_categories": ["mobile_number", "loan_account_number", "emi_schedule"], "retention_days": 730},
        ],
        "people": ["Asha Menon", "Ravi Sharma", "Kabir Menon", "Imran Sheikh", "Kavya Rao", "Manoj Tiwari",
                   "Sneha Patil", "Rahul Das", "Geeta Bhatt", "Suresh Babu", "Anil Joseph"],
        "erasure_reason": "My loan is closed; please erase the data you no longer need.",
    },
    "onfi-demo-insurance": {
        "kind_en": "insurer", "kind_hi": "बीमा कंपनी",
        "purposes": [
            marketing("life and health insurance plans", "जीवन और स्वास्थ्य बीमा योजनाएँ"),
            ANALYTICS,
            {"code": "health_underwriting", "name": "Health information for underwriting",
             "description": "Use your health declarations and medical reports to decide cover and premium.",
             "data_categories": ["health_declarations", "medical_reports", "lifestyle_habits"],
             "retention_days": 3650},
            {"code": "claims_processing", "name": "Claims processing",
             "description": "Collect hospital bills and treatment details to settle your claims.",
             "data_categories": ["hospital_bills", "diagnosis", "bank_account_for_payout"],
             "retention_days": 3650, "processors": ["Third-party administrator (fictional)"]},
            {"code": "wellness_rewards", "name": "Wellness rewards",
             "description": "Read step counts from your phone or wearable to give premium discounts.",
             "data_categories": ["step_count", "wearable_activity"], "retention_days": 365,
             "involves_behavioural_tracking": True},
        ],
        "people": ["Asha Kapoor", "Ravi Iyer", "Kabir Kapoor", "Nisha Agarwal", "Vivek Chauhan", "Rekha Nair",
                   "Aditya Singh", "Zoya Ali", "Harish Gowda", "Meenakshi Sundaram", "Tenzin Dorji"],
        "erasure_reason": "I surrendered my policy; please erase the data you no longer need.",
    },
    "onfi-demo-amc": {
        "kind_en": "mutual fund", "kind_hi": "म्यूचुअल फंड",
        "purposes": [
            marketing("new fund offers and SIP plans", "नए फंड ऑफ़र और एसआईपी योजनाएँ"),
            ANALYTICS,
            {"code": "sip_alerts", "name": "SIP and redemption alerts",
             "description": "Tell you about SIP instalments, redemptions and dividend payouts on SMS and WhatsApp.",
             "data_categories": ["mobile_number", "folio_number", "transaction_alerts"], "retention_days": 730},
            {"code": "portfolio_insights", "name": "Personalised portfolio insights",
             "description": "Analyse your holdings and risk profile to suggest rebalancing and new schemes.",
             "data_categories": ["holdings", "transactions", "risk_profile"], "retention_days": 365},
        ],
        "people": ["Asha Desai", "Ravi Shetty", "Kabir Desai", "Priya Malhotra", "Karan Mehta", "Anjali Kulkarni",
                   "Rohit Bansal", "Sara Thomas", "Gopal Krishnan", "Divya Saxena", "Mohan Rao"],
        "erasure_reason": "I redeemed all my units; please erase the data you no longer need.",
    },
    "onfi-demo-payments": {
        "kind_en": "payments app", "kind_hi": "भुगतान ऐप",
        "purposes": [
            marketing("cashback and merchant offers", "कैशबैक और व्यापारी ऑफ़र"),
            ANALYTICS,
            {"code": "fraud_risk_scoring", "name": "Fraud and risk scoring",
             "description": "Score each payment with your device and location signals to stop fraud on your account.",
             "data_categories": ["device_fingerprint", "approximate_location", "transaction_patterns"],
             "retention_days": 365, "involves_behavioural_tracking": True},
            {"code": "contacts_for_payments", "name": "Pay your contacts",
             "description": "Read your phone contacts to show which of them you can pay by UPI.",
             "data_categories": ["phone_contacts"], "retention_days": 90},
        ],
        "people": ["Asha Banerjee", "Ravi Pandey", "Kabir Banerjee", "Tanvi Shah", "Nikhil Jain", "Ritu Sinha",
                   "Ajay Mishra", "Mehak Arora", "Prakash Hegde", "Swati Dubey", "Irfan Qureshi"],
        "erasure_reason": "I deleted my wallet; please erase the data you no longer need.",
    },
}

# Background customers: (ref suffix, channel, purpose indexes to grant, index withdrawn afterwards or None)
CONSENT_PLAN = [
    ("0003", "web", [0, 1, 2], None),
    ("0004", "branch", [0, 2], 0),
    ("0005", "call_centre", [2, 3], None),
    ("0006", "mobile_app", [0, 1, 3], 1),
    ("0007", "api", [1], None),
    ("0008", "mobile_app", [0, 1, 2, 3], None),
    ("0009", "web", [3], 3),
    ("0010", "branch", [0, 2], None),
]


def notice_text(org_name: str, kind_en: str, kind_hi: str) -> dict[str, dict[str, str]]:
    return {
        "en": {
            "title": f"How {org_name} uses your personal data",
            "body": (
                f"{org_name} (a fictional {kind_en} used for demonstrations) is the Data Fiduciary for your personal "
                "data. We process only the data listed against each purpose below, and only for the purposes you "
                "choose. You can withdraw consent at any time from Privacy settings, as easily as you gave it; "
                "withdrawal does not affect processing already done. You can ask for a summary of your data, correct, "
                "complete, update or erase it, nominate someone to act for you, or raise a grievance with our "
                "Grievance Officer from Privacy settings. If you are not satisfied with our response, you may complain "
                "to the Data Protection Board of India."
            ),
        },
        "hi": {
            "title": f"{org_name} आपके व्यक्तिगत डेटा का उपयोग कैसे करता है",
            "body": (
                f"{org_name} (प्रदर्शन के लिए एक काल्पनिक {kind_hi}) आपके व्यक्तिगत डेटा का डेटा फ़िड्यूशरी है। हम नीचे "
                "हर उद्देश्य के सामने लिखा डेटा ही संसाधित करते हैं, और केवल उन्हीं उद्देश्यों के लिए जिन्हें आप चुनते हैं। "
                "आप गोपनीयता सेटिंग्स से किसी भी समय अपनी सहमति उतनी ही आसानी से वापस ले सकते हैं जितनी आसानी से आपने दी "
                "थी; सहमति वापस लेने से पहले हो चुकी प्रक्रिया पर असर नहीं पड़ता। आप अपने डेटा का सारांश माँग सकते हैं, उसे "
                "सुधार, पूरा, अद्यतन या मिटा सकते हैं, किसी को अपनी ओर से नामित कर सकते हैं, या गोपनीयता सेटिंग्स से हमारे "
                "शिकायत अधिकारी के पास शिकायत दर्ज कर सकते हैं। यदि आप हमारे उत्तर से संतुष्ट नहीं हैं, तो आप भारतीय डेटा "
                "संरक्षण बोर्ड से शिकायत कर सकते हैं।"
            ),
        },
    }


# --------------------------------------------------------------------------------------------------- the client

class ApiError(Exception):
    def __init__(self, method: str, path: str, status: int, detail: Any):
        super().__init__(f"{method} {path} -> HTTP {status}: {json.dumps(detail)[:400]}")
        self.status = status


class Api:
    """JSON client for the organisation API. The key lives in a header only; never in an error or a log line."""

    def __init__(self, base_url: str, key: str, timeout: float = 30):
        self.base, self._key, self.timeout = base_url.rstrip("/"), key, timeout

    def __call__(self, method: str, path: str, body: Any = None, query: dict | None = None,
                 idem: str | None = None) -> Any:
        url = self.base + path
        if query:
            url += "?" + urllib.parse.urlencode({k: v for k, v in query.items() if v is not None})
        headers = {"Authorization": f"Bearer {self._key}", "Accept": "application/json", "User-Agent": USER_AGENT}
        data = None
        if body is not None:
            data, headers["Content-Type"] = json.dumps(body).encode(), "application/json"
        if idem:
            headers["Idempotency-Key"] = idem
        req = urllib.request.Request(url, data=data, method=method, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as res:
                raw = res.read()
                return json.loads(raw) if raw else None
        except urllib.error.HTTPError as e:
            raw = e.read()
            try:
                detail = json.loads(raw).get("detail", raw.decode(errors="replace"))
            except (ValueError, AttributeError):
                detail = raw.decode(errors="replace")[:300]
            raise ApiError(method, path, e.code, detail) from None

    def all(self, path: str, query: dict | None = None) -> list:
        out, offset = [], 0
        while True:
            page = self("GET", path, query={**(query or {}), "limit": 200, "offset": offset}) or []
            out += page
            if len(page) < 200:
                return out
            offset += 200


def log(msg: str) -> None:
    print(msg, flush=True)


def alias(email: str, tag: str) -> str:
    local, _, domain = email.partition("@")
    return f"{local.split('+')[0]}+{tag}@{domain}"


# --------------------------------------------------------------------------------------------------- seeding

def seed_org(api: Api, slug: str, name: str, contact_email: str) -> dict:
    spec = ORGS[slug]
    current = api("GET", "/v1/api-keys/current")
    log(f"\n== {name} ({slug}) org {current['organization_id']} key {current['key']['prefix']}...")

    # Purposes: reuse by code.
    existing = {p["code"]: p for p in api.all("/v1/purposes")}
    purposes: list[dict] = []
    for p in spec["purposes"] + [KYC]:
        if p["code"] in existing:
            purposes.append(existing[p["code"]])
            continue
        body = {k: v for k, v in p.items() if k != "hi"}
        purposes.append(api("POST", "/v1/purposes", body))
        log(f"   purpose  {p['code']} ({p.get('legal_basis', 'consent')})")
    consent_purposes = [p for p in purposes if p["legal_basis"] == "consent"]
    by_code = {p["code"]: p for p in purposes}

    # Notices: version 1 in English and Hindi over every consent purpose, unless that language already has one.
    notices = {}
    for lang, text in notice_text(name, spec["kind_en"], spec["kind_hi"]).items():
        published = api("GET", "/v1/notices", query={"language": lang, "limit": 200})
        if published:
            notices[lang] = max(published, key=lambda n: n["version"])
            continue
        notices[lang] = api("POST", "/v1/notices", {"version": 1, "language": lang, "title": text["title"],
                                                    "body": text["body"],
                                                    "purpose_ids": [p["id"] for p in consent_purposes]})
        log(f"   notice   v1 {lang}: {text['title']}")
    notice = notices["en"]
    in_notice = set(notice["purpose_ids"])

    # Principals.
    people = spec["people"]

    def principal(ref: str, full_name: str, **extra) -> dict:
        found = api("GET", "/v1/principals", query={"external_ref": ref, "limit": 1})
        if found:
            return found[0]
        row = api("POST", "/v1/principals", {"external_ref": ref, "full_name": full_name, **extra})
        log(f"   customer {ref} {full_name}")
        return row

    p1 = principal("CUST-DEMO-0001", people[0], preferred_language="en")
    principal("CUST-DEMO-0002", people[1], preferred_language="hi")
    guardian = people[0]
    child = principal("CUST-DEMO-CHILD-7", f"{people[2].split()[0]} (12)", is_child=True, guardian_name=guardian,
                      guardian_email=alias(contact_email, f"guardian-{slug}"))
    if not child.get("guardian_verified_at"):
        api("POST", f"/v1/principals/{child['id']}/guardian-verification", {"method": "digilocker_token"})
        log("   guardian verified for CUST-DEMO-CHILD-7 (digilocker_token)")

    # Background customers with consents.
    granted = withdrawn = 0
    background: dict[str, dict] = {}
    for i, (suffix, channel, idxs, withdraw_idx) in enumerate(CONSENT_PLAN):
        ref = f"CUST-DEMO-{suffix}"
        person = principal(ref, people[3 + i], preferred_language="hi" if i % 3 == 2 else "en")
        background[suffix] = person
        if api("GET", f"/v1/principals/{person['id']}/consents", query={"limit": 1}):
            continue
        chosen = [spec["purposes"][j]["code"] for j in idxs]
        ids = [by_code[c]["id"] for c in chosen if by_code[c]["id"] in in_notice]
        if not ids:
            continue
        rows = api("POST", "/v1/consents", {"principal_id": person["id"], "notice_id": notice["id"],
                                            "purpose_ids": ids, "channel": channel, "user_agent": USER_AGENT},
                   idem=f"demo-seed-{slug}-{ref}-grant")
        granted += len(rows)
        if withdraw_idx is not None:
            code = spec["purposes"][withdraw_idx]["code"]
            target = next((c for c in rows if c["purpose_id"] == by_code[code]["id"]), None)
            if target:
                api("POST", f"/v1/consents/{target['id']}/withdraw",
                    {"reason": "Customer asked to stop (synthetic demo data)", "on_behalf_of": "data_principal"})
                withdrawn += 1
    if granted:
        log(f"   consents {granted} granted, {withdrawn} withdrawn across {len(CONSENT_PLAN)} customers")

    # Rights requests (only for customers that have none yet).
    def request(person: dict, body: dict, to: list[tuple[str, dict]], tag: str) -> None:
        if api("GET", "/v1/data-requests", query={"principal_id": person["id"], "limit": 1}):
            return
        row = api("POST", "/v1/data-requests", {"principal_id": person["id"], **body},
                  idem=f"demo-seed-{slug}-{tag}")
        for status, extra in to:
            row = api("POST", f"/v1/data-requests/{row['id']}/transition", {"to_status": status, **extra})
        log(f"   request  {body['request_type']} via {body['channel']} -> {row['status']}")

    request(p1, {"request_type": "erasure", "channel": "whatsapp", "channel_reference": "wamid.DEMO-0001",
                 "details": {"reason": spec["erasure_reason"]}},
            [("in_progress", {"note": "Checking retention obligations before erasing (synthetic)."})], "0001-erasure")
    request(background["0003"], {"request_type": "access", "channel": "email", "channel_reference": "msg-DEMO-0003",
                                 "details": {"note": "Please send me a summary of my data."}}, [], "0003-access")
    request(background["0004"], {"request_type": "grievance", "channel": "phone",
                                 "details": {"description": "I still received an offer SMS after withdrawing "
                                                            "marketing consent."}},
            [("in_progress", {"note": "Checking the messaging provider's suppression list (synthetic)."})],
            "0004-grievance")
    request(background["0005"], {"request_type": "correction", "channel": "branch",
                                 "details": {"fields": {"mailing_address": "New address given at the branch "
                                                                           "(synthetic)"}}},
            [("completed", {"note": "Address updated in the core system (synthetic)."})], "0005-correction")
    request(background["0006"], {"request_type": "access", "channel": "app", "details": {}},
            [("completed", {"response": {"summary": "Synthetic summary: profile, consents and app usage on file.",
                                         "categories": ["name", "mobile_number", "app_usage"]}})], "0006-access")

    # The session server's narrow key. A deployment where key managers cannot grant sessions:mint yet refuses it (403):
    # the organisation is seeded anyway and the key is issued on a later run.
    try:
        key = api("POST", "/v1/api-keys", {"name": SESSION_KEY_NAME, "scopes": SESSION_KEY_SCOPES})
        log(f"   key      {SESSION_KEY_NAME} {key['prefix']}... ({', '.join(SESSION_KEY_SCOPES)})")
    except ApiError as e:
        if e.status != 403:
            raise
        key = None
        log(f"   key      {SESSION_KEY_NAME} NOT issued: {e}")

    return {
        "api_key": key and key["key"], "api_key_id": key and key["id"], "seed_key_id": current["key"]["id"],
        "customers": test_customers(slug),
    }


def test_customers(slug: str) -> list[dict]:
    """The customers the apps offer on their sign-in screen (the seeded ones with no consents, and the minor)."""
    people = ORGS[slug]["people"]
    labels = {
        "CUST-DEMO-0001": f"{people[0]} (adult customer, English)",
        "CUST-DEMO-0002": f"{people[1]} (adult customer, Hindi)",
        "CUST-DEMO-CHILD-7": f"{people[2].split()[0]}, 12 (minor: consent by a verified guardian)",
    }
    return [{"external_ref": ref, "label": label, "acts_through_guardian": ref.endswith("CHILD-7")}
            for ref, label in labels.items()]


def revoke_old_session_keys(api: Api, keep_id: str) -> None:
    for k in api.all("/v1/api-keys"):
        if k["name"] == SESSION_KEY_NAME and k["id"] != keep_id and not k.get("revoked_at"):
            api("POST", f"/v1/api-keys/{k['id']}/revoke")
            log(f"   revoked  older {SESSION_KEY_NAME} key {k['prefix']}...")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--base-url", default="https://consenzy.onfinance.ai")
    ap.add_argument("--keys", type=Path, default=Path.home() / ".consenzy-demo" / "bootstrap.json")
    ap.add_argument("--out", type=Path, default=Path.home() / ".consenzy-demo" / "session-server.orgs.json")
    ap.add_argument("--contact-email", default=os.environ.get("DEMO_CONTACT_EMAIL", ""),
                    help="Guardian addresses are plus-aliases of this (default: DEMO_CONTACT_EMAIL)")
    ap.add_argument("--only", action="append", help="Seed only this slug (repeatable)")
    ap.add_argument("--revoke-seed-key", action="store_true", help="Revoke the key from --keys when done")
    ap.add_argument("--session-keys", type=Path,
                    help="Write --out only, from a JSON {slug: session-server key} issued in the console; calls nothing")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    if args.session_keys:
        given = json.loads(args.session_keys.read_text())
        meta = {o["slug"]: o for o in json.loads(args.keys.read_text())["orgs"]} if args.keys.exists() else {}
        orgs = []
        for slug in ORGS:
            if slug not in given:
                continue
            if not str(given[slug]).startswith("cdm_"):
                ap.error(f"{slug}: not an org API key")
            m = meta.get(slug, {})
            orgs.append({"slug": slug, "name": m.get("name", slug), "re_type": m.get("re_type"),
                         "org_id": m.get("org_id"), "api_key": given[slug], "customers": test_customers(slug)})
        doc = {"base_url": args.base_url.rstrip("/"), "default_org": "onfi-demo-bank", "orgs": orgs}
        args.out.parent.mkdir(parents=True, exist_ok=True)
        fd = os.open(args.out, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as f:
            json.dump(doc, f, indent=2, ensure_ascii=False)
        log(f"wrote {args.out} ({len(orgs)} organisations; mode 600)")
        return 0

    if args.dry_run:
        for slug, spec in ORGS.items():
            codes = [p["code"] for p in spec["purposes"]] + [KYC["code"]]
            log(f"{slug}: purposes {', '.join(codes)}; notice v1 en+hi; customers CUST-DEMO-0001, -0002, -CHILD-7 "
                f"(testing) + {len(CONSENT_PLAN)} with consents; 5 rights requests; key {SESSION_KEY_NAME}")
        return 0
    if "@" not in args.contact_email:
        ap.error("--contact-email (or DEMO_CONTACT_EMAIL) is required for the guardian's address")
    keys = json.loads(args.keys.read_text())["orgs"]
    prior = json.loads(args.out.read_text()) if args.out.exists() else {"orgs": []}
    out = {"base_url": args.base_url.rstrip("/"), "default_org": "onfi-demo-bank",
           "orgs": [o for o in prior.get("orgs", []) if args.only and o["slug"] not in args.only]}
    failed, pending = [], []
    for org in keys:
        if org["slug"] not in ORGS or (args.only and org["slug"] not in args.only):
            continue
        api = Api(args.base_url, org["api_key"])
        try:
            seeded = seed_org(api, org["slug"], org["name"], args.contact_email)
            if seeded["api_key"] is None:
                pending.append(org["slug"])
            else:
                revoke_old_session_keys(api, seeded["api_key_id"])
            if args.revoke_seed_key:
                api("POST", f"/v1/api-keys/{seeded['seed_key_id']}/revoke")
                log("   revoked  the seeding key")
        except ApiError as e:
            log(f"   FAILED   {e}")
            failed.append(org["slug"])
            continue
        if seeded["api_key"] is None:
            continue
        out["orgs"].append({"slug": org["slug"], "name": org["name"], "re_type": org["re_type"],
                            "org_id": org["org_id"], "api_key": seeded["api_key"], "customers": seeded["customers"]})
    out["orgs"].sort(key=lambda o: list(ORGS).index(o["slug"]))
    args.out.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(args.out, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(out, f, indent=2, ensure_ascii=False)
    log(f"\nwrote {args.out} ({len(out['orgs'])} organisations; mode 600)")
    if pending:
        log(f"seeded, but no session-server key yet (sessions:mint refused): {', '.join(pending)}")
    if failed:
        log(f"FAILED: {', '.join(failed)}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
