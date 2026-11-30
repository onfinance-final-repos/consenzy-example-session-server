"""Create the five demo organisations on a Consenzy deployment and invite their first Admin.

Runs INSIDE the deployment's API container, where CDM_ADMIN_TOKEN already is, so the operator token never leaves the
server. Standard library only. From your workstation (the redirect keeps the keys out of your terminal):

    (umask 077; ssh <you>@<consenzy-host> \
      'cd <consenzy checkout> && docker compose exec -T -e INVITE_EMAIL=you@onfinance.in api python -' \
      < demo-orgs/create_demo_orgs.py > ~/.consenzy-demo/bootstrap.json)

stdout is JSON only: {"created_at", "orgs": [{"slug", "name", "re_type", "org_id", "api_key", "key_kind"}]}.
Progress goes to stderr. Safe to run again: an organisation that already exists is reused, and the operator issues it a
fresh seeding key instead of a bootstrap key; an Admin invitation that is pending or accepted is not sent twice.

Every organisation, person and address here is fictional (the DPO and grievance addresses are plus-aliases of
INVITE_EMAIL, so nothing goes to a stranger).
"""
from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import UTC, datetime

API = os.environ.get("CONSENZY_INTERNAL_URL", "http://127.0.0.1:8000")
TOKEN = os.environ.get("CDM_ADMIN_TOKEN", "")
INVITE_EMAIL = os.environ.get("INVITE_EMAIL", "").strip().lower()

# What the local seeder needs on an organisation that already existed (a new one gets the bootstrap key, which holds
# every organisation scope except actor:assert). keys:manage + sessions:mint + consents:check let it issue the mobile
# session server's own narrow key.
SEED_SCOPES = [
    "org:read", "org:write", "config:read", "config:write", "purposes:legitimate_use", "consents:read",
    "consents:write", "consents:check", "requests:read", "requests:write", "keys:manage", "sessions:mint",
    "audit:read",
]

ORGS = [
    {"slug": "onfi-demo-bank", "name": "OnFi Demo Bank", "legal_name": "OnFi Demo Bank Ltd (fictional)",
     "re_type": "Bank", "sdf": True, "dpo_name": "Meera Iyer (fictional DPO)"},
    {"slug": "onfi-demo-nbfc", "name": "OnFi Demo Finance", "legal_name": "OnFi Demo Finance Ltd (fictional NBFC)",
     "re_type": "NBFC", "sdf": False, "dpo_name": "Rohan Kulkarni (fictional DPO)"},
    {"slug": "onfi-demo-insurance", "name": "OnFi Demo Life Insurance",
     "legal_name": "OnFi Demo Life Insurance Co Ltd (fictional)", "re_type": "Insurer", "sdf": True,
     "dpo_name": "Farah Siddiqui (fictional DPO)"},
    {"slug": "onfi-demo-amc", "name": "OnFi Demo Mutual Fund",
     "legal_name": "OnFi Demo Asset Management Co Ltd (fictional)", "re_type": "AMC", "sdf": False,
     "dpo_name": "Vikram Shetty (fictional DPO)"},
    {"slug": "onfi-demo-payments", "name": "OnFi Demo Pay", "legal_name": "OnFi Demo Payments Pvt Ltd (fictional)",
     "re_type": "Payments", "sdf": False, "dpo_name": "Ananya Bose (fictional DPO)"},
]


def log(msg: str) -> None:
    print(msg, file=sys.stderr, flush=True)


def call(method: str, path: str, body: dict | None = None, query: dict | None = None):
    url = API + path + ("?" + urllib.parse.urlencode(query) if query else "")
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        "Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json", "Accept": "application/json",
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            raw = res.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")[:500]
        raise SystemExit(f"{method} {path} -> HTTP {e.code}: {detail}") from None


def alias(tag: str) -> str:
    local, _, domain = INVITE_EMAIL.partition("@")
    return f"{local.split('+')[0]}+{tag}@{domain}"


def find_org(slug: str) -> dict | None:
    for org in call("GET", "/v1/admin/organizations", query={"q": slug, "limit": 50}) or []:
        if org.get("slug") == slug:
            return org
    return None


def ensure_admin_invite(org_id: str) -> str:
    people = call("GET", f"/v1/admin/organizations/{org_id}/members") or {}
    for m in people.get("members", []):
        if (m.get("email") or "").lower() == INVITE_EMAIL and m.get("role") == "admin":
            return "already a member"
    for inv in people.get("invitations", []):
        if (inv.get("email") or "").lower() == INVITE_EMAIL and inv.get("status") == "pending":
            return "invitation already pending"
    call("POST", f"/v1/admin/organizations/{org_id}/invitations", {"email": INVITE_EMAIL, "role": "admin"})
    return "invited"


def main() -> None:
    if not TOKEN:
        raise SystemExit("CDM_ADMIN_TOKEN is not set: run this inside the Consenzy API container (docker compose exec -T api python -)")
    if "@" not in INVITE_EMAIL:
        raise SystemExit("set INVITE_EMAIL (docker compose exec -T -e INVITE_EMAIL=you@onfinance.in api python -)")
    out = []
    for spec in ORGS:
        org = find_org(spec["slug"])
        if org is None:
            created = call("POST", "/v1/admin/organizations", {
                "slug": spec["slug"], "name": spec["name"], "legal_name": spec["legal_name"],
                "is_significant_data_fiduciary": spec["sdf"], "dpo_name": spec["dpo_name"],
                "dpo_email": alias(f"dpo-{spec['slug']}"), "grievance_email": alias(f"grievance-{spec['slug']}"),
                "initial_key_name": "demo-bootstrap",
            })
            org, key, kind = created["organization"], created["api_key"]["key"], "bootstrap"
            log(f"created  {spec['slug']}  {org['id']}")
        else:
            stamp = datetime.now(UTC).strftime("%Y%m%d%H%M%S")
            issued = call("POST", f"/v1/admin/organizations/{org['id']}/api-keys",
                          {"name": f"demo-seeder-{stamp}", "scopes": SEED_SCOPES})
            key, kind = issued["key"], "seeder"
            log(f"exists   {spec['slug']}  {org['id']}  (issued a seeding key)")
        log(f"         admin {ensure_admin_invite(org['id'])}")
        out.append({"slug": spec["slug"], "name": spec["name"], "re_type": spec["re_type"], "org_id": org["id"],
                    "api_key": key, "key_kind": kind})
    print(json.dumps({"created_at": datetime.now(UTC).isoformat(), "orgs": out}, indent=2))
    log("done: stdout holds the keys; keep that file private (chmod 600)")


main()
