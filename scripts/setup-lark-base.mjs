// ============================================================
// scripts/setup-lark-base.mjs — one-time schema provisioner.
//
// Run this ONCE, after you have:
//   1. created an empty Base in Lark/Feishu (My Space, plain /base/ URL),
//   2. added YOUR app as a collaborator with edit permission,
//   3. put LARK_APP_ID / LARK_APP_SECRET / LARK_BASE_TOKEN in .env.
//
// It builds the exact 3-table schema this app expects (Clients,
// Projects, Invoices, with the bidirectional links and the Status
// select), removes the empty default table Lark ships a new Base with,
// and seeds three fixture rows so invoice numbering starts at
// INV-2026-0042 and `npm run reset` has a permanent seed to keep.
//
//   node scripts/setup-lark-base.mjs               # provision + print table IDs
//   node scripts/setup-lark-base.mjs --write-env   # also upsert LARK_TABLE_* into .env
//
// Plain Node + axios only, no extra CLIs or tooling. Safe to
// re-run: existing tables/fields/rows are detected and reused, not
// duplicated. Reads credentials from .env (never printed). Respects
// LARK_DOMAIN (Lark International vs mainland Feishu).
// ============================================================

import 'dotenv/config';
import axios from 'axios';

// Reuse the app's own fixture data so the seeded rows match demo mode.
import { SEED_CLIENT, SEED_PROJECT, SEED_LAST_INVOICE_NUMBER } from '../src/fixtures.js';

const HOST = process.env.LARK_DOMAIN || 'https://open.larksuite.com';
const BASE_URL = `${HOST}/open-apis`;
const WRITE_ENV = process.argv.includes('--write-env');

const APP_ID = process.env.LARK_APP_ID;
const APP_SECRET = process.env.LARK_APP_SECRET;
const APP_TOKEN = process.env.LARK_BASE_TOKEN;

// ── tiny helpers ──────────────────────────────────────────
function die(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}

async function api(method, url, data, token) {
  const res = await axios({
    method,
    url: `${BASE_URL}${url}`,
    data,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    validateStatus: () => true,
  });
  if (res.data?.code !== 0) {
    const code = res.data?.code;
    const hint =
      code === 91403 || code === 1254302 || code === 1254045
        ? ' (permission — is your app a collaborator on this Base with edit rights, and released?)'
        : '';
    throw new Error(`${method} ${url} → Lark code ${code}: ${res.data?.msg}${hint}`);
  }
  return res.data.data;
}

// ── field specs (raw OpenAPI shapes, verified against a live Base) ─
// Links are created separately (their target table must exist first).
const CLIENT_FIELDS = [
  { field_name: 'Company Name', type: 1, ui_type: 'Text' }, // primary
  { field_name: 'PIC Name', type: 1, ui_type: 'Text' },
  // The "Email" display styling isn't writable through the field API
  // (Lark rejects it on create + update), so Email is a plain text field.
  // The app reads/writes it as text regardless — no behaviour changes.
  { field_name: 'Email', type: 1, ui_type: 'Text' },
  { field_name: 'Contact Number', type: 13, ui_type: 'Phone' }, // phone styling IS settable
  { field_name: 'Address Line 0', type: 1, ui_type: 'Text' },
  { field_name: 'Address Line 1', type: 1, ui_type: 'Text' },
  { field_name: 'Address Line 2', type: 1, ui_type: 'Text' },
  { field_name: 'Postal Code', type: 1, ui_type: 'Text' },
  { field_name: 'City', type: 1, ui_type: 'Text' },
  { field_name: 'State', type: 1, ui_type: 'Text' },
  { field_name: 'Country', type: 1, ui_type: 'Text' },
  { field_name: 'Registration No', type: 1, ui_type: 'Text' },
  { field_name: 'TIN Number', type: 1, ui_type: 'Text' },
  { field_name: 'SST Registration No', type: 1, ui_type: 'Text' },
];

