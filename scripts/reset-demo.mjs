// ============================================================
// scripts/reset-demo.mjs — clears everything a filming take
// creates, so the next take starts from the same clean state.
//
// What it does:
//   1. Deletes every Invoices record EXCEPT the permanent seed
//      (INV-2026-0041), so invoice numbering rewinds to 0042.
//   2. Deletes any extra Clients/Projects records beyond the
//      permanent seed (Aurora Events / PC0042), in case a take
//      exercised the "+ Add new client/project" path.
//   3. Clears locally generated PDFs in output/.
//
// Safe to run between every take. Never touches any other Base,
// only this demo's own Base (the table/base IDs come from THIS
// project's .env).
// ============================================================

import 'dotenv/config';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

const BASE_URL = `${process.env.LARK_DOMAIN || 'https://open.larksuite.com'}/open-apis`;
const PERMANENT_INVOICE_NUMBER = 'INV-2026-0041';
const PERMANENT_CLIENT_NAME = 'Aurora Events Sdn Bhd';
const PERMANENT_PROJECT_NAME = 'Corporate Brand Film 2026';
const OUTPUT_DIR = path.join(new URL('.', import.meta.url).pathname, '..', 'output');

function cfg() {
  return {
    appId: process.env.LARK_APP_ID,
    appSecret: process.env.LARK_APP_SECRET,
    baseToken: process.env.LARK_BASE_TOKEN,
    tClients: process.env.LARK_TABLE_CLIENTS,
    tProjects: process.env.LARK_TABLE_PROJECTS,
    tInvoices: process.env.LARK_TABLE_INVOICES,
  };
}

async function getToken(c) {
  const res = await axios.post(`${BASE_URL}/auth/v3/tenant_access_token/internal`, {
    app_id: c.appId,
    app_secret: c.appSecret,
  });
  if (res.data.code !== 0) throw new Error(`Lark auth failed: ${res.data.msg}`);
  return res.data.tenant_access_token;
}

async function listRecords(token, c, tableId) {
  const res = await axios.post(
    `${BASE_URL}/bitable/v1/apps/${c.baseToken}/tables/${tableId}/records/search`,
    { page_size: 200 },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.data.data?.items || [];
}

async function deleteRecords(token, c, tableId, recordIds) {
  if (recordIds.length === 0) return;
  await axios.post(
    `${BASE_URL}/bitable/v1/apps/${c.baseToken}/tables/${tableId}/records/batch_delete`,
    { records: recordIds },
    { headers: { Authorization: `Bearer ${token}` } }
  );
}

function textOf(field) {
  if (!field) return '';
  if (Array.isArray(field)) return field.map(f => f.text || f.name || '').join('');
  if (typeof field === 'string') return field;
  return '';
}

async function main() {
  const c = cfg();
  if (!c.appId || !c.appSecret || !c.baseToken) {
    console.error('Missing Lark env vars, check .env. Nothing was touched.');
    process.exit(1);
  }
  const token = await getToken(c);

  // 1. Invoices: keep only the permanent seed
  const invoices = await listRecords(token, c, c.tInvoices);
  const invoicesToDelete = invoices
    .filter(r => textOf(r.fields['Invoice Number']) !== PERMANENT_INVOICE_NUMBER)
    .map(r => r.record_id);
  await deleteRecords(token, c, c.tInvoices, invoicesToDelete);
  console.log(`Invoices: deleted ${invoicesToDelete.length}, kept ${PERMANENT_INVOICE_NUMBER}`);

  // 2. Projects: keep only the permanent seed
  const projects = await listRecords(token, c, c.tProjects);
  const projectsToDelete = projects
    .filter(r => textOf(r.fields['Project Name']) !== PERMANENT_PROJECT_NAME)
    .map(r => r.record_id);
  await deleteRecords(token, c, c.tProjects, projectsToDelete);
  console.log(`Projects: deleted ${projectsToDelete.length}, kept ${PERMANENT_PROJECT_NAME}`);

  // 3. Clients: keep only the permanent seed
  const clients = await listRecords(token, c, c.tClients);
  const clientsToDelete = clients
    .filter(r => textOf(r.fields['Company Name']) !== PERMANENT_CLIENT_NAME)
    .map(r => r.record_id);
  await deleteRecords(token, c, c.tClients, clientsToDelete);
  console.log(`Clients: deleted ${clientsToDelete.length}, kept ${PERMANENT_CLIENT_NAME}`);

  // 4. Local PDFs
  let pdfCount = 0;
  if (fs.existsSync(OUTPUT_DIR)) {
    for (const f of fs.readdirSync(OUTPUT_DIR)) {
      if (f.endsWith('.pdf')) {
        fs.unlinkSync(path.join(OUTPUT_DIR, f));
        pdfCount++;
      }
    }
  }
  console.log(`Local PDFs: deleted ${pdfCount}`);

  console.log('Reset complete. Next invoice generated will be INV-2026-0042 again.');
}

main().catch(err => {
  console.error('Reset failed:', err.message);
  process.exit(1);
});
