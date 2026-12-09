// ============================================================
// src/demoStore.js — In-memory stand-in for the Lark Base.
//
// Used only when LARK_* env vars are not fully configured. Lets
// the whole app (UI, client/project create, invoice numbering,
// NDJSON progress) be exercised end-to-end with zero credentials.
// Mirrors the function shapes lark.js uses against the real API,
// so invoice.js never needs to know which mode it's in.
// State resets whenever the process restarts (this is a demo, not
// a database).
// ============================================================

import { SEED_CLIENT, SEED_PROJECT, SEED_LAST_INVOICE_NUMBER } from './fixtures.js';

const state = {
  clients: [{ ...SEED_CLIENT }],
  projects: [{ ...SEED_PROJECT }],
  invoiceNumbers: [SEED_LAST_INVOICE_NUMBER],
  invoiceRecords: [],
  nextId: 1,
};

function genId(prefix) {
  return `demo-${prefix}-${String(state.nextId++).padStart(4, '0')}`;
}

export function getClients() {
  return state.clients.map(c => ({ ...c }));
}

export function getProjects(clientRecordId) {
  return state.projects
    .filter(p => !clientRecordId || p.clientRecordId === clientRecordId)
    .map(p => ({ ...p }));
}

export function createClient(data) {
  const recordId = genId('client');
  const rec = { recordId, ...data };
  state.clients.push(rec);
  return rec;
}

export function createProject(data, clientRecordId) {
  const recordId = genId('project');
  const rec = {
    recordId,
    clientRecordId,
    name: data.name,
    code: data.code || '',
    description: data.description || '',
  };
  state.projects.push(rec);
  return rec;
}

export function getAllInvoiceNumbers() {
  return [...state.invoiceNumbers];
}

export function createInvoiceRecord(fields) {
  const recordId = genId('invoice');
  state.invoiceRecords.push({ recordId, ...fields, attachmentFileToken: null });
  state.invoiceNumbers.push(fields.invoiceNumber);
  return recordId;
}

export function attachInvoiceFile(recordId, fileToken) {
  const rec = state.invoiceRecords.find(r => r.recordId === recordId);
  if (rec) rec.attachmentFileToken = fileToken;
  return rec || null;
}