const PROJECT_FIELDS = [
  { field_name: 'Project Name', type: 1, ui_type: 'Text' }, // primary
  { field_name: 'Project Code', type: 1, ui_type: 'Text' },
  { field_name: 'Description', type: 1, ui_type: 'Text' },
];

const INVOICE_FIELDS = [
  { field_name: 'Invoice Number', type: 1, ui_type: 'Text' }, // primary
  { field_name: 'Invoice Date', type: 5, ui_type: 'DateTime',
    property: { date_formatter: 'yyyy/MM/dd', auto_fill: false } },
  { field_name: 'Payment Due', type: 5, ui_type: 'DateTime',
    property: { date_formatter: 'yyyy/MM/dd', auto_fill: false } },
  { field_name: 'Total Amount', type: 2, ui_type: 'Currency',
    property: { currency_code: 'MYR', formatter: '0.00' } },
  { field_name: 'Line Items', type: 1, ui_type: 'Text' },
  { field_name: 'Sales Invoice Attachment', type: 17, ui_type: 'Attachment' },
  { field_name: 'Status', type: 3, ui_type: 'SingleSelect',
    property: { options: [{ name: 'Generated' }, { name: 'Sent' }] } },
];

// ── auth ──────────────────────────────────────────────────
async function getToken() {
  const res = await axios.post(
    `${BASE_URL}/auth/v3/tenant_access_token/internal`,
    { app_id: APP_ID, app_secret: APP_SECRET },
    { validateStatus: () => true }
  );
  if (res.data?.code !== 0) {
    die(`Auth failed (Lark code ${res.data?.code}: ${res.data?.msg}). Check LARK_APP_ID / LARK_APP_SECRET / LARK_DOMAIN in .env.`);
  }
  return res.data.tenant_access_token;
}

// ── table + field reconciliation (idempotent) ─────────────
async function listTables(token) {
  const items = [];
  let pageToken;
  do {
    const q = new URLSearchParams({ page_size: '100' });
    if (pageToken) q.set('page_token', pageToken);
    const data = await api('get', `/bitable/v1/apps/${APP_TOKEN}/tables?${q}`, undefined, token);
    items.push(...(data.items || []));
    pageToken = data.has_more ? data.page_token : null;
  } while (pageToken);
  return items;
}

async function listFields(token, tableId) {
  const data = await api('get', `/bitable/v1/apps/${APP_TOKEN}/tables/${tableId}/fields?page_size=100`, undefined, token);
  return data.items || [];
}

async function tableRecordCount(token, tableId) {
  const data = await api('get', `/bitable/v1/apps/${APP_TOKEN}/tables/${tableId}/records?page_size=1`, undefined, token);
  return data.total ?? (data.items?.length || 0);
}

// Ensure a table exists (by name). Returns its table_id. When creating,
// seeds it with the given primary field so the primary is named right.
async function ensureTable(token, existing, name, primaryField) {
  const found = existing.find(t => t.name === name);
  if (found) {
    console.log(`  • table "${name}" already exists → ${found.table_id}`);
    return found.table_id;
  }
  const data = await api('post', `/bitable/v1/apps/${APP_TOKEN}/tables`, {
    table: { name, default_view_name: 'Grid', fields: [primaryField] },
  }, token);
  console.log(`  ✓ created table "${name}" → ${data.table_id}`);
  return data.table_id;
}

// Ensure a field exists (by name) on a table. Skips if present.
async function ensureField(token, tableId, spec, existingNames) {
  if (existingNames.has(spec.field_name)) return;
  await api('post', `/bitable/v1/apps/${APP_TOKEN}/tables/${tableId}/fields`, spec, token);
  existingNames.add(spec.field_name);
  console.log(`      + field "${spec.field_name}" (${spec.ui_type})`);
}

async function ensureFields(token, tableId, specs) {
  const existing = new Set((await listFields(token, tableId)).map(f => f.field_name));
  for (const spec of specs) await ensureField(token, tableId, spec, existing);
}

