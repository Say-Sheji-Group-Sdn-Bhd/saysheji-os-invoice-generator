// ============================================================
// src/template.js — Builds the invoice HTML string that gets
// rendered to PDF by Puppeteer.
//
// This is the print-light A4 markup from design/direction-c-volt.html
// (the .pdf-page section), ported 1:1 — same CSS variables, same
// class names, same layout — generalized to accept an array of
// line items (design/direction-c-volt.html hardcodes exactly two
// for the mockup; this supports any number >= 1).
// ============================================================

export function renderInvoiceHTML(data, { studio, bank }) {
  const { invoiceNumber, invoiceDate, lineItems, subtotal, total, client } = data;

  const formattedInvoiceDate = formatDate(invoiceDate);
  const dueDate = addDays(invoiceDate, 14);
  const formattedDueDate = formatDate(dueDate);
  const formattedTotal = formatMYR(total);
  const formattedSubtotal = formatMYR(subtotal);

  const itemRows = lineItems
    .map(
      item => `
        <tr>
          <td>${escHtml(item.name)}${
        item.description ? `<span class="desc-sub">${escHtml(item.description)}</span>` : ''
      }</td>
          <td class="num tnum">1</td>
          <td class="num tnum">${formatMYR(item.amount)}</td>
          <td class="num tnum">${formatMYR(item.amount)}</td>
        </tr>`
    )
    .join('');

  const billToLines = buildBillToLines(client);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Invoice ${escHtml(invoiceNumber)}</title>
<style>
  :root {
    --paper: #ffffff;
    --paper-ink-0: #14161a;
    --paper-ink-1: #52565f;
    --paper-ink-2: #8a8f98;
    --paper-border: #e2e4e8;
    --volt-ink: #6e7a1e;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: var(--paper); }
  body {
    color: var(--paper-ink-0);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
  }
  .font-display {
    font-family: "Avenir Next", "Century Gothic", -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  }
  .tnum { font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1; }

  .pdf-page {
    background: var(--paper);
    color: var(--paper-ink-0);
    padding: 64px 56px;
    display: flex;
    flex-direction: column;
  }

  .pdf-header-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 20px;
  }
  .pdf-studio-name {
    font-family: "Avenir Next", "Century Gothic", sans-serif;
    font-weight: 800;
    font-size: 22px;
    letter-spacing: -0.01em;
    color: var(--paper-ink-0);
  }
  .pdf-studio-tag { font-size: 12px; color: var(--paper-ink-1); margin-top: 4px; }
  .pdf-invoice-eyebrow {
    text-align: right;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--volt-ink);
    margin-bottom: 4px;
  }
  .pdf-invoice-number {
    text-align: right;
    font-family: "Avenir Next", sans-serif;
    font-weight: 800;
    font-size: 16px;
    color: var(--paper-ink-0);
  }

  .pdf-rule { height: 3px; background: var(--volt-ink); border-radius: 2px; margin: 4px 0 22px; }

  .pdf-amount-due-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-bottom: 28px;
  }
  .pdf-amount-label {
    font-size: 11.5px; font-weight: 700; letter-spacing: 0.12em;
    text-transform: uppercase; color: var(--paper-ink-1); margin-bottom: 6px;
  }
  .pdf-amount-value {
    font-family: "Avenir Next", sans-serif; font-weight: 800; font-size: 40px;
    letter-spacing: -0.01em; color: var(--paper-ink-0); line-height: 1;
  }
  .pdf-due-date-block { text-align: right; }
  .pdf-due-date-label {
    font-size: 11.5px; font-weight: 700; letter-spacing: 0.1em;
    text-transform: uppercase; color: var(--paper-ink-1); margin-bottom: 6px;
  }
  .pdf-due-date-value { font-size: 15px; font-weight: 700; color: var(--paper-ink-0); }

  .pdf-two-col {
    display: flex; justify-content: space-between; gap: 40px;
    margin-bottom: 26px; padding-bottom: 24px; border-bottom: 1px solid var(--paper-border);
  }
  .pdf-billto { flex: 1; }
  .pdf-meta { flex: 1; }
  .pdf-block-label {
    font-size: 11px; font-weight: 800; letter-spacing: 0.14em;
    text-transform: uppercase; color: var(--volt-ink); margin-bottom: 10px;
  }
  .pdf-billto-name { font-size: 15px; font-weight: 700; color: var(--paper-ink-0); margin-bottom: 4px; }
  .pdf-billto-line { font-size: 13px; color: var(--paper-ink-1); line-height: 1.55; }

  .meta-row { display: flex; justify-content: space-between; font-size: 13px; padding: 5px 0; }
  .meta-row .k { color: var(--paper-ink-1); }
  .meta-row .v { color: var(--paper-ink-0); font-weight: 700; }

  table.pdf-items { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
  table.pdf-items thead th {
    text-align: left; font-size: 10.5px; font-weight: 800; letter-spacing: 0.1em;
    text-transform: uppercase; color: var(--paper-ink-1); padding: 0 0 10px;
    border-bottom: 1.5px solid var(--paper-ink-0);
  }
  table.pdf-items thead th.num { text-align: right; }
  table.pdf-items tbody td {
    font-size: 13.5px; color: var(--paper-ink-0); padding: 13px 0;
    border-bottom: 1px solid var(--paper-border); vertical-align: top;
  }
  table.pdf-items tbody td.num { text-align: right; font-weight: 700; }
  table.pdf-items tbody td .desc-sub {
    display: block; font-size: 11.5px; color: var(--paper-ink-2); font-weight: 400; margin-top: 2px;
  }

  .pdf-totals { align-self: flex-end; width: 260px; margin: 14px 0 30px; }
  .totals-row { display: flex; justify-content: space-between; font-size: 13.5px; padding: 6px 0; color: var(--paper-ink-1); }
  .totals-row.grand {
    border-top: 2px solid var(--paper-ink-0); margin-top: 6px; padding-top: 12px;
    font-size: 16px; font-weight: 800; color: var(--paper-ink-0);
  }
  .totals-row .v { font-weight: 700; color: var(--paper-ink-0); }
  .totals-row.grand .v { color: var(--paper-ink-0); font-weight: 800; }

  .pdf-bank {
    background: #fafbf9; border: 1px solid var(--paper-border); border-left: 3px solid var(--volt-ink);
    border-radius: 4px; padding: 16px 18px; margin-bottom: auto;
  }
  .bank-grid { display: flex; gap: 36px; margin-top: 8px; }
  .bank-item .k { font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--paper-ink-2); margin-bottom: 3px; }
  .bank-item .v { font-size: 13.5px; font-weight: 700; color: var(--paper-ink-0); font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
  .bank-note { font-size: 11px; color: var(--paper-ink-2); margin-top: 10px; }

  .pdf-footer { border-top: 1px solid var(--paper-border); padding-top: 16px; margin-top: 20px; text-align: center; }
  .pdf-footer .fn { font-size: 12px; font-weight: 700; color: var(--paper-ink-1); }
  .pdf-footer .fa { font-size: 11px; color: var(--paper-ink-2); margin-top: 3px; }
</style>
</head>
<body>
  <div class="pdf-page">
    <div class="pdf-header-row">
      <div>
        <div class="pdf-studio-name font-display">${escHtml(studio.name)}</div>
        <div class="pdf-studio-tag">${escHtml(studio.tagline)}</div>
      </div>
      <div>
        <div class="pdf-invoice-eyebrow">Invoice</div>
        <div class="pdf-invoice-number tnum">${escHtml(invoiceNumber)}</div>
      </div>
    </div>
    <div class="pdf-rule"></div>

    <div class="pdf-amount-due-row">
      <div>
        <div class="pdf-amount-label">Amount due</div>
        <div class="pdf-amount-value tnum">${formattedTotal}</div>
      </div>
      <div class="pdf-due-date-block">
        <div class="pdf-due-date-label">Payment due</div>
        <div class="pdf-due-date-value">${formattedDueDate}</div>
      </div>
    </div>

    <div class="pdf-two-col">
      <div class="pdf-billto">
        <div class="pdf-block-label">Bill to</div>
        <div class="pdf-billto-name">${escHtml(client.name)}</div>
        ${billToLines.map(l => `<div class="pdf-billto-line">${l}</div>`).join('\n        ')}
      </div>
      <div class="pdf-meta">
        <div class="pdf-block-label">Invoice details</div>
        <div class="meta-row"><span class="k">Invoice number</span><span class="v tnum">${escHtml(invoiceNumber)}</span></div>
        <div class="meta-row"><span class="k">Invoice date</span><span class="v">${formattedInvoiceDate}</span></div>
        <div class="meta-row"><span class="k">Payment due</span><span class="v">${formattedDueDate}</span></div>
        <div class="meta-row"><span class="k">Amount due</span><span class="v tnum">${formattedTotal}</span></div>
      </div>
    </div>

    <table class="pdf-items">
      <thead>
        <tr>
          <th>Description</th>
          <th class="num" style="width:70px;">Qty</th>
          <th class="num" style="width:120px;">Rate</th>
          <th class="num" style="width:130px;">Amount</th>
        </tr>
      </thead>
      <tbody>${itemRows}
      </tbody>
    </table>

    <div class="pdf-totals">
      <div class="totals-row"><span>Subtotal</span><span class="v tnum">${formattedSubtotal}</span></div>
      <div class="totals-row grand"><span>Total due</span><span class="v tnum">${formattedTotal}</span></div>
    </div>

    <div class="pdf-bank">
      <div class="pdf-block-label" style="margin-bottom:0;">Payment details</div>
      <div class="bank-grid">
        <div class="bank-item"><span class="k">Bank</span><span class="v">${escHtml(bank.bank)}</span></div>
        <div class="bank-item"><span class="k">Account name</span><span class="v">${escHtml(bank.accountName)}</span></div>
        <div class="bank-item"><span class="k">Account number</span><span class="v">${escHtml(bank.accountNumber)}</span></div>
      </div>
      <div class="bank-note">Please include the invoice number as payment reference.</div>
    </div>

    <div class="pdf-footer">
      <div class="fn">${escHtml(studio.name)} (${escHtml(studio.regNo)})</div>
      <div class="fa">${escHtml(studio.address)}</div>
    </div>
  </div>
</body>
</html>`;
}

// ── Helpers ───────────────────────────────────────────────
function buildBillToLines(client) {
  const lines = [];
  if (client.pic) lines.push(`Attn: ${escHtml(client.pic)}`);

  const addr = [client.address, client.addressLine1, client.addressLine2]
    .filter(Boolean)
    .map(escHtml);
  lines.push(...addr);

  const countryLabel = client.country ? client.country.replace(/^[A-Z]+ - /, '') : 'Malaysia';
  const cityLine = [client.postalCode, client.city].filter(Boolean).join(' ');

  if (cityLine) lines.push(`${escHtml(cityLine)}, ${escHtml(countryLabel)}`);
  else lines.push(escHtml(countryLabel));

  if (client.sst) lines.push(`SST Reg: ${escHtml(client.sst)}`);

  return lines;
}

// Date math done entirely in UTC and re-formatted manually — using
// toISOString()/toLocaleDateString() on a locally-parsed date silently
// shifts by a day in timezones ahead of UTC (e.g. Malaysia, UTC+8),
// which this caught during PDF testing (15 Jul + 14 days rendered as
// 28 Jul instead of 29 Jul).
function parseYMD(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { y, m, d };
}

function addDays(dateStr, days) {
  const { y, m, d } = parseYMD(dateStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function formatDate(dateStr) {
  const { y, m, d } = parseYMD(dateStr);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatMYR(amount) {
  return `RM ${Number(amount).toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function escHtml(str) {
  if (!str && str !== 0) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
