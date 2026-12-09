// ============================================================
// src/lark.js — Lark Base + Drive API interactions.
//
// Lark Base + Drive API shapes: tenant_access_token auth,
// bitable record search/create/update, drive/v1/medias/upload_all
// multipart upload with parent_type: 'bitable_file'.
//
// Differences from the reference:
//  - App token + table IDs come from env (LARK_BASE_TOKEN,
//    LARK_TABLE_CLIENTS/PROJECTS/INVOICES), never hardcoded.
//  - Invoice numbering uses INV-YYYY-NNNN, not the reference's
//    IF##### regex increment (see getNextInvoiceNumber below).
//  - The invoice record is written in two separate calls:
//    createInvoiceRecord() (no attachment) then
//    updateInvoiceAttachment() (adds the file token). This is
//    deliberate — see project README for why.
//  - Every exported function is gated by isLarkConfigured(). When
//    the LARK_* env vars aren't all present (no real Base
//    provisioned yet), calls fall through to demoStore.js so the
//    rest of the app (UI, PDF generation, NDJSON streaming) can be
//    fully exercised without credentials. Once real credentials
//    land, these same functions start hitting the real API with
//    no code changes required upstream.
// ============================================================

import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

import * as demo from './demoStore.js';

// Lark International (default) = https://open.larksuite.com
// Mainland Feishu = https://open.feishu.cn — set LARK_DOMAIN in .env.
// Read lazily so it picks up .env regardless of import order.
function larkBase() {
  const host = process.env.LARK_DOMAIN || 'https://open.larksuite.com';
  return `${host}/open-apis`;
}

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

export function isLarkConfigured() {
  const c = cfg();
  return Boolean(
    c.appId && c.appSecret && c.baseToken && c.tClients && c.tProjects && c.tInvoices
  );
}

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

function getText(field) {
  if (!field) return '';
  if (Array.isArray(field)) return field.map(f => f.text || f.name || '').join('');
  if (typeof field === 'string') return field;
  if (typeof field === 'object' && field.text) return field.text;
  return '';
}

// Paginated bitable record search: follows page_token so results are
// complete past the API's default page size (a single search caps at
// ~20 records, which would truncate the client dropdown and, worse,
// let getNextInvoiceNumber miss the real max and reuse a number).
async function searchAllRecords(token, tableId, body) {
  const c = cfg();
  const items = [];
  let pageToken;
  do {
    const url = new URL(
      `${larkBase()}/bitable/v1/apps/${c.baseToken}/tables/${tableId}/records/search`
    );
    url.searchParams.set('page_size', '500');
    if (pageToken) url.searchParams.set('page_token', pageToken);
    const res = await axios.post(url.toString(), body, { headers: authHeaders(token) });
    if (res.data.code !== 0) throw new Error(`Record search failed: ${res.data.msg}`);
    items.push(...(res.data.data?.items || []));
    pageToken = res.data.data?.has_more ? res.data.data.page_token : null;
  } while (pageToken);
  return items;
}

// ── Auth ──────────────────────────────────────────────────
export async function getLarkToken() {
  if (!isLarkConfigured()) return null;
  const c = cfg();
  const res = await axios.post(`${larkBase()}/auth/v3/tenant_access_token/internal`, {
    app_id: c.appId,
    app_secret: c.appSecret,
  });
  if (res.data.code !== 0) {
    throw new Error(`Lark auth failed: ${res.data.msg}`);
  }
  return res.data.tenant_access_token;
}

// ── Clients ───────────────────────────────────────────────
export async function getClients(token) {
  if (!isLarkConfigured()) return demo.getClients();
  const c = cfg();

  const items = await searchAllRecords(token, c.tClients, {
    filter: {
      conjunction: 'and',
      conditions: [{ field_name: 'Company Name', operator: 'isNotEmpty', value: [] }],
    },
  });

  return items
    .filter(r => r.fields['Company Name'])
    .map(r => ({
      recordId: r.record_id,
      name: getText(r.fields['Company Name']),
      pic: getText(r.fields['PIC Name']),
      email: getText(r.fields['Email']),
      phone: getText(r.fields['Contact Number']),
      address: getText(r.fields['Address Line 0']),
      addressLine1: getText(r.fields['Address Line 1']),
      addressLine2: getText(r.fields['Address Line 2']),
      postalCode: getText(r.fields['Postal Code']),
      city: getText(r.fields['City']),
      state: getText(r.fields['State']),
      country: getText(r.fields['Country']),
      regNo: getText(r.fields['Registration No']),
      tin: getText(r.fields['TIN Number']),
      sst: getText(r.fields['SST Registration No']),
    }));
}

