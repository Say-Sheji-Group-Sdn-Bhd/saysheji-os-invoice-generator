// ============================================================
// Invoice generator (Northlight Studio demo data)
// Run: node invoice.js   ->   http://localhost:3010
//
// Plain Node http.createServer, no framework. Routes:
//   GET  /                 form UI (Volt dark-app design)
//   GET  /api/projects     projects for a client
//   GET  /invoices/:file   serves a generated PDF
//   POST /api/generate     NDJSON progress stream, builds + syncs an invoice
//   POST /api/send-email   separate manual email trigger, allowlist-gated
// ============================================================

import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import 'dotenv/config';

import * as lark from './src/lark.js';
import { renderInvoiceHTML } from './src/template.js';
import { exportToPDF } from './src/pdf.js';
import { sendInvoiceEmail } from './src/mailer.js';
import { renderUI } from './src/ui.js';
import { STUDIO, BANK, MALAYSIAN_STATES, COUNTRIES } from './src/fixtures.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3010;
const OUTPUT_DIR = path.join(__dirname, 'output');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const ALLOWLIST = (process.env.DEMO_EMAIL_ALLOWLIST || '')
  .split(',')
  .map(s => s.trim().toLowerCase())
  .filter(Boolean);

function isAllowedRecipient(email) {
  return Boolean(email) && ALLOWLIST.includes(String(email).trim().toLowerCase());
}

function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function ndjson(res, obj) {
  res.write(JSON.stringify(obj) + '\n');
}

function nowTime() {
  return new Date().toTimeString().slice(0, 8);
}