// A bidirectional (DuplexLink) field. Lark creates the reverse field in
// the target table; back_field_name gives it a clean name instead of the
// auto-generated "Table-Field" default. (The app only reads the forward
// field, but a clean reverse name keeps the user's Base tidy.)
async function ensureLink(token, tableId, fieldName, targetTableId, backFieldName) {
  const existing = new Set((await listFields(token, tableId)).map(f => f.field_name));
  if (existing.has(fieldName)) return;
  await api('post', `/bitable/v1/apps/${APP_TOKEN}/tables/${tableId}/fields`, {
    field_name: fieldName,
    type: 21,
    ui_type: 'DuplexLink',
    property: { table_id: targetTableId, multiple: true, back_field_name: backFieldName },
  }, token);
  console.log(`      ↔ link "${fieldName}" → ${targetTableId} (reverse: "${backFieldName}")`);
}

// ── seeding (idempotent by primary value) ─────────────────
async function findRecordByField(token, tableId, fieldName, value) {
  const data = await api('post', `/bitable/v1/apps/${APP_TOKEN}/tables/${tableId}/records/search`, {
    filter: { conjunction: 'and', conditions: [{ field_name: fieldName, operator: 'is', value: [value] }] },
  }, token);
  return (data.items || [])[0]?.record_id || null;
}

async function createRecord(token, tableId, fields) {
  const data = await api('post', `/bitable/v1/apps/${APP_TOKEN}/tables/${tableId}/records`, { fields }, token);
  return data.record.record_id;
}

function clientFields(c) {
  const f = { 'Company Name': c.name };
  const map = {
    pic: 'PIC Name', email: 'Email', phone: 'Contact Number', address: 'Address Line 0',
    addressLine1: 'Address Line 1', addressLine2: 'Address Line 2', postalCode: 'Postal Code',
    city: 'City', state: 'State', country: 'Country', regNo: 'Registration No',
    tin: 'TIN Number', sst: 'SST Registration No',
  };
  for (const [k, name] of Object.entries(map)) if (c[k]) f[name] = c[k];
  return f;
}

async function seed(token, ids) {
  console.log('\n▸ Seeding fixture rows...');

  // 1. Client
  let clientId = await findRecordByField(token, ids.clients, 'Company Name', SEED_CLIENT.name);
  if (clientId) console.log(`  • client "${SEED_CLIENT.name}" already present`);
  else { clientId = await createRecord(token, ids.clients, clientFields(SEED_CLIENT)); console.log(`  ✓ seeded client "${SEED_CLIENT.name}"`); }

  // 2. Project (linked to the client)
  let projectId = await findRecordByField(token, ids.projects, 'Project Name', SEED_PROJECT.name);
  if (projectId) console.log(`  • project "${SEED_PROJECT.name}" already present`);
  else {
    projectId = await createRecord(token, ids.projects, {
      'Project Name': SEED_PROJECT.name,
      'Project Code': SEED_PROJECT.code,
      Description: SEED_PROJECT.description,
      Client: [clientId],
    });
    console.log(`  ✓ seeded project "${SEED_PROJECT.name}"`);
  }

  // 3. Historical invoice with NO attachment (so numbering lands on the
  //    next sequence and reset-demo has a permanent seed to keep).
  const seedInvoice = await findRecordByField(token, ids.invoices, 'Invoice Number', SEED_LAST_INVOICE_NUMBER);
  if (seedInvoice) console.log(`  • invoice "${SEED_LAST_INVOICE_NUMBER}" already present`);
  else {
    await createRecord(token, ids.invoices, {
      'Invoice Number': SEED_LAST_INVOICE_NUMBER,
      'Invoice Date': new Date(`${new Date().getFullYear()}-01-15T00:00:00`).getTime(),
      'Total Amount': 8500,
      'Line Items': JSON.stringify([
        { name: 'Retainer', description: 'Prior period retainer', amount: 8500 },
      ]),
      Client: [clientId],
      Project: [projectId],
      Status: 'Generated',
    });
    console.log(`  ✓ seeded invoice "${SEED_LAST_INVOICE_NUMBER}" (no attachment)`);
  }
}