export async function createClient(token, data) {
  if (!isLarkConfigured()) return demo.createClient(data);
  const c = cfg();

  const fields = { 'Company Name': data.name };
  if (data.pic) fields['PIC Name'] = data.pic;
  if (data.email) fields['Email'] = data.email;
  if (data.phone) fields['Contact Number'] = data.phone;
  if (data.address) fields['Address Line 0'] = data.address;
  if (data.addressLine1) fields['Address Line 1'] = data.addressLine1;
  if (data.addressLine2) fields['Address Line 2'] = data.addressLine2;
  if (data.postalCode) fields['Postal Code'] = data.postalCode;
  if (data.city) fields['City'] = data.city;
  if (data.state) fields['State'] = data.state;
  if (data.country) fields['Country'] = data.country;
  if (data.regNo) fields['Registration No'] = data.regNo;
  if (data.tin) fields['TIN Number'] = data.tin;
  if (data.sst) fields['SST Registration No'] = data.sst;

  const res = await axios.post(
    `${larkBase()}/bitable/v1/apps/${c.baseToken}/tables/${c.tClients}/records`,
    { fields },
    { headers: authHeaders(token) }
  );
  if (res.data.code !== 0) throw new Error(`Create client failed: ${res.data.msg}`);

  return { ...data, recordId: res.data.data.record.record_id };
}

// ── Projects ──────────────────────────────────────────────
export async function getProjects(token, clientRecordId) {
  if (!isLarkConfigured()) return demo.getProjects(clientRecordId);
  const c = cfg();

  const items = await searchAllRecords(token, c.tProjects, {
    filter: {
      conjunction: 'and',
      conditions: [{ field_name: 'Project Name', operator: 'isNotEmpty', value: [] }],
    },
  });

  return items
    .filter(r => {
      if (!clientRecordId) return true;
      const linked = r.fields['Client']?.link_record_ids || [];
      return linked.includes(clientRecordId);
    })
    .map(r => ({
      recordId: r.record_id,
      name: getText(r.fields['Project Name']),
      code: getText(r.fields['Project Code']),
      description: getText(r.fields['Description']),
    }));
}

export async function createProject(token, data, clientRecordId) {
  if (!isLarkConfigured()) return demo.createProject(data, clientRecordId);
  const c = cfg();

  const fields = {
    'Project Name': data.name,
    'Project Code': data.code,
    Description: data.description,
    Client: [clientRecordId],
  };

  const res = await axios.post(
    `${larkBase()}/bitable/v1/apps/${c.baseToken}/tables/${c.tProjects}/records`,
    { fields },
    { headers: authHeaders(token) }
  );
  if (res.data.code !== 0) throw new Error(`Create project failed: ${res.data.msg}`);

  return { ...data, recordId: res.data.data.record.record_id };
}

