// ============================================================
// src/ui.js — Renders the live form-screen HTML page.
//
// Visual layer ported from design/direction-c-volt.html (locked):
// same CSS variables, same dark-app class names (.app-frame,
// .zone, .field-control, .btn-primary, .status-zone, .log-row,
// etc). The mockup was a static screen recording comp; this turns
// it into a real form with working selects/inputs, a repeatable
// line-items block (the mockup only froze two rows for the
// screenshot), and a live NDJSON-driven automation log (zone 05)
// instead of the mockup's pre-baked checkmarks.
// ============================================================

function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function todayYMD() {
  return new Date().toISOString().split('T')[0];
}

export function renderUI({ clients, nextInvoiceNumber, larkConfigured, studio, states, countries }) {
  const defaultClient = clients[0] || null;

  const clientOptions = clients
    .map(
      c =>
        `<option value="${esc(c.recordId)}" data-email="${esc(c.email)}" data-name="${esc(
          c.name
        )}">${esc(c.name)}</option>`
    )
    .join('\n');

  const stateOptions = states
    .map(s => `<option value="${esc(s.value)}">${esc(s.label)}</option>`)
    .join('\n');
  const countryOptions = countries
    .map(c => `<option value="${esc(c.value)}"${c.value === 'MYS - Malaysia' ? ' selected' : ''}>${esc(c.label)}</option>`)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(studio.name)} — Invoice Studio</title>