// ── .env upsert (only the three LARK_TABLE_* keys) ────────
async function writeEnv(ids) {
  const fs = await import('fs');
  const pairs = {
    LARK_TABLE_CLIENTS: ids.clients,
    LARK_TABLE_PROJECTS: ids.projects,
    LARK_TABLE_INVOICES: ids.invoices,
  };
  let text = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '';
  for (const [key, val] of Object.entries(pairs)) {
    const line = `${key}=${val}`;
    const re = new RegExp(`^${key}=.*$`, 'm');
    if (re.test(text)) text = text.replace(re, line);
    else text += (text.endsWith('\n') || text === '' ? '' : '\n') + line + '\n';
  }
  fs.writeFileSync('.env', text);
  console.log('\n✓ Wrote LARK_TABLE_CLIENTS / LARK_TABLE_PROJECTS / LARK_TABLE_INVOICES to .env (nothing else touched).');
}

// ── main ──────────────────────────────────────────────────
async function main() {
  if (!APP_ID || !APP_SECRET) die('Missing LARK_APP_ID / LARK_APP_SECRET in .env.');
  if (!APP_TOKEN) die('Missing LARK_BASE_TOKEN in .env. Create an empty Base first, add your app as a collaborator, and paste its /base/ token.');

  console.log(`\nProvisioning Base ${APP_TOKEN} on ${HOST} ...\n`);
  const token = await getToken();

  const before = await listTables(token);

  console.log('▸ Tables + fields:');
  const ids = {
    clients: await ensureTable(token, before, 'Clients', CLIENT_FIELDS[0]),
    projects: await ensureTable(token, before, 'Projects', PROJECT_FIELDS[0]),
    invoices: await ensureTable(token, before, 'Invoices', INVOICE_FIELDS[0]),
  };

  await ensureFields(token, ids.clients, CLIENT_FIELDS.slice(1));
  await ensureFields(token, ids.projects, PROJECT_FIELDS.slice(1));
  await ensureFields(token, ids.invoices, INVOICE_FIELDS.slice(1));

  // Links last (targets now exist). back_field_name sets the reverse-field
  // name Lark creates in the target table (per the §2 schema).
  await ensureLink(token, ids.projects, 'Client', ids.clients, 'Projects');
  await ensureLink(token, ids.invoices, 'Client', ids.clients, 'Invoices');
  await ensureLink(token, ids.invoices, 'Project', ids.projects, 'Invoices');

  // Remove the empty default table a fresh Base ships with. Only delete
  // tables that were present BEFORE we ran AND are not ours AND hold zero
  // records — never touch a table with data in it.
  const ours = new Set(['Clients', 'Projects', 'Invoices']);
  for (const t of before) {
    if (ours.has(t.name)) continue;
    const count = await tableRecordCount(token, t.table_id);
    if (count === 0) {
      await api('delete', `/bitable/v1/apps/${APP_TOKEN}/tables/${t.table_id}`, undefined, token);
      console.log(`  ✗ removed empty default table "${t.name}"`);
    } else {
      console.log(`  ! left table "${t.name}" alone (${count} records — not ours, has data)`);
    }
  }

  await seed(token, ids);

  console.log('\n──────────────────────────────────────────');
  console.log('Table IDs:');
  console.log(`  LARK_TABLE_CLIENTS  = ${ids.clients}`);
  console.log(`  LARK_TABLE_PROJECTS = ${ids.projects}`);
  console.log(`  LARK_TABLE_INVOICES = ${ids.invoices}`);
  console.log('──────────────────────────────────────────');

  if (WRITE_ENV) await writeEnv(ids);
  else console.log('\nRe-run with --write-env to save these three IDs into .env automatically.');

  console.log('\n✓ Provisioning complete.\n');
}

main().catch(err => die(err.message));
