# Consenzy example session server

The backend half of the Consenzy mobile example apps. It does the two jobs that need an organisation API key, so the
key stays on a server and never ships inside an app:

| Endpoint | What it does | Consenzy call (live mode) |
|---|---|---|
| `POST /session` `{"external_ref", "acting_as"?}` | Mints a short-lived principal session (`cps_…`) for the signed-in customer and tells the app which base URL to give the SDK | `POST /v1/principal-sessions` |
| `POST /consent-check` `{"external_ref", "purpose_code"}` | Asks the consent ledger whether a purpose is allowed before your backend processes data for it | `POST /v1/consents/check` |
| `GET /demo-customers` | The synthetic customers the example apps offer on their sign-in screen | none |
| `GET /healthz` | Liveness and mode | none |

In **demo mode** (the default) it also serves an in-memory mock of the Consenzy principal API under `/v1/me`, so the
apps work end to end without any Consenzy organisation. Everything in demo mode is synthetic
([`src/fixtures.json`](src/fixtures.json)): a fictional "Demo Bank" notice in English and Hindi with three purposes,
an adult customer `CUST-DEMO-0001` (with one erasure request that "arrived on WhatsApp") and a minor
`CUST-DEMO-CHILD-7` whose consent only a guardian session can give (DPDP Act s.9).

The example apps:

