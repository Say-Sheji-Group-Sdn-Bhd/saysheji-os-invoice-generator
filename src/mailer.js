// ============================================================
// src/mailer.js — Sends the invoice via Gmail SMTP (Nodemailer).
//
// Structure only; no real business identity is carried over.
// The private reference's email template hardcodes REAL bank
// account + registration numbers; those values are never ported
// here. This template uses ONLY the Northlight Studio
// fixture (src/fixtures.js): fictional bank details, fictional
// studio identity. The sender signature is role-based ("Northlight
// Studio") rather than a real person's name, since no fictional
// staff persona was specified for the studio side.
//
// Server-side allowlist enforcement (DEMO_EMAIL_ALLOWLIST) happens
// in invoice.js before this function is ever called — this module
// assumes the recipient has already been cleared.
// ============================================================

import nodemailer from 'nodemailer';
import fs from 'fs';

import { STUDIO, BANK } from './fixtures.js';

function getTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
}

export async function sendInvoiceEmail({ to, cc, invoiceNumber, amount, pdfPath, clientName }) {
  const formattedAmount = `RM ${parseFloat(amount).toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const subject = `Invoice ${invoiceNumber} from ${STUDIO.name}`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; color: #333;">
      <p>Dear ${escHtml(clientName)},</p>

      <p>Please find attached invoice <strong>${escHtml(invoiceNumber)}</strong> for the amount of <strong>${formattedAmount}</strong>.</p>

      <p>Kindly arrange payment to the following account at your earliest convenience:</p>

      <table style="margin: 16px 0; border-left: 3px solid #6e7a1e; padding-left: 16px;">
        <tr><td style="padding: 3px 0; color: #555;">Bank</td><td style="padding: 3px 0 3px 16px; font-weight: 600;">${escHtml(BANK.bank)}</td></tr>
        <tr><td style="padding: 3px 0; color: #555;">Account Name</td><td style="padding: 3px 0 3px 16px; font-weight: 600;">${escHtml(BANK.accountName)}</td></tr>
        <tr><td style="padding: 3px 0; color: #555;">Account No.</td><td style="padding: 3px 0 3px 16px; font-weight: 600;">${escHtml(BANK.accountNumber)}</td></tr>
      </table>

      <p>Please use <strong>${escHtml(invoiceNumber)}</strong> as your payment reference.</p>

      <p>Do not hesitate to reach out if you have any questions.</p>

      <p>Thank you.</p>

      <p style="margin-top: 32px;">
        Best regards,<br>
        <strong>${STUDIO.name}</strong><br>
        <span style="color: #555; font-size: 13px;">${STUDIO.name} (${STUDIO.regNo})</span>
      </p>

      <hr style="border: none; border-top: 1px solid #eee; margin: 32px 0;">
      <p style="font-size: 11px; color: #aaa;">This is an automatically generated invoice email.</p>
    </div>
  `;

  const mailOptions = {
    from: `"${STUDIO.name}" <${process.env.GMAIL_USER}>`,
    to,
    cc: cc || undefined,
    subject,
    html,
    attachments: [
      {
        filename: `Invoice_${invoiceNumber}.pdf`,
        content: fs.readFileSync(pdfPath),
        contentType: 'application/pdf',
      },
    ],
  };

  const info = await getTransporter().sendMail(mailOptions);
  return info.messageId;
}

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
