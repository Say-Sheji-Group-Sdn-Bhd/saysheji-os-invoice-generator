// ============================================================
// scripts/verify-setup.mjs — read-only setup doctor.
//
// Checks how far your setup has progressed and prints PASS / FAIL
// plus the Lark error code when something is wrong. It NEVER prints
// a secret or token value, and it never writes anything.
//
//   node scripts/verify-setup.mjs                 # run every check
//   node scripts/verify-setup.mjs --auth          # app credentials work
//   node scripts/verify-setup.mjs --base          # the Base is readable by your app
//   node scripts/verify-setup.mjs --schema        # the 3 tables + fields are correct
//   node scripts/verify-setup.mjs --last-invoice  # newest invoice has its PDF attached
//
// Exit code 0 = all requested checks passed, 1 = at least one failed.
// Reads credentials from .env (via dotenv). Plain Node + axios only.
// ============================================================

import 'dotenv/config';
import axios from 'axios';

const HOST = process.env.LARK_DOMAIN || 'https://open.larksuite.com';
const BASE_URL = `${HOST}/open-apis`;

const FLAGS = process.argv.slice(2);
const runAll = FLAGS.length === 0;
const want = f => runAll || FLAGS.includes(f);

const APP_ID = process.env.LARK_APP_ID;
const APP_SECRET = process.env.LARK_APP_SECRET;
const APP_TOKEN = process.env.LARK_BASE_TOKEN;
const T = {
  Clients: process.env.LARK_TABLE_CLIENTS,
  Projects: process.env.LARK_TABLE_PROJECTS,
  Invoices: process.env.LARK_TABLE_INVOICES,
};

// Expected fields the app actually reads/writes, with logical type.
// (1 text · 2 number/currency · 3 select · 5 datetime · 13 phone · 17 attachment · 21 link)
const EXPECTED = {
  Clients: {
    'Company Name': 1, 'PIC Name': 1, Email: 1, 'Contact Number': 13,
    'Address Line 0': 1, 'Address Line 1': 1, 'Address Line 2': 1, 'Postal Code': 1,
    City: 1, State: 1, Country: 1, 'Registration No': 1, 'TIN Number': 1, 'SST Registration No': 1,
  },
  Projects: { 'Project Name': 1, 'Project Code': 1, Description: 1, Client: 21 },
  Invoices: {
    'Invoice Number': 1, 'Invoice Date': 5, 'Total Amount': 2, 'Line Items': 1,
    Client: 21, Project: 21, 'Sales Invoice Attachment': 17, Status: 3,
  },
};

let failed = 0;
const pass = msg => console.log(`  PASS  ${msg}`);
const fail = msg => { failed++; console.log(`  FAIL  ${msg}`); };
const skip = msg => console.log(`  SKIP  ${msg}`);

async function post(url, data, token) {
  return axios.post(`${BASE_URL}${url}`, data, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    validateStatus: () => true,
  });
}
async function get(url, token) {
  return axios.get(`${BASE_URL}${url}`, {
    headers: { Authorization: `Bearer ${token}` },
    validateStatus: () => true,
  });
}

// ── auth ──────────────────────────────────────────────────
let token = null;
async function checkAuth() {
  console.log('\n[auth] app credentials');
  if (!APP_ID || !APP_SECRET) { fail('LARK_APP_ID / LARK_APP_SECRET missing from .env'); return; }
  const res = await axios.post(`${BASE_URL}/auth/v3/tenant_access_token/internal`,
    { app_id: APP_ID, app_secret: APP_SECRET }, { validateStatus: () => true });
  if (res.data?.code === 0) { token = res.data.tenant_access_token; pass('authenticated (token received, not shown)'); }
  else fail(`auth rejected — Lark code ${res.data?.code}: ${res.data?.msg} (check LARK_APP_ID / LARK_APP_SECRET / LARK_DOMAIN)`);
}

// Make sure we have a token for any check that needs one.
async function ensureToken() {
  if (token) return true;
  if (!APP_ID || !APP_SECRET) return false;
  const res = await axios.post(`${BASE_URL}/auth/v3/tenant_access_token/internal`,
    { app_id: APP_ID, app_secret: APP_SECRET }, { validateStatus: () => true });
  if (res.data?.code === 0) { token = res.data.tenant_access_token; return true; }
  return false;
}

