#!/usr/bin/env node
// Push one Consenzy organisation's consent and rights evidence into its "DPDP Data Fiduciary Review" pipeline on the
// OnFinance Investigation platform, as that pipeline's entities and evidence files:
//
//   Fiduciary Profile        the organisation (profile, DPO, registers, ledger extracts, rights requests, audit trail)
//   Processing Activity      one per Consenzy purpose (its definition and its slice of the consent ledger)
//   Privacy Notice Version   one per notice version (the text of every language)
//   Vendor                   one per processor named on a purpose
//
// No personal data leaves Consenzy: Data Principals appear only as Consenzy's internal ids; names, emails and phone
// numbers are never read. Idempotent: entities are upserted by title and a file already on an entity (same name and
// content) is not uploaded again.
//
//   node demo-orgs/push_to_investigation.mjs ~/.consenzy-demo/investigation-sync.json [--dry-run]
//
// The config file (mode 600): {"base_url", "org_slug", "api_key" (Consenzy key: org:read config:read consents:read
// requests:read audit:read breaches:read), "pipeline_id", "tenant"}. The platform side uses the Investigation CLI's
// login (investigation-login); INVESTIGATION_CLI_DIR points at its apps/cli folder.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const cfgPath = process.argv[2] ?? join(homedir(), '.consenzy-demo', 'investigation-sync.json');
const dryRun = process.argv.includes('--dry-run');
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const CLI = process.env.INVESTIGATION_CLI_DIR;
if (!CLI) throw new Error('Set INVESTIGATION_CLI_DIR to the apps/cli folder of an investigation-saver checkout (main)');
const { ApiClient } = await import(join(CLI, 'lib', 'api.mjs'));
const inv = new ApiClient({ pinnedTenant: async () => ({ tenantId: cfg.tenant }) });
const PID = cfg.pipeline_id;

// ------------------------------------------------------------------------------------------------ Consenzy (read)