function formatMYR(n) {
  return `RM ${Number(n).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function startServer() {
  const larkConfigured = lark.isLarkConfigured();
  console.log('\nInvoice generator (Northlight Studio demo data)\n');
  console.log(larkConfigured ? 'Lark: configured (live mode)' : 'Lark: not configured, running in demo/stub mode (see .env.example)');

  let token = null;
  if (larkConfigured) {
    try {
      token = await lark.getLarkToken();
      console.log('Lark auth: ok');
    } catch (err) {
      console.error('Lark auth failed at startup:', err.message);
      console.error('Requests will fail until LARK_APP_ID / LARK_APP_SECRET are correct.');
    }
  }

  const server = http.createServer(async (req, res) => {
    let url;
    try {
      url = req.url.split('?')[0];

      // ── GET / → serve UI ──
      if (req.method === 'GET' && url === '/') {
        const [clients, nextInvoiceNumber] = await Promise.all([
          lark.getClients(token),
          lark.getNextInvoiceNumber(token),
        ]);
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(
          renderUI({
            clients,
            nextInvoiceNumber,
            larkConfigured,
            studio: STUDIO,
            states: MALAYSIAN_STATES,
            countries: COUNTRIES,
          })
        );
        return;
      }

      // ── GET /api/projects?clientId= ──
      if (req.method === 'GET' && url === '/api/projects') {
        const clientId = new URL(req.url, `http://localhost:${PORT}`).searchParams.get('clientId');
        const projects = await lark.getProjects(token, clientId);
        json(res, { projects });
        return;
      }

      // ── GET /invoices/:filename → serve a generated PDF ──
      if (req.method === 'GET' && url.startsWith('/invoices/')) {
        const filename = decodeURIComponent(url.slice('/invoices/'.length));
        if (!filename || filename.includes('..') || filename.includes('/')) {
          res.writeHead(400);
          res.end('Bad filename');
          return;
        }
        const filePath = path.join(OUTPUT_DIR, filename);
        if (!fs.existsSync(filePath)) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/pdf' });
        fs.createReadStream(filePath).pipe(res);
        return;
      }

      // ── POST /api/generate → NDJSON progress stream ──
      if (req.method === 'POST' && url === '/api/generate') {
        const body = await parseBody(req);

        res.writeHead(200, {
          'Content-Type': 'application/x-ndjson; charset=utf-8',
          'Transfer-Encoding': 'chunked',
          'Cache-Control': 'no-cache',
        });

        try {
          const lineItems = Array.isArray(body.lineItems)
            ? body.lineItems
                .filter(i => i && i.name && Number(i.amount) > 0)
                .map(i => ({ name: String(i.name), description: String(i.description || ''), amount: Number(i.amount) }))
            : [];
          if (lineItems.length === 0) throw new Error('At least one line item with a name and amount is required.');
          if (!body.date) throw new Error('Invoice date is required.');

          const invoiceNumber = await lark.getNextInvoiceNumber(token);

          // Resolve or create client
          let clientRecordId = body.clientRecordId || null;
          let clientInfo = {};
          if (body.newClient) {
            if (!body.newClient.name) throw new Error('New client: company name is required.');
            const created = await lark.createClient(token, body.newClient);
            clientRecordId = created.recordId;
            clientInfo = created;
          } else if (clientRecordId) {
            const clients = await lark.getClients(token);
            clientInfo = clients.find(c => c.recordId === clientRecordId) || {};
          }

          // Resolve or create project
          let projectRecordId = body.projectRecordId || null;
          if (body.newProject) {
            if (!body.newProject.name) throw new Error('New project: project name is required.');
            const created = await lark.createProject(
              token,
              { name: body.newProject.name, code: body.newProject.code, description: body.newProject.desc },
              clientRecordId
            );
            projectRecordId = created.recordId;
          }

          const subtotal = lineItems.reduce((sum, i) => sum + i.amount, 0);

          const invoiceData = {
            invoiceNumber,
            invoiceDate: body.date,
            lineItems,
            subtotal,
            total: subtotal,
            client: { recordId: clientRecordId, ...clientInfo },
            project: { recordId: projectRecordId },
          };

          // (a) PDF generated locally (Puppeteer render done)
          const html = renderInvoiceHTML(invoiceData, { studio: STUDIO, bank: BANK });
          const pdfFilename = `Invoice_${invoiceNumber}.pdf`;
          const pdfPath = path.join(OUTPUT_DIR, pdfFilename);
          await exportToPDF(html, pdfPath);
          console.log(`PDF generated: ${pdfPath}`);
          ndjson(res, {
            step: 'pdf_generated',
            title: 'PDF generated',
            sub: `${pdfFilename} · ${lineItems.length} line item${lineItems.length > 1 ? 's' : ''} · ${formatMYR(subtotal)}`,
            time: nowTime(),
          });

          // (b) Invoice record created in Lark (basic fields + links, no attachment yet)
          const recordId = await lark.createInvoiceRecord(token, invoiceData);
          ndjson(res, {
            step: 'lark_record_created',
            title: 'Invoice record created in Lark',
            sub: 'Synced to Invoices table · Client + Project links written · no attachment yet',
            time: nowTime(),
          });

          // (c) PDF uploaded to Lark Drive + record UPDATED with the attachment
          const fileToken = await lark.uploadFileToDrive(token, pdfPath, pdfFilename);
          await lark.updateInvoiceAttachment(token, recordId, fileToken);
          ndjson(res, {
            step: 'lark_attachment_uploaded',
            title: 'PDF uploaded to Lark Drive, record updated',
            sub: `Attachment field set on record ${recordId}`,
            time: nowTime(),
          });

          // (d) Automation triggered — trigger condition (empty -> non-empty
          // attachment) is a documented fact of step (c) succeeding, not a
          // guess about async delivery, which this server cannot observe.
          ndjson(res, {
            step: 'automation_triggered',
            title: 'Automation triggered',
            sub: 'Base Automation trigger condition met (delivery to device not confirmed by this server)',
            time: nowTime(),
          });

          ndjson(res, {
            step: 'done',
            invoiceNumber,
            pdfUrl: `/invoices/${pdfFilename}`,
            clientEmail: invoiceData.client.email || '',
            clientName: invoiceData.client.name || '',
            amount: subtotal,
          });
          res.end();
        } catch (err) {
          console.error('Generate error:', err.message);
          ndjson(res, { step: 'error', message: err.message });
          res.end();
        }
        return;
      }

      // ── POST /api/send-email ──
      if (req.method === 'POST' && url === '/api/send-email') {
        const body = await parseBody(req);
        const { to, cc, invoiceNumber, amount, clientName } = body;

        const recipients = [to, ...(cc ? String(cc).split(',') : [])]
          .map(s => (s || '').trim())
          .filter(Boolean);

        if (recipients.length === 0) {
          json(res, { success: false, error: 'No recipient provided.' }, 400);
          return;
        }

        const blocked = recipients.filter(r => !isAllowedRecipient(r));
        if (blocked.length > 0) {
          json(
            res,
            {
              success: false,
              error: `Refusing to send: ${blocked.join(', ')} is not on DEMO_EMAIL_ALLOWLIST. This demo can only email addresses listed in DEMO_EMAIL_ALLOWLIST. No email was sent.`,
            },
            403
          );
          return;
        }

        if (!invoiceNumber) {
          json(res, { success: false, error: 'No invoice to send — generate one first.' }, 400);
          return;
        }

        try {
          const pdfFilename = `Invoice_${invoiceNumber}.pdf`;
          const pdfPath = path.join(OUTPUT_DIR, pdfFilename);
          if (!fs.existsSync(pdfPath)) {
            throw new Error(`PDF not found for ${invoiceNumber}. Generate the invoice first.`);
          }

          if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
            json(
              res,
              {
                success: false,
                error: 'GMAIL_USER / GMAIL_APP_PASSWORD are not configured yet — email sending is stubbed until credentials are set (see .env.example).',
              },
              501
            );
            return;
          }

          await sendInvoiceEmail({ to, cc, invoiceNumber, amount, pdfPath, clientName });
          console.log(`Email sent: ${invoiceNumber} -> ${to}`);
          json(res, { success: true });
        } catch (err) {
          console.error('Email error:', err.message);
          json(res, { success: false, error: err.message }, 500);
        }
        return;
      }

      res.writeHead(404);
      res.end('Not found');
    } catch (outerErr) {
      console.error('Unhandled error:', outerErr);
      if (!res.headersSent) json(res, { success: false, error: outerErr.message }, 500);
      else res.end();
    }
  });

  server.listen(PORT, () => {
    console.log(`\nReady -> http://localhost:${PORT}\n`);
  });
}

startServer().catch(err => {
  console.error('\nStartup error:', err.message);
  process.exit(1);
});