<style>
  :root {
    --void: #0a0b0d;
    --surface-1: #15171c;
    --surface-2: #1d2026;
    --surface-border: #2b2f37;
    --ink-0: #f4f5f7;
    --ink-1: #a6acb8;
    --ink-2: #676e7a;
    --volt: #d7ff3f;
    --volt-glow: rgba(215,255,63,0.16);
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0;
    background: #eef0f2;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  }
  body { padding: 40px 20px 80px; display: flex; justify-content: center; }
  .font-display {
    font-family: "Avenir Next", "Century Gothic", -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  }
  .tnum { font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1; }

  .app-frame {
    width: 100%; max-width: 880px;
    background: var(--void);
    border: 1px solid var(--surface-border);
    border-radius: 18px;
    box-shadow: 0 24px 60px -24px rgba(0,0,0,0.45);
    overflow: hidden;
  }

  .chrome-bar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 20px; background: #0d0f13; border-bottom: 1px solid var(--surface-border);
  }
  .chrome-dots { display: flex; gap: 6px; }
  .chrome-dots span { width: 8px; height: 8px; border-radius: 50%; background: #33373f; }
  .chrome-url { font-size: 12px; color: var(--ink-2); letter-spacing: 0.01em; }
  .chrome-status {
    display: flex; align-items: center; gap: 6px;
    font-size: 11px; font-weight: 700; letter-spacing: 0.08em;
    text-transform: uppercase; color: var(--volt);
  }
  .chrome-status::before {
    content: ""; width: 6px; height: 6px; border-radius: 50%;
    background: var(--volt); box-shadow: 0 0 8px 1px var(--volt-glow);
  }

  .app-body { padding: 32px 36px 40px; }

  .app-header {
    display: flex; align-items: center; justify-content: space-between;
    padding-bottom: 24px; margin-bottom: 28px; border-bottom: 1px solid var(--surface-border);
  }
  .wordmark { display: flex; align-items: center; gap: 14px; }
  .monogram {
    width: 44px; height: 44px; border: 1.5px solid var(--volt); border-radius: 10px;
    display: flex; align-items: center; justify-content: center;
    font-family: "Avenir Next", "Century Gothic", sans-serif; font-weight: 800; font-size: 18px;
    color: var(--volt); flex-shrink: 0; position: relative;
  }
  .monogram::after {
    content: ""; position: absolute; bottom: 6px; right: 6px;
    width: 5px; height: 5px; background: var(--volt); border-radius: 1px;
  }
  .wordmark-text .name {
    font-family: "Avenir Next", "Century Gothic", sans-serif; font-weight: 800; font-size: 19px;
    letter-spacing: -0.01em; color: var(--ink-0); line-height: 1.1;
  }
  .wordmark-text .tag {
    font-size: 10.5px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase;
    color: var(--ink-2); margin-top: 3px;
  }
  .env-pill {
    font-size: 10.5px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
    color: var(--ink-1); border: 1px solid var(--surface-border); background: var(--surface-1);
    padding: 6px 12px; border-radius: 999px;
  }

  .zone {
    background: var(--surface-1); border: 1px solid var(--surface-border); border-radius: 12px;
    padding: 20px 22px 22px; margin-bottom: 18px; position: relative; border-top: 2px solid var(--volt);
  }
  .zone-eyebrow {
    display: flex; align-items: baseline; gap: 8px; font-size: 11px; font-weight: 800;
    letter-spacing: 0.14em; text-transform: uppercase; color: var(--volt); margin-bottom: 14px;
  }
  .zone-eyebrow .num { color: var(--ink-2); font-weight: 700; }

  .field-label {
    display: block; font-size: 11.5px; font-weight: 600; color: var(--ink-1);
    margin-bottom: 7px; letter-spacing: 0.02em;
  }
  .field-row { display: grid; gap: 14px; margin-bottom: 14px; }
  .field-row:last-child { margin-bottom: 0; }
  .field-row.two { grid-template-columns: 1fr 1fr; }
  .field-row.three { grid-template-columns: 1fr 1fr 1fr; }

  .field-control {
    width: 100%; background: var(--surface-2); border: 1px solid var(--surface-border);
    border-radius: 8px; padding: 12px 14px; font-size: 14.5px; color: var(--ink-0);
    font-family: inherit;
  }
  .field-control::placeholder { color: var(--ink-2); }
  .field-control:focus {
    outline: none; border-color: var(--volt); box-shadow: 0 0 0 3px var(--volt-glow);
  }
  .field-control.textarea { min-height: 52px; line-height: 1.4; resize: vertical; }
  input[type="date"].field-control { color-scheme: dark; }

  select.field-control { appearance: none; -webkit-appearance: none; padding-right: 36px; cursor: pointer; }
  .select-wrap { position: relative; }
  .select-wrap .chev {
    position: absolute; right: 14px; top: 50%; transform: translateY(-50%);
    color: var(--ink-2); font-size: 11px; pointer-events: none;
  }

  .field-hint { font-size: 11.5px; color: var(--ink-2); margin-top: 8px; }
  .field-hint a { color: var(--ink-1); text-decoration: underline; cursor: pointer; }

  .amount-control {
    display: flex; align-items: baseline; gap: 8px; background: var(--surface-2);
    border: 1px solid var(--surface-border); border-radius: 8px; padding: 10px 14px;
  }
  .amount-control:focus-within { border-color: var(--volt); box-shadow: 0 0 0 3px var(--volt-glow); }
  .amount-control .cur { font-size: 13px; font-weight: 700; color: var(--ink-2); letter-spacing: 0.04em; }
  .amount-control input {
    border: none; background: transparent; outline: none; width: 100%;
    font-family: "Avenir Next", -apple-system, sans-serif; font-size: 22px; font-weight: 800;
    color: var(--ink-0); letter-spacing: -0.01em;
  }
  .amount-control input::placeholder { color: var(--ink-2); }

  .new-fields { display: none; border-top: 1px dashed var(--surface-border); margin-top: 16px; padding-top: 16px; }
  .new-fields.visible { display: block; }

  .line-item {
    border: 1px solid var(--surface-border); border-radius: 10px; padding: 16px 16px 14px;
    margin-bottom: 12px; background: rgba(255,255,255,0.01);
  }
  .line-item-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
  .line-item-num { font-size: 11px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-2); }
  .li-remove {
    background: none; border: none; color: var(--ink-2); font-size: 11px; font-weight: 700;
    letter-spacing: 0.04em; text-transform: uppercase; cursor: pointer; padding: 2px 4px;
  }
  .li-remove:hover { color: var(--volt); }
  .li-add {
    background: none; border: 1px dashed var(--surface-border); color: var(--ink-1);
    font-size: 12.5px; font-weight: 700; letter-spacing: 0.02em; padding: 10px; width: 100%;
    border-radius: 8px; cursor: pointer; font-family: inherit;
  }
  .li-add:hover { border-color: var(--volt); color: var(--volt); }

  .btn-primary {
    width: 100%; background: var(--volt); color: #0a0b0d; border: none; border-radius: 9px;
    padding: 15px 20px; font-size: 14.5px; font-weight: 800; letter-spacing: 0.01em;
    text-transform: uppercase; font-family: inherit; cursor: pointer; margin-bottom: 18px;
  }
  .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-secondary {
    width: 100%; background: transparent; color: var(--volt); border: 1.5px solid var(--volt);
    border-radius: 9px; padding: 13px 20px; font-size: 14px; font-weight: 700; letter-spacing: 0.01em;
    text-transform: uppercase; font-family: inherit; cursor: pointer;
  }
  .btn-secondary:disabled { opacity: 0.4; cursor: not-allowed; }

  .status-zone { border-top: 2px solid var(--volt); }
  .status-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
  .status-pill {
    display: inline-flex; align-items: center; gap: 6px; font-size: 10.5px; font-weight: 800;
    letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-1); background: var(--surface-2);
    padding: 5px 10px; border-radius: 999px;
  }
  .status-pill.done { color: var(--void); background: var(--volt); padding-left: 8px; }
  .status-pill.done::before { content: "\\2713"; font-weight: 900; font-size: 11px; }
  .status-pill.failed { color: #ff5470; background: var(--surface-2); }

  .progress-track { height: 4px; background: var(--surface-2); border-radius: 4px; overflow: hidden; margin-bottom: 18px; }
  .progress-fill { height: 100%; width: 0%; background: var(--volt); box-shadow: 0 0 10px 0 var(--volt-glow); transition: width 0.3s ease; }

  .log-list { display: flex; flex-direction: column; }
  .log-row { display: flex; align-items: flex-start; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--surface-border); }
  .log-row:last-child { border-bottom: none; padding-bottom: 0; }
  .log-check {
    width: 20px; height: 20px; border-radius: 50%; background: var(--volt); color: var(--void);
    flex-shrink: 0; display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-weight: 900; margin-top: 1px;
  }
  .log-check::before { content: "\\2713"; }
  .log-check.log-check-error { background: #ff5470; color: #2a0a10; }
  .log-body { flex: 1; }
  .log-title { font-size: 13.5px; font-weight: 700; color: var(--ink-0); }
  .log-sub {
    font-size: 12px; color: var(--ink-2); margin-top: 2px;
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  }
  .log-placeholder .log-sub { font-family: inherit; font-style: italic; }
  .log-time {
    font-size: 11px; color: var(--ink-2); font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    flex-shrink: 0; margin-top: 3px;
  }

  .email-zone { margin-bottom: 0; }
  .pdf-link { display: inline-block; margin-top: 10px; font-size: 12px; color: var(--volt); text-decoration: underline; }

  .banner {
    max-width: 880px; width: 100%; margin: 0 auto 16px; font-size: 12px; color: #9aa1ad;
    background: var(--surface-1); border: 1px solid var(--surface-border); border-radius: 8px;
    padding: 10px 14px;
  }
</style>
</head>
<body>
<div style="width:100%; max-width:880px; display:flex; flex-direction:column; align-items:center;">

${
  larkConfigured
    ? ''
    : `<div class="banner">Demo/stub mode: LARK_* env vars are not fully set, so client/project/invoice writes are simulated in-memory (see .env.example). PDF generation and email allowlist enforcement are fully real.</div>`
}

<div class="app-frame">
  <div class="chrome-bar">
    <div class="chrome-dots"><span></span><span></span><span></span></div>
    <div class="chrome-url">northlightstudio.app / invoices / new</div>
    <div class="chrome-status">${larkConfigured ? 'Lark connected' : 'Demo mode'}</div>
  </div>

  <div class="app-body">
    <div class="app-header">
      <div class="wordmark">
        <div class="monogram font-display">N</div>
        <div class="wordmark-text">
          <div class="name">Northlight</div>
          <div class="tag">Invoice Studio</div>
        </div>
      </div>
      <div class="env-pill">Production</div>
    </div>

    <form id="invoiceForm" onsubmit="return false;">

      <!-- 01 Client -->
      <div class="zone">
        <div class="zone-eyebrow"><span class="num">01</span><span>Client</span></div>
        <div class="field-row">
          <div>
            <span class="field-label">Select client</span>
            <div class="select-wrap">
              <select class="field-control" id="clientSelect" onchange="onClientChange()">
                ${clientOptions}
                <option value="__new__">+ Add new client</option>
              </select>
              <span class="chev">&#9662;</span>
            </div>
            <div class="field-hint">Company details, address and tax IDs are on file &middot; <a onclick="toggleNewClient()">+ New client</a> to enter them fresh</div>
          </div>
        </div>
        <div class="new-fields" id="newClientFields">
          <div class="field-row"><div><span class="field-label">Company name *</span><input class="field-control" id="nc_name" placeholder="e.g. Aurora Events Sdn Bhd"></div></div>
          <div class="field-row two">
            <div><span class="field-label">PIC name</span><input class="field-control" id="nc_pic"></div>
            <div><span class="field-label">Email</span><input class="field-control" type="email" id="nc_email"></div>
          </div>
          <div class="field-row"><div><span class="field-label">Contact number</span><input class="field-control" id="nc_phone" placeholder="+601X-XXXXXXX"></div></div>
          <div class="field-row"><div><span class="field-label">Address Line 0 (street)</span><input class="field-control" id="nc_addr0"></div></div>
          <div class="field-row"><div><span class="field-label">Address Line 1 (optional)</span><input class="field-control" id="nc_addr1"></div></div>
          <div class="field-row"><div><span class="field-label">Address Line 2 (rarely used)</span><input class="field-control" id="nc_addr2"></div></div>
          <div class="field-row two">
            <div><span class="field-label">Postal Code</span><input class="field-control" id="nc_postcode"></div>
            <div><span class="field-label">City</span><input class="field-control" id="nc_city"></div>
          </div>
          <div class="field-row two">
            <div>
              <span class="field-label">State</span>
              <div class="select-wrap"><select class="field-control" id="nc_state">${stateOptions}</select><span class="chev">&#9662;</span></div>
            </div>
            <div>
              <span class="field-label">Country</span>
              <div class="select-wrap"><select class="field-control" id="nc_country">${countryOptions}</select><span class="chev">&#9662;</span></div>
            </div>
          </div>
          <div class="field-row two">
            <div><span class="field-label">Registration No.</span><input class="field-control" id="nc_reg"></div>
            <div><span class="field-label">TIN Number</span><input class="field-control" id="nc_tin"></div>
          </div>
          <div class="field-row"><div><span class="field-label">SST Registration No.</span><input class="field-control" id="nc_sst" placeholder="e.g. W10-1234-56789012 or NA"></div></div>
        </div>
      </div>

      <!-- 02 Project -->
      <div class="zone">
        <div class="zone-eyebrow"><span class="num">02</span><span>Project</span></div>
        <div class="field-row">
          <div>
            <span class="field-label">Select project</span>
            <div class="select-wrap">
              <select class="field-control" id="projectSelect" onchange="onProjectChange()">
                <option value="">Loading&hellip;</option>
              </select>
              <span class="chev">&#9662;</span>
            </div>
            <div class="field-hint"><a onclick="toggleNewProject()">+ New project</a> if this project isn't listed yet</div>
          </div>
        </div>
        <div class="new-fields" id="newProjectFields">
          <div class="field-row"><div><span class="field-label">Project name *</span><input class="field-control" id="np_name"></div></div>
          <div class="field-row two">
            <div><span class="field-label">Project code</span><input class="field-control" id="np_code" placeholder="e.g. PC0042"></div>
            <div><span class="field-label">Description</span><input class="field-control" id="np_desc"></div>
          </div>
        </div>
      </div>

      <!-- 03 Invoice details -->
      <div class="zone">
        <div class="zone-eyebrow"><span class="num">03</span><span>Invoice details</span></div>
        <div class="field-row two">
          <div>
            <span class="field-label">Invoice date</span>
            <input class="field-control" type="date" id="invoiceDate" value="${todayYMD()}">
          </div>
          <div>
            <span class="field-label">Invoice number (next)</span>
            <div class="field-control tnum" style="color:var(--ink-1);">${esc(nextInvoiceNumber)}</div>
          </div>
        </div>

        <div id="lineItems"></div>
        <button type="button" class="li-add" onclick="addLineItem()">+ Add line item</button>
      </div>

      <!-- 04 Generate -->
      <button type="button" class="btn-primary font-display" id="generateBtn" onclick="generateInvoice()">Generate Invoice</button>

      <!-- 05 Automation status -->
      <div class="zone status-zone">
        <div class="status-head">
          <div class="zone-eyebrow" style="margin-bottom:0;"><span class="num">05</span><span>Automation status</span></div>
          <span class="status-pill" id="statusPill">Idle</span>
        </div>
        <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>
        <div class="log-list" id="logList">
          <div class="log-row log-placeholder">
            <div class="log-body">
              <div class="log-sub">Click &ldquo;Generate Invoice&rdquo; to run the live pipeline &mdash; each row below appears only once the server has actually completed that step.</div>
            </div>
          </div>
        </div>
        <a class="pdf-link" id="pdfLink" href="#" target="_blank" style="display:none;">Open generated PDF &rarr;</a>
      </div>

      <!-- 06 Email delivery -->
      <div class="zone email-zone">
        <div class="zone-eyebrow"><span class="num">06</span><span>Email delivery</span></div>
        <div class="field-row two">
          <div>
            <span class="field-label">To</span>
            <input class="field-control" type="email" id="emailTo" value="${esc(defaultClient ? defaultClient.email : '')}">
          </div>
          <div>
            <span class="field-label">CC (optional)</span>
            <input class="field-control" type="email" id="emailCc" placeholder="e.g. accounts@auroraevents.my">
          </div>
        </div>
        <button type="button" class="btn-secondary font-display" id="sendEmailBtn" onclick="sendEmailNow()" disabled>Send Invoice Email</button>
        <div class="field-hint" id="emailStatus"></div>
      </div>
    </form>
  </div>
</div>
</div>

<script>
  const ALL_CLIENTS = ${JSON.stringify(clients)};
  let liCount = 0;

  function fieldControlSelect(id) {
    return document.getElementById(id);
  }

  // ── Line items ──────────────────────────────────────────
  function lineItemMarkup(idx, nameVal, descVal, amountVal) {
    return \`
      <div class="line-item" data-idx="\${idx}">
        <div class="line-item-head">
          <span class="line-item-num">Item \${idx + 1}</span>
          \${idx >= 1 ? '<button type="button" class="li-remove" onclick="removeLineItem(' + idx + ')">Remove</button>' : ''}
        </div>
        <div class="field-row two">
          <div>
            <span class="field-label">Amount (MYR)</span>
            <div class="amount-control tnum">
              <span class="cur">RM</span>
              <input type="number" min="0" step="0.01" class="li-amount" data-idx="\${idx}" placeholder="12000.00" value="\${amountVal || ''}">
            </div>
          </div>
          <div>
            <span class="field-label">Line item name</span>
            <input class="field-control li-name" data-idx="\${idx}" placeholder="e.g. Corporate Brand Film - Production Fee" value="\${nameVal || ''}">
          </div>
        </div>
        <div class="field-row">
          <div>
            <span class="field-label">Line item description</span>
            <textarea class="field-control textarea li-desc" data-idx="\${idx}" placeholder="Principal photography, edit, color pass, and delivery.">\${descVal || ''}</textarea>
          </div>
        </div>
      </div>
    \`;
  }

  function addLineItem(nameVal, descVal, amountVal) {
    const idx = liCount++;
    const wrap = document.getElementById('lineItems');
    const div = document.createElement('div');
    div.innerHTML = lineItemMarkup(idx, nameVal, descVal, amountVal);
    wrap.appendChild(div.firstElementChild);
  }

  function removeLineItem(idx) {
    const el = document.querySelector('.line-item[data-idx="' + idx + '"]');
    if (el) el.remove();
  }

  function collectLineItems() {
    const rows = Array.from(document.querySelectorAll('.line-item'));
    return rows
      .map(row => ({
        name: row.querySelector('.li-name').value.trim(),
        description: row.querySelector('.li-desc').value.trim(),
        amount: parseFloat(row.querySelector('.li-amount').value),
      }))
      .filter(i => i.name && i.amount > 0);
  }

  // Seed two line items by default, matching the locked mockup.
  addLineItem('Corporate Brand Film - Production Fee', 'Principal photography, edit, color pass, and delivery for the corporate brand film.', '');
  addLineItem('Color Grading Add-on', 'Extended grade pass, corporate brand film.', '');

  // ── Client / project selection ───────────────────────────
  async function loadProjects(clientRecordId) {
    const sel = document.getElementById('projectSelect');
    sel.innerHTML = '<option value="">Loading&hellip;</option>';
    const res = await fetch('/api/projects' + (clientRecordId ? '?clientId=' + encodeURIComponent(clientRecordId) : ''));
    const data = await res.json();
    sel.innerHTML = '';
    (data.projects || []).forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.recordId;
      opt.textContent = p.code ? (p.code + ' \\u00b7 ' + p.name) : p.name;
      sel.appendChild(opt);
    });
    const newOpt = document.createElement('option');
    newOpt.value = '__new__';
    newOpt.textContent = '+ Add new project';
    sel.appendChild(newOpt);
    onProjectChange();
  }

  function toggleNewClient() {
    const box = document.getElementById('newClientFields');
    box.classList.toggle('visible');
    if (box.classList.contains('visible')) {
      document.getElementById('clientSelect').value = '__new__';
      loadProjects(null);
    }
  }

  function toggleNewProject() {
    const box = document.getElementById('newProjectFields');
    box.classList.toggle('visible');
    if (box.classList.contains('visible')) document.getElementById('projectSelect').value = '__new__';
  }

  function onClientChange() {
    const sel = document.getElementById('clientSelect');
    const val = sel.value;
    const isNew = val === '__new__';
    document.getElementById('newClientFields').classList.toggle('visible', isNew);
    if (isNew) {
      loadProjects(null);
      document.getElementById('emailTo').value = '';
    } else {
      loadProjects(val);
      const opt = sel.options[sel.selectedIndex];
      document.getElementById('emailTo').value = (opt && opt.dataset.email) || '';
    }
  }

  function onProjectChange() {
    const sel = document.getElementById('projectSelect');
    document.getElementById('newProjectFields').classList.toggle('visible', sel.value === '__new__');
  }

  // Load projects for the default (first) client on page load.
  const initialClientVal = document.getElementById('clientSelect').value;
  if (initialClientVal && initialClientVal !== '__new__') loadProjects(initialClientVal);

  // ── Generate (NDJSON streaming) ──────────────────────────
  const TOTAL_STEPS = 4;

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function clearPlaceholder() {
    const ph = document.querySelector('.log-placeholder');
    if (ph) ph.remove();
  }

  function appendLogRow(evt) {
    clearPlaceholder();
    const row = document.createElement('div');
    row.className = 'log-row';
    row.innerHTML = \`
      <span class="log-check\${evt.error ? ' log-check-error' : ''}"></span>
      <div class="log-body">
        <div class="log-title">\${escapeHtml(evt.title)}</div>
        \${evt.sub ? '<div class="log-sub">' + escapeHtml(evt.sub) + '</div>' : ''}
      </div>
      <div class="log-time">\${escapeHtml(evt.time || '')}</div>
    \`;
    document.getElementById('logList').appendChild(row);
  }

  async function generateInvoice() {
    const btn = document.getElementById('generateBtn');
    const statusPill = document.getElementById('statusPill');
    const progressFill = document.getElementById('progressFill');
    const logList = document.getElementById('logList');

    const clientVal = document.getElementById('clientSelect').value;
    const projectVal = document.getElementById('projectSelect').value;
    const date = document.getElementById('invoiceDate').value;
    const lineItems = collectLineItems();

    if (!date) { alert('Please choose an invoice date.'); return; }
    if (lineItems.length === 0) { alert('Add at least one line item with a name and amount.'); return; }
    if (clientVal === '__new__' && !document.getElementById('nc_name').value.trim()) {
      alert('New client: company name is required.'); return;
    }
    if (projectVal === '__new__' && !document.getElementById('np_name').value.trim()) {
      alert('New project: project name is required.'); return;
    }

    const payload = {
      date,
      lineItems,
      clientRecordId: clientVal !== '__new__' ? clientVal : null,
      newClient: clientVal === '__new__' ? {
        name: document.getElementById('nc_name').value.trim(),
        pic: document.getElementById('nc_pic').value.trim(),
        email: document.getElementById('nc_email').value.trim(),
        phone: document.getElementById('nc_phone').value.trim(),
        address: document.getElementById('nc_addr0').value.trim(),
        addressLine1: document.getElementById('nc_addr1').value.trim(),
        addressLine2: document.getElementById('nc_addr2').value.trim(),
        postalCode: document.getElementById('nc_postcode').value.trim(),
        city: document.getElementById('nc_city').value.trim(),
        state: document.getElementById('nc_state').value,
        country: document.getElementById('nc_country').value,
        regNo: document.getElementById('nc_reg').value.trim(),
        tin: document.getElementById('nc_tin').value.trim(),
        sst: document.getElementById('nc_sst').value.trim(),
      } : null,
      projectRecordId: projectVal !== '__new__' ? projectVal : null,
      newProject: projectVal === '__new__' ? {
        name: document.getElementById('np_name').value.trim(),
        code: document.getElementById('np_code').value.trim(),
        desc: document.getElementById('np_desc').value.trim(),
      } : null,
    };

    btn.disabled = true;
    logList.innerHTML = '';
    progressFill.style.width = '0%';
    statusPill.textContent = 'Running';
    statusPill.className = 'status-pill';
    document.getElementById('pdfLink').style.display = 'none';

    let stepsDone = 0;

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok && !res.body) {
        throw new Error('Server error (' + res.status + ')');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\\n');
        buf = lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          handleEvent(JSON.parse(line));
        }
      }
      if (buf.trim()) handleEvent(JSON.parse(buf));
    } catch (err) {
      appendLogRow({ title: 'Connection error', sub: err.message, error: true });
      statusPill.textContent = 'Failed';
      statusPill.className = 'status-pill failed';
      btn.disabled = false;
    }

    function handleEvent(evt) {
      if (evt.step === 'error') {
        appendLogRow({ title: 'Error', sub: evt.message, error: true });
        statusPill.textContent = 'Failed';
        statusPill.className = 'status-pill failed';
        btn.disabled = false;
        return;
      }
      if (evt.step === 'done') {
        statusPill.textContent = 'Complete';
        statusPill.className = 'status-pill done';
        progressFill.style.width = '100%';
        btn.disabled = false;

        window.__lastInvoice = {
          invoiceNumber: evt.invoiceNumber,
          amount: evt.amount,
          clientName: evt.clientName,
        };

        if (evt.clientEmail) document.getElementById('emailTo').value = evt.clientEmail;
        document.getElementById('sendEmailBtn').disabled = false;
        document.getElementById('emailStatus').textContent = '';

        const pdfLink = document.getElementById('pdfLink');
        pdfLink.href = evt.pdfUrl;
        pdfLink.style.display = 'inline-block';
        return;
      }
      stepsDone += 1;
      progressFill.style.width = Math.round((stepsDone / TOTAL_STEPS) * 100) + '%';
      appendLogRow(evt);
    }
  }

  // ── Send email ────────────────────────────────────────────
  async function sendEmailNow() {
    const btn = document.getElementById('sendEmailBtn');
    const statusEl = document.getElementById('emailStatus');
    const to = document.getElementById('emailTo').value.trim();
    const cc = document.getElementById('emailCc').value.trim();

    if (!window.__lastInvoice) { statusEl.textContent = 'Generate an invoice first.'; return; }
    if (!to) { statusEl.textContent = 'Recipient email is required.'; return; }

    btn.disabled = true;
    statusEl.textContent = 'Sending\\u2026';

    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, cc, ...window.__lastInvoice }),
      });
      const data = await res.json();
      if (data.success) {
        statusEl.textContent = 'Sent to ' + to + '.';
      } else {
        statusEl.textContent = 'Error: ' + data.error;
      }
    } catch (err) {
      statusEl.textContent = 'Error: ' + err.message;
    }
    btn.disabled = false;
  }
</script>
</body>
</html>`;
}