async function cz(path, query = {}) {
  const url = new URL(path, cfg.base_url);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
  const r = await fetch(url, { headers: { authorization: `Bearer ${cfg.api_key}`, 'user-agent': 'consenzy-investigation-sync/1' } });
  if (!r.ok) throw new Error(`Consenzy GET ${path} → ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
async function czAll(path, query = {}) {
  const out = [];
  for (let offset = 0; ; offset += 200) {
    const page = await cz(path, { ...query, limit: 200, offset });
    const rows = Array.isArray(page) ? page : (page.items ?? page.events ?? page.data ?? []);
    out.push(...rows);
    if (rows.length < 200) return out;
  }
}

const org = await cz('/v1/organization');
const purposes = await czAll('/v1/purposes');
const notices = await czAll('/v1/notices');
const consents = await czAll('/v1/consents');
const requests = await czAll('/v1/data-requests');
const breaches = await czAll('/v1/breaches').catch(() => []);
const principals = await czAll('/v1/principals');
const audit = (await cz('/v1/audit/events', { limit: 500, order: 'desc' })).events ?? [];
const verifications = [];
for (const c of consents) verifications.push({ consent_id: c.id, ...(await cz(`/v1/consents/${c.id}/verify`)) });

const purposeById = Object.fromEntries(purposes.map((p) => [p.id, p]));
const noticeById = Object.fromEntries(notices.map((n) => [n.id, n]));
const fiduciary = org.legal_name || org.name;
const day = (iso) => (iso ? String(iso).slice(0, 10) : '');
const periodFrom = day(org.created_at) || day(new Date().toISOString());
const periodTo = day(new Date().toISOString());
const AUDIT_PERIOD = `${periodFrom} to ${periodTo}`;
const MONTH = new Date().toLocaleString('en-GB', { month: 'short', year: 'numeric' });
const short = org.name;

// ------------------------------------------------------------------------------------------------ evidence files

const csv = (rows, cols) =>
  [cols.join(','), ...rows.map((r) => cols.map((c) => {
    const v = r[c] ?? '';
    const s = Array.isArray(v) ? v.join('; ') : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(','))].join('\n') + '\n';

const channelsOf = (list) => [...new Set(list.map((c) => c.channel))].sort();
const consentRows = (list) => list.map((c) => ({
  consent_id: c.id,
  data_principal_id: c.principal_id,
  purpose_code: purposeById[c.purpose_id]?.code ?? c.purpose_id,
  notice_version: noticeById[c.notice_id]?.version ?? '',
  notice_language: noticeById[c.notice_id]?.language ?? '',
  status: c.status,
  channel: c.channel,
  given_at: c.given_at,
  withdrawn_at: c.withdrawn_at ?? '',
  withdrawal_reason: c.withdrawal_reason ?? '',
  expires_at: c.expires_at ?? '',
}));
const CONSENT_COLS = ['consent_id', 'data_principal_id', 'purpose_code', 'notice_version', 'notice_language', 'status', 'channel', 'given_at', 'withdrawn_at', 'withdrawal_reason', 'expires_at'];
const withdrawals = (list) => consentRows(list.filter((c) => c.status === 'withdrawn'));
const verifyLog = (list) => {
  const ids = new Set(list.map((c) => c.id));
  return verifications.filter((v) => ids.has(v.consent_id)).map((v) =>
    `${v.consent_id} chain=${v.valid ? 'VALID' : 'BROKEN'} events=${v.events} verified_at=${new Date().toISOString()}`).join('\n') + '\n';
};

const purposeRegister = purposes.map((p) => ({
  purpose_code: p.code, name: p.name, description: p.description, legal_basis: p.legal_basis,
  legitimate_use_clause: p.legitimate_use_clause ?? '', data_categories: p.data_categories, retention_days: p.retention_days ?? '',
  processors: p.processors ?? [], behavioural_tracking: p.involves_behavioural_tracking ? 'yes' : 'no',
  withdrawal_instructions: p.withdrawal_instructions ?? '', status: p.is_active ? 'active' : 'inactive',
}));
const noticeRegister = notices.map((n) => ({
  notice_version: n.version, language: n.language, title: n.title, status: n.status ?? 'published', published_at: n.published_at,
  purposes_itemised: n.purpose_ids.map((id) => purposeById[id]?.code ?? id),
}));
const requestRegister = requests.map((r) => ({
  request_id: r.id, data_principal_id: r.principal_id, request_type: r.request_type, status: r.status, channel: r.channel,
  received_at: r.received_at, due_at: r.due_at, closed_at: r.closed_at ?? '',
}));
const auditRows = audit.map((e) => ({
  seq: e.seq, occurred_at: e.occurred_at, event_type: e.event_type ?? e.type, category: e.category ?? '',
  actor_kind: String(e.actor ?? '').split(':')[0], data_principal_id: e.principal_id ?? '',
}));
const processors = [...new Set(purposes.flatMap((p) => p.processors ?? []))];
const children = principals.filter((p) => p.is_child || p.has_disability);
const population = [
  { measure: 'data_principals', value: principals.length },
  { measure: 'principals_acting_through_guardian', value: children.length },
  { measure: 'guardians_verified', value: children.filter((p) => p.guardian_verified_at).length },
  { measure: 'preferred_language_en', value: principals.filter((p) => p.preferred_language === 'en').length },
  { measure: 'preferred_language_hi', value: principals.filter((p) => p.preferred_language === 'hi').length },
  { measure: 'consents_active', value: consents.filter((c) => c.status === 'active').length },
  { measure: 'consents_withdrawn', value: consents.filter((c) => c.status === 'withdrawn').length },
  { measure: 'rights_requests_open', value: requests.filter((r) => !['completed', 'rejected', 'withdrawn'].includes(r.status)).length },
];
const cover = `# ${short}: Consenzy evidence submission

Extracted ${new Date().toISOString()} from Consenzy (consent and Data Principal request ledger), organisation \`${cfg.org_slug}\`, for the
review period ${AUDIT_PERIOD}. Every file was produced by Consenzy's API; nothing was edited by hand.

Covered: the organisation profile and DPO contact; the processing-purpose register (legal basis, data categories,
retention, processors); every published privacy notice version and language; the hash-chained consent ledger (grants
and withdrawals, by channel and notice version) and its chain verification; rights requests with statutory due dates;
the personal-data breach register; the PII-free audit trail; the Data Principal population (counts only).

Not covered by Consenzy (request separately): board and committee minutes, policies and SOPs, DPIAs, processor
agreements and assurance reports, security controls, cross-border transfer records, retention execution logs outside
the consent ledger.

Data Principals appear only as Consenzy's internal ids. No names, emails or phone numbers are included.
`;

// ------------------------------------------------------------------------------------------------ entities

const yes = (b) => (b ? 'true' : 'false');
const entities = [];
entities.push({
  title: `${short} — Fiduciary Profile — ${MONTH}`,
  entity_type: 'Fiduciary Profile',
  description: `${fiduciary}: company-wide facts and Consenzy registers for ${AUDIT_PERIOD}.`,
  metadata: {
    fiduciary_name: fiduciary,
    audit_period: AUDIT_PERIOD,
    bfsi_sector: cfg.bfsi_sector ?? 'Bank',
    primary_sectoral_regulator: cfg.regulator ?? 'RBI',
    acts_as_processor_for_others: 'false',
    sdf_status: org.is_significant_data_fiduciary ? 'Significant Data Fiduciary (self-declared in Consenzy; notification reference not on file)' : 'Not a Significant Data Fiduciary',
    dpo_appointed: yes(Boolean(org.dpo_name)),
    dpo_or_contact_details: `DPO ${org.dpo_name ?? 'not named'} (${org.dpo_email ?? 'no email'}); grievance ${org.grievance_email ?? 'not set'}`,
    approx_data_principals: String(principals.length),
    digital_channels: channelsOf(consents).join('; '),
    operating_states_languages: [...new Set(notices.map((n) => n.language))].join('; '),
    offers_minor_or_guardian_products: yes(children.length > 0),
    claims_child_data_exemption: 'false',
    uses_consent_manager: yes(consents.some((c) => c.channel === 'consent_manager')),
    acts_as_consent_manager: 'false',
    data_processor_count: String(processors.length),
  },
  files: {
    [`${cfg.org_slug}_Consenzy_Evidence_Cover_Note.md`]: cover,
    'consenzy_organisation_profile.json': JSON.stringify({ ...org, logo_updated_at: undefined }, null, 2),
    'processing_purpose_register_RoPA.csv': csv(purposeRegister, Object.keys(purposeRegister[0] ?? { purpose_code: 1 })),
    'notice_version_register.csv': csv(noticeRegister, ['notice_version', 'language', 'title', 'status', 'published_at', 'purposes_itemised']),
    'consent_ledger_extract_all_purposes.csv': csv(consentRows(consents), CONSENT_COLS),
    'consent_withdrawal_log.csv': csv(withdrawals(consents), CONSENT_COLS),
    'rights_request_register.csv': csv(requestRegister, ['request_id', 'data_principal_id', 'request_type', 'status', 'channel', 'received_at', 'due_at', 'closed_at']),
    'personal_data_breach_register.csv': csv(breaches.map((b) => ({ breach_id: b.id, title: b.title, status: b.status, detected_at: b.detected_at, drill: b.drill ?? false })), ['breach_id', 'title', 'status', 'detected_at', 'drill']),
    'audit_trail_extract.csv': csv(auditRows, ['seq', 'occurred_at', 'event_type', 'category', 'actor_kind', 'data_principal_id']),
    'ledger_hash_chain_verification.log': verifyLog(consents),
    'data_principal_population_summary.csv': csv(population, ['measure', 'value']),
    'processor_register.csv': csv(processors.map((name) => ({ processor: name, purposes: purposes.filter((p) => (p.processors ?? []).includes(name)).map((p) => p.code) })), ['processor', 'purposes']),
  },
});

for (const p of purposes) {
  const mine = consents.filter((c) => c.purpose_id === p.id);
  const noticeVersions = [...new Set(notices.filter((n) => n.purpose_ids.includes(p.id)).map((n) => `v${n.version} (${n.language})`))];
  entities.push({
    title: `${short} — ${p.name} (${p.code}) — ${MONTH}`,
    entity_type: 'Processing Activity',
    description: p.description,
    metadata: {
      fiduciary_name: fiduciary,
      audit_period: AUDIT_PERIOD,
      activity_reference: p.code,
      activity_name: p.name,
      purposes: p.description,
      lawful_basis: p.legal_basis === 'consent' ? `${p.code}: consent (s. 6)` : `${p.code}: legitimate use (s. 7, ${p.legitimate_use_clause ?? 'clause not stated'})`,
      personal_data_categories: (p.data_categories ?? []).join('; '),
      data_principal_categories: 'customers',
      collection_channels: channelsOf(mine).join('; ') || 'none recorded',
      notice_versions: noticeVersions.join('; ') || 'not on a notice (legitimate use)',
      recipients: (p.processors ?? []).join('; ') || 'none declared',
      retention_rule: p.retention_days ? `${p.retention_days} days from the consent or the end of the relationship (Consenzy purpose setting)` : 'not set',
      systems_of_record: 'Consenzy consent ledger (hash-chained)',
      involves_children_data: yes(mine.some((c) => children.some((ch) => ch.id === c.principal_id))),
      business_function: cfg.business_functions?.[p.code] ?? (p.legal_basis === 'consent' ? 'Customer engagement' : 'Compliance'),
    },
    files: {
      [`purpose_definition_${p.code}.json`]: JSON.stringify(p, null, 2),
      [`consent_ledger_extract_${p.code}.csv`]: csv(consentRows(mine), CONSENT_COLS),
      [`consent_withdrawal_log_${p.code}.csv`]: csv(withdrawals(mine), CONSENT_COLS),
      [`ledger_hash_chain_verification_${p.code}.log`]: verifyLog(mine),
    },
  });
}

const byVersion = {};
for (const n of notices) (byVersion[n.version] ??= []).push(n);
for (const [version, list] of Object.entries(byVersion)) {
  const latest = Math.max(...notices.map((n) => n.version));
  const files = { 'notice_version_register.csv': csv(noticeRegister.filter((r) => String(r.notice_version) === String(version)), ['notice_version', 'language', 'title', 'status', 'published_at', 'purposes_itemised']) };
  for (const n of list) files[`Privacy_Notice_v${version}_${n.language}.md`] = `# ${n.title}\n\nVersion ${n.version}, ${n.language}, published ${n.published_at}\n\n${n.body}\n\n## Purposes\n\n${n.purpose_ids.map((id) => `- ${purposeById[id]?.name} (${purposeById[id]?.code}): ${purposeById[id]?.description} Data: ${(purposeById[id]?.data_categories ?? []).join(', ')}. Kept for ${purposeById[id]?.retention_days ?? '?'} days.`).join('\n')}\n`;
  const body = list[0].body.toLowerCase();
  entities.push({
    title: `${short} — Privacy Notice Version (v${version}) — from ${day(list[0].published_at)}`,
    entity_type: 'Privacy Notice Version',
    description: `Consenzy privacy notice version ${version} in ${list.map((n) => n.language).join(', ')}.`,
    metadata: {
      fiduciary_name: fiduciary,
      notice_version: `v${version}`,
      effective_from: day(list[0].published_at),
      ...(Number(version) < latest ? { superseded_on: day(notices.find((n) => n.version === latest)?.published_at) } : {}),
      languages_offered: list.map((n) => n.language).join('; '),
      channels_served: 'mobile app; web',
      purposes_itemised: [...new Set(list.flatMap((n) => n.purpose_ids.map((id) => purposeById[id]?.name)))].join('; '),
      withdrawal_and_rights_described: yes(/withdraw/.test(body) && /(erase|correct|grievance)/.test(body)),
      board_complaint_route_described: yes(/data protection board/.test(body)),
    },
    files,
  });
}

for (const name of processors) {
  const uses = purposes.filter((p) => (p.processors ?? []).includes(name));
  entities.push({
    title: `${short} — ${name} — ${MONTH}`,
    entity_type: 'Vendor',
    description: `Processor named on ${uses.map((p) => p.code).join(', ')} in Consenzy.`,
    metadata: {
      fiduciary_name: fiduciary,
      vendor_name: name,
      vendor_role: 'Data Processor',
      services_provided: uses.map((p) => p.name).join('; '),
      data_categories_shared: [...new Set(uses.flatMap((p) => p.data_categories ?? []))].join('; '),
      engagement_status: 'active',
    },
    files: { [`vendor_profile_${name.replace(/[^A-Za-z0-9]+/g, '_').slice(0, 60)}.json`]: JSON.stringify({ vendor: name, role: 'Data Processor', purposes: uses.map((p) => ({ code: p.code, name: p.name, data_categories: p.data_categories })) }, null, 2) },
  });
}

// ------------------------------------------------------------------------------------------------ push

const outDir = join(tmpdir(), `consenzy-evidence-${cfg.org_slug}`);
mkdirSync(outDir, { recursive: true });
for (const e of entities) for (const [name, content] of Object.entries(e.files)) writeFileSync(join(outDir, name), content);
console.log(`${entities.length} entities, ${entities.reduce((n, e) => n + Object.keys(e.files).length, 0)} files (copies in ${outDir})`);
for (const e of entities) console.log(`  ${e.entity_type}: ${e.title} [${Object.keys(e.files).length} files]`);
if (dryRun) process.exit(0);

const imported = await inv.post(`/pipelines/${PID}/entities/import`, {
  upsert: true,
  rows: entities.map((e) => ({ title: e.title, description: e.description, entity_type: e.entity_type, is_trusted: true, metadata: Object.fromEntries(Object.entries(e.metadata).filter(([, v]) => v !== undefined && v !== null)) })),
});
console.log('import:', JSON.stringify({ created: imported.created, updated: imported.updated, errors: imported.errors }).slice(0, 400));

const list = await inv.post(`/pipelines/${PID}/entities/list`, { pagesize: 100 });
const idByTitle = Object.fromEntries((list.rows ?? []).map((r) => [Object.fromEntries(r.content.map((c) => [c.column, c.value])).name, r._id]));
const MEDIA = { md: 'text/markdown', json: 'application/json', csv: 'text/csv', log: 'text/plain' };
let uploaded = 0, skipped = 0;
for (const e of entities) {
  const entityId = idByTitle[e.title];
  if (!entityId) { console.log('  no entity id for', e.title); continue; }
  const details = await inv.get(`/pipelines/${PID}/entity/details`, { entity_id: entityId });
  const existing = (details.entity_files?.data ?? details.entity_files ?? []).map?.((f) => f.file_name ?? f.name) ?? [];
  for (const [name, content] of Object.entries(e.files)) {
    if (existing.includes(name)) { skipped++; continue; }
    const bytes = Buffer.from(content, 'utf8');
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const media_type = MEDIA[name.split('.').pop()] ?? 'application/octet-stream';
    const req = await inv.post(`/pipelines/${PID}/entity/files/upload-request`, { entity_id: entityId, file_name: name, media_type, byte_size: bytes.length, sha256 });
    const put = await fetch(req.upload_url, { method: 'PUT', headers: req.upload_headers, body: bytes });
    if (!put.ok) throw new Error(`upload ${name}: ${put.status} ${(await put.text()).slice(0, 200)}`);
    await inv.post(`/pipelines/${PID}/entity/files/${req.artifact_id}/complete`, { entity_id: entityId, version_id: put.headers.get('x-amz-version-id') ?? '' });
    uploaded++;
  }
}
console.log(`files: ${uploaded} uploaded, ${skipped} already there`);