| Platform | Repository |
|---|---|
| Android (Kotlin, Jetpack Compose) | [never2average/consenzy-example-android](https://github.com/never2average/consenzy-example-android) |
| iOS (Swift, SwiftUI) | [never2average/consenzy-example-ios](https://github.com/never2average/consenzy-example-ios) |
| Flutter | [never2average/consenzy-example-flutter](https://github.com/never2average/consenzy-example-flutter) |
| React Native | [never2average/consenzy-example-react-native](https://github.com/never2average/consenzy-example-react-native) |

Each app also has a fully in-app demo mode (no server at all). Point an app at this server to see the real
token flow.

## Web bank

The same server also serves a **web example**: a net-banking site for each organisation at `/o/<slug>/` (one site,
themed per organisation, in [`web/`](web/)). Open it in any browser, on a laptop or a phone:

```
http://localhost:8787/o/onfi-demo-bank/            # demo mode or live mode
https://<your-tunnel>/o/onfi-demo-nbfc/            # behind a tunnel (TRUST_PROXY=1)
```

`GET /` lists every organisation with an **Open the web bank** link. The site has the mobile apps' screens: log in as a
demo customer or open an account, the first-run privacy choices, Home, Offers (gated by `POST /consent-check`, fail
closed), a Privacy centre and Profile. Consent, withdrawal and rights requests use Consenzy's own drop-in widgets
(`<cdm-consent-banner>`, `<cdm-consent-manager>`, `<cdm-rights-request>` from `@onfinance/consenzy/widget`, vendored
in [`web/vendor/consenzy/`](web/vendor/consenzy/VERSION)) themed with the organisation's colours, so what a customer
does here is what a bank's real site would embed. The balances, transactions and offers are fake.

How it reaches Consenzy:

- It calls this server's routes with `X-Consenzy-App: web`, so with a `web` entry in `app_keys` its sessions,
  consents and requests record the organisation's **Web app** application.
- The browser needs Consenzy's principal API (`/v1/me`). In demo mode that is the mock on this same origin. In live
  mode `/session` answers the web example with `base_url: https://<this server>/consenzy`, and this server relays
  `/consenzy/v1/me/*` to Consenzy: only `/v1/me`, only GET and POST, only with a principal session (`Bearer cps_…`),
  and only the content-type, accept, accept-language, idempotency-key and user-agent headers. The org keys are never
  used for it. A real site instead lists its origin under the web application's **allowed origins** in Consenzy
  (console › Applications) and calls Consenzy directly; the relay exists because a quick tunnel's URL changes on every
  restart.
- The page is served with a strict Content-Security-Policy (`script-src 'self'`, `connect-src 'self'`,
  `frame-ancestors 'none'`) and never sees a `cdm_` key.

To update the vendored SDK: in `consent-data-master/sdks/js` run `npm ci && npm run build`, then copy
`dist/index.js`, `dist/widget.js` and `dist/chunk-*.js` (without their source-map comments) into `web/vendor/consenzy/`
and update `VERSION`.

## Run it

Requires Node.js 20.10 or later.

```bash
npm ci
npm start            # demo mode on http://localhost:8787
npm test
```

From an Android emulator the server is `http://10.0.2.2:8787`; from the iOS simulator it is `http://localhost:8787`.
In demo mode `/session` answers with `base_url` set to the host the app called, so the SDK talks to the mock API on
the same server.

```bash
curl -s -X POST localhost:8787/session -H 'content-type: application/json' -d '{"external_ref":"CUST-DEMO-0001"}'
# {"token":"cps_demo_…","principal_id":"…","acting_as":"data_principal","capabilities":[…],"base_url":"http://localhost:8787","mode":"demo"}

curl -s -X POST localhost:8787/consent-check -H 'content-type: application/json' \
  -d '{"external_ref":"CUST-DEMO-0001","purpose_code":"marketing"}'
# {"allowed":false,…} until the customer grants "marketing" in the app
```

## Live mode (a real Consenzy organisation)

1. In the Consenzy portal, register the app under **Configuration → Applications** and issue an API key for this
   backend under **Settings → API Keys** with the `sessions:mint`, `consents:check`, `consents:write`, `requests:read`, `requests:write` and `config:write` scopes (a principal session gets only what its minting key holds).
2. Create principals with the external references you want to test (or set `ALLOWED_EXTERNAL_REFS` to your own).
3. Copy `.env.example` to `.env` (git-ignored) and set:

   ```bash
   CONSENZY_MODE=live
   CONSENZY_BASE_URL=https://consenzy.onfinance.ai     # or your own deployment
   CONSENZY_API_KEY=cdm_…                             # server-side only; never in an app
   ```

4. `node --env-file=.env src/index.js`

The server refuses to start in live mode without both values, and refuses a key that is not an org key (`cdm_…`).
It never returns the key to the app: `/session` returns only the `cps_…` session token.

## Live mode, several organisations

One server can serve several Consenzy organisations, each with its own key and customers. Point
`CONSENZY_ORGS_FILE` at a JSON file (keep it outside the repository, mode 600):

```json
{
  "base_url": "https://consenzy.onfinance.ai",
  "default_org": "onfi-demo-bank",
  "orgs": [
    {
      "slug": "onfi-demo-bank", "name": "OnFi Demo Bank", "re_type": "Bank", "api_key": "cdm_…",
      "customers": [{ "external_ref": "CUST-DEMO-0001", "label": "Asha Verma (adult customer)", "acts_through_guardian": false }]
    }
  ]
}
```

```bash
CONSENZY_MODE=live CONSENZY_ORGS_FILE=$HOME/.consenzy-demo/session-server.orgs.json TRUST_PROXY=1 npm start
```

Each organisation gets its own routes under `/o/<slug>` (`/o/<slug>/session`, `/o/<slug>/consent-check`,
`/o/<slug>/demo-customers`), so an app picks the organisation by the session server URL it is given, for example
`https://<host>/o/onfi-demo-nbfc`. Every example app keeps that path when it calls the server, so no app change is
needed. The routes at `/` serve `default_org`. `GET /orgs` lists each organisation's URL (never a key), and `/` shows
the same list as a page to open on a phone. Each organisation's customers are its own: a customer of another
organisation is refused with 403. `TRUST_PROXY=1` takes the scheme and host from `X-Forwarded-*`, so the URLs it prints
are the tunnel's https ones (for example behind `cloudflared tunnel --url http://localhost:8787`).

**One key per app (optional).** Register each app in the organisation (console › Applications: Flutter, React Native,
Android, iOS, Web), issue it its own key with `application_id` set, and list those keys under the organisation:

```json
{ "slug": "onfi-demo-bank", "api_key": "cdm_…", "app_keys": { "flutter": "cdm_…", "react_native": "cdm_…", "android": "cdm_…", "ios": "cdm_…", "web": "cdm_…" }, "customers": [] }
```

Every example app sends `X-Consenzy-App: flutter | react_native | android | ios`, and the web bank sends `web`. The server answers `/session`,
`/consent-check` and `/signup` with that app's key, so the sessions it mints record the application, and so do the
consents, rights requests and new customers made in them (the console's Consents page filters by Application). A
request without the header, or from an app with no key here, uses `api_key`.

### The OnFinance demo organisations

[`demo-orgs/`](demo-orgs/) sets up five demo organisations on a Consenzy deployment, one per kind of regulated
entity (bank, NBFC, insurer, AMC, payments), and writes the file above:

1. [`create_demo_orgs.py`](demo-orgs/create_demo_orgs.py) runs inside the deployment's API container (where the
   operator token is), creates the organisations, invites their first Admin and prints one key per organisation:

   ```bash
   mkdir -p ~/.consenzy-demo && (umask 077; ssh <you>@<consenzy-host> \
     'docker exec -i -e INVITE_EMAIL=you@onfinance.in consenzy-api-1 python -' \
     < demo-orgs/create_demo_orgs.py > ~/.consenzy-demo/bootstrap.json)
   ```

2. [`seed_demo_orgs.py`](demo-orgs/seed_demo_orgs.py) uses those keys over the public API: purposes for that kind of
   entity (always including `marketing`, which the apps' consent check uses), privacy notice v1 in English and Hindi,
   test customers `CUST-DEMO-0001`, `CUST-DEMO-0002` and `CUST-DEMO-CHILD-7` (guardian verified) with no consents, eight
   more customers with consents and rights requests so the console has data, and a key for this server
   (`sessions:mint`, `consents:check`, plus `consents:write`, `requests:read`, `requests:write` and `config:write`:
   a principal session gets only what its minting key holds, and `/signup` creates customers):

   ```bash
   python3 demo-orgs/seed_demo_orgs.py --contact-email you@onfinance.in --revoke-seed-key
   ```

   It is safe to run again: it reuses what exists, issues a fresh session-server key and revokes the previous one.
   `--dry-run` prints the plan. Every person is synthetic; guardian addresses are plus-aliases of `--contact-email`.

3. Optional: [`push_to_investigation.mjs`](demo-orgs/push_to_investigation.mjs) pushes one organisation's evidence
   (profile, purpose register, notice versions, consent ledger with withdrawals, rights requests, breaches, audit
   trail, hash-chain checks) into an Investigation platform pipeline as entities and files, so a DPDP audit can run on
   it. It reads only Consenzy's internal principal ids, never names, emails or phone numbers. The audit's findings
   come back through the organisation's Settings › Integrations › Investigation Platform webhook:

   ```bash
   INVESTIGATION_CLI_DIR=<investigation-saver>/apps/cli node demo-orgs/push_to_investigation.mjs \
     ~/.consenzy-demo/investigation-sync.json [--dry-run]
   ```

   The config (mode 600) names `base_url`, `org_slug`, a read-only Consenzy `api_key`, the platform `pipeline_id` and
   `tenant`; the platform side uses the Investigation CLI's own login.

## Before you copy this into production

- **Authenticate the customer.** This example takes `external_ref` from the request body and checks it against an
  allow-list so it is not an open session-minting service. Your backend must derive the customer from its own login
  instead and never trust the client to say who it is.
- **Guardians (s.9).** Mint `acting_as: "guardian"` only after you have authenticated the parent or lawful guardian,
  and verify the guardian once in Consenzy (`POST /v1/principals/{id}/guardian-verification`).
- Keep the TTL short (this example uses 900 seconds) and serve the endpoint over HTTPS only.
- **Web: call Consenzy directly.** Drop the `/consenzy` relay: add your site's origin to its web application's allowed
  origins in Consenzy and return Consenzy's own URL as `base_url`.

## Licence

The example code is MIT licensed (see [LICENSE](LICENSE)). Consenzy client SDKs are Apache-2.0; the Consenzy server
and API are proprietary OnFinance software and are not part of this repository.