// ── Invoice numbering ─────────────────────────────────────
// Format: INV-YYYY-NNNN (e.g. INV-2026-0042). This is NOT the
// reference app's IF##### format, so it needs its own logic:
// parse year + zero-padded sequence, find the max sequence for
// the CURRENT year among existing records, increment by 1,
// zero-pad to 4 digits.
export async function getNextInvoiceNumber(token) {
  const currentYear = new Date().getFullYear();

  let numbers;
  if (!isLarkConfigured()) {
    numbers = demo.getAllInvoiceNumbers();
  } else {
    const c = cfg();
    const items = await searchAllRecords(token, c.tInvoices, {
      field_names: ['Invoice Number'],
      filter: {
        conjunction: 'and',
        conditions: [{ field_name: 'Invoice Number', operator: 'isNotEmpty', value: [] }],
      },
    });
    numbers = items.map(r => getText(r.fields['Invoice Number']));
  }

  let maxSeq = 0;
  for (const n of numbers) {
    const m = /^INV-(\d{4})-(\d{4,})$/.exec(n || '');
    if (!m) continue;
    const year = parseInt(m[1], 10);
    const seq = parseInt(m[2], 10);
    if (year === currentYear && seq > maxSeq) maxSeq = seq;
  }

  return `INV-${currentYear}-${String(maxSeq + 1).padStart(4, '0')}`;
}

// ── Invoices: create-then-update (two writes, deliberately) ─
// Step (b): basic fields + client/project links. NO attachment.
export async function createInvoiceRecord(token, invoiceData) {
  if (!isLarkConfigured()) {
    return demo.createInvoiceRecord({
      invoiceNumber: invoiceData.invoiceNumber,
      invoiceDate: invoiceData.invoiceDate,
      amount: invoiceData.total,
      clientRecordId: invoiceData.client.recordId,
      projectRecordId: invoiceData.project.recordId,
    });
  }
  const c = cfg();
  const dateMs = new Date(`${invoiceData.invoiceDate}T00:00:00`).getTime();

  const fields = {
    'Invoice Number': invoiceData.invoiceNumber,
    'Invoice Date': dateMs,
    'Total Amount': invoiceData.total,
    'Line Items': JSON.stringify(invoiceData.lineItems || []),
    Status: 'Generated',
  };
  if (invoiceData.client?.recordId) fields['Client'] = [invoiceData.client.recordId];
  if (invoiceData.project?.recordId) fields['Project'] = [invoiceData.project.recordId];

  const res = await axios.post(
    `${larkBase()}/bitable/v1/apps/${c.baseToken}/tables/${c.tInvoices}/records`,
    { fields },
    { headers: authHeaders(token) }
  );
  if (res.data.code !== 0) throw new Error(`Create invoice record failed: ${res.data.msg}`);

  return res.data.data.record.record_id;
}

// Step (c) part 1: upload the PDF to Lark Drive.
export async function uploadFileToDrive(token, filePath, fileName) {
  if (!isLarkConfigured()) {
    return `demo-file-token-${Date.now()}`;
  }
  const c = cfg();
  const fileBuffer = fs.readFileSync(filePath);
  const fileSize = fs.statSync(filePath).size;

  const form = new FormData();
  form.append('file_name', fileName);
  form.append('parent_type', 'bitable_file');
  form.append('parent_node', c.baseToken);
  form.append('size', String(fileSize));
  form.append('file', fileBuffer, {
    filename: fileName,
    contentType: 'application/pdf',
  });

  const res = await axios.post(`${larkBase()}/drive/v1/medias/upload_all`, form, {
    headers: {
      Authorization: `Bearer ${token}`,
      ...form.getHeaders(),
    },
    maxBodyLength: Infinity,
  });

  if (res.data.code !== 0) throw new Error(`File upload failed: ${res.data.msg}`);
  return res.data.data.file_token;
}

// Step (c) part 2: UPDATE the existing record with the attachment
// file token. This is a real field-level update (empty -> non-empty)
// which is what a Lark Base Automation watching the Attachment field
// needs to fire correctly — a single create-with-attachment call
// would not produce that transition.
export async function updateInvoiceAttachment(token, recordId, fileToken) {
  if (!isLarkConfigured()) {
    return demo.attachInvoiceFile(recordId, fileToken);
  }
  const c = cfg();

  const res = await axios.put(
    `${larkBase()}/bitable/v1/apps/${c.baseToken}/tables/${c.tInvoices}/records/${recordId}`,
    { fields: { 'Sales Invoice Attachment': [{ file_token: fileToken }] } },
    { headers: authHeaders(token) }
  );
  if (res.data.code !== 0) throw new Error(`Update invoice attachment failed: ${res.data.msg}`);
  return true;
}