// ── base readable ─────────────────────────────────────────
async function checkBase() {
  console.log('\n[base] your app can read the Base');
  if (!APP_TOKEN) { fail('LARK_BASE_TOKEN missing from .env'); return; }
  if (!(await ensureToken())) { fail('cannot check — auth is not working (fix [auth] first)'); return; }
  const res = await get(`/bitable/v1/apps/${APP_TOKEN}/tables?page_size=100`, token);
  if (res.data?.code === 0) pass(`Base readable — ${res.data.data.items.length} table(s) visible (the grant worked)`);
  else if (res.data?.code === 91403 || res.data?.code === 1254302)
    fail(`permission denied (Lark code ${res.data.code}). Did you add your app as a collaborator with edit rights, and release the app version?`);
  else fail(`Base read failed — Lark code ${res.data?.code}: ${res.data?.msg}`);
}

// ── schema ────────────────────────────────────────────────
async function checkSchema() {
  console.log('\n[schema] the 3 tables + required fields exist');
  if (!APP_TOKEN) { fail('LARK_BASE_TOKEN missing'); return; }
  for (const name of Object.keys(EXPECTED)) if (!T[name]) fail(`LARK_TABLE_${name.toUpperCase()} missing from .env`);
  if (!(await ensureToken())) { fail('cannot check — auth is not working'); return; }

  for (const [name, tableId] of Object.entries(T)) {
    if (!tableId) continue;
    const res = await get(`/bitable/v1/apps/${APP_TOKEN}/tables/${tableId}/fields?page_size=100`, token);
    if (res.data?.code !== 0) { fail(`${name}: cannot list fields — Lark code ${res.data?.code}: ${res.data?.msg}`); continue; }
    const have = new Map(res.data.data.items.map(f => [f.field_name, f.type]));
    const problems = [];
    for (const [fname, ftype] of Object.entries(EXPECTED[name])) {
      if (!have.has(fname)) problems.push(`missing "${fname}"`);
      else if (have.get(fname) !== ftype) problems.push(`"${fname}" wrong type (${have.get(fname)}, expected ${ftype})`);
    }
    if (problems.length === 0) pass(`${name}: all ${Object.keys(EXPECTED[name]).length} required fields present`);
    else fail(`${name}: ${problems.join('; ')}`);
  }
}

// ── last invoice ──────────────────────────────────────────
function textOf(field) {
  if (!field) return '';
  if (Array.isArray(field)) return field.map(f => f.text || f.name || '').join('');
  if (typeof field === 'string') return field;
  if (typeof field === 'object' && field.text) return field.text;
  return '';
}

async function checkLastInvoice() {
  console.log('\n[last-invoice] newest invoice has its PDF attached');
  if (!APP_TOKEN || !T.Invoices) { fail('LARK_BASE_TOKEN / LARK_TABLE_INVOICES missing'); return; }
  if (!(await ensureToken())) { fail('cannot check — auth is not working'); return; }
  const res = await post(`/bitable/v1/apps/${APP_TOKEN}/tables/${T.Invoices}/records/search`,
    { field_names: ['Invoice Number', 'Sales Invoice Attachment'] }, token);
  if (res.data?.code !== 0) { fail(`cannot read Invoices — Lark code ${res.data?.code}: ${res.data?.msg}`); return; }
  const items = res.data.data.items || [];
  if (items.length === 0) { fail('no invoice records yet — generate one in live mode first'); return; }

  // Newest = highest INV-YYYY-NNNN sequence.
  let newest = null, newestKey = -1;
  for (const r of items) {
    const num = textOf(r.fields['Invoice Number']);
    const m = /^INV-(\d{4})-(\d{4,})$/.exec(num || '');
    const key = m ? parseInt(m[1], 10) * 100000 + parseInt(m[2], 10) : -1;
    if (key > newestKey) { newestKey = key; newest = r; }
  }
  const num = textOf(newest.fields['Invoice Number']);
  const att = newest.fields['Sales Invoice Attachment'];
  const hasAttachment = Array.isArray(att) && att.length > 0;
  if (hasAttachment) pass(`newest invoice ${num} has an attachment (the two-write flow landed)`);
  else fail(`newest invoice ${num} has NO attachment — the attachment write did not complete`);
}

// ── run requested checks ──────────────────────────────────
async function main() {
  console.log(`Verifying setup against ${HOST} (secrets never printed)`);
  if (want('--auth')) await checkAuth();
  if (want('--base')) await checkBase();
  if (want('--schema')) await checkSchema();
  if (want('--last-invoice')) await checkLastInvoice();

  const known = ['--auth', '--base', '--schema', '--last-invoice'];
  const unknown = FLAGS.filter(f => !known.includes(f));
  if (unknown.length) { console.log(); unknown.forEach(f => skip(`unknown flag ${f}`)); }

  console.log(`\n${failed === 0 ? '✓ all checks passed' : `✗ ${failed} check(s) failed`}\n`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(err => { console.error(`\nunexpected error: ${err.message}\n`); process.exit(1); });
