# Build Your Invoice Generator

A small, real invoice generator you can stand up on your own [Lark](https://www.larksuite.com/) or [Feishu](https://www.feishu.cn/) Base. Pick a client and project, add line items, click generate: the app renders an A4 PDF, writes the invoice to your Base, uploads the PDF as an attachment, and (optionally) pings your phone and emails the client.

It runs with **zero setup in demo mode**, so you can see the whole thing work in about three minutes before creating any account. Then, when you are ready, it walks you through wiring it to your own Base with your own credentials.

It ships with fictional sample data (Northlight Studio, Aurora Events Sdn Bhd, a made up bank account) so it runs the moment you clone it. Swap in your own studio, bank, and client details in `src/fixtures.js`, wire it to your own Base, and it is a real invoice generator you can put to work.

## Two ways to set it up

### Guided, with Claude Code

If you use [Claude Code](https://www.anthropic.com/claude-code), it can walk you from clone to working setup, one verified step at a time:

```
git clone <this-repo-url> && cd build-your-invoice-generator
```

Then open Claude Code in that folder and say: **"build my invoice generator"**. It takes it from there (and never asks you to paste a secret into the chat).

### Manual

Prefer to click through it yourself? Follow these, in order:

1. **Run the demo** (below) to see it work with no account.
2. `docs/setup-lark-app.md`: create a Lark/Feishu app, get an App ID and Secret.
3. `docs/setup-base-access.md`: create an empty Base and grant the app access.
4. `node scripts/setup-lark-base.mjs --write-env`: build the three tables and seed data.
5. `docs/setup-automation.md`: optional phone notification when an invoice is ready.
6. `docs/setup-gmail.md`: optional email sending.

Check your progress at any point with `node scripts/verify-setup.mjs` (it prints PASS/FAIL and never reveals a secret). Stuck? `docs/troubleshooting.md`.

## Run the demo

Requires **Node 18 or newer**.

```
npm install
npm start
```

Open **http://localhost:3010**. With no `LARK_*` or `GMAIL_*` values set, the app runs in **demo/stub mode**: client, project, and invoice data lives in an in memory store seeded with the fixture (Aurora Events Sdn Bhd, project PC0042, last invoice INV-2026-0041). The whole UI, PDF generation, and live progress log work with zero credentials. A banner tells you it is demo mode. Once you fill in real credentials, the same code paths hit the real API with no code changes.

> **First install downloads Chromium** (about 170 MB), which Puppeteer uses to render the PDF. If you cannot download it, or already have a Chromium you want to point at, set `PUPPETEER_SKIP_DOWNLOAD=1` before `npm install`, but note that PDF generation needs a working Chromium to run.

## Configuration

Copy `.env.example` to `.env` and fill values in as each step tells you to. The docs above explain where each one comes from.

* `LARK_APP_ID`, `LARK_APP_SECRET`: your app's credentials. The secret is a password; keep it only in `.env`.
* `LARK_BASE_TOKEN`, `LARK_TABLE_CLIENTS`, `LARK_TABLE_PROJECTS`, `LARK_TABLE_INVOICES`: your Base and its tables. The table ids are written for you by the provisioning script.
* `LARK_DOMAIN`: `https://open.larksuite.com` for Lark International (default), or `https://open.feishu.cn` for mainland Feishu.
* `GMAIL_USER`, `GMAIL_APP_PASSWORD`: optional, for email sending.
* `DEMO_EMAIL_ALLOWLIST`: a comma separated list of the only addresses email may be sent to. Any recipient (To or CC) not on the list makes the server refuse the whole send, so a demo can never email a real client by accident. **Empty means every send is refused** (the safe default).
* `PORT`: defaults to 3010.

`.env` is git ignored. Secrets never get committed.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Run the server. |
| `node scripts/setup-lark-base.mjs --write-env` | Build the three tables + seed rows in your Base, and save the table ids into `.env`. Safe to re run. |
| `node scripts/verify-setup.mjs` | Read only doctor. Reports how far your setup has got, without printing any secret. |
| `npm run reset` | Delete generated invoices + PDFs, keeping the permanent seed so numbering rewinds. Handy between demo runs. |

## The schema it builds

Three linked tables: **Clients**, **Projects**, **Invoices**. Projects link to a Client; Invoices link to both a Client and a Project. Invoices carry the PDF as an attachment and a Status (Generated / Sent). The provisioning script creates all of this for you; the exact field list is in `scripts/setup-lark-base.mjs`.

## Why the invoice is written twice

When you generate an invoice, the app **creates** the record (no attachment), then **updates** it to add the PDF. That second write flips the attachment field from empty to filled, which is the exact transition a Base automation watches to send a notification. A single "create with the attachment already attached" call would never produce that transition, so the two write flow is deliberate. `docs/setup-automation.md` explains how to hook a notification onto it.

## Project layout

```
invoice.js              server (plain Node http, no framework)
src/
  ui.js                 the form page (dark app design)
  template.js           invoice HTML that becomes the PDF (print light A4)
  pdf.js                Puppeteer HTML to PDF
  lark.js               Lark Base + Drive API calls, gated by isLarkConfigured()
  demoStore.js          in memory stand in for the Base (demo mode)
  mailer.js             Gmail send (Nodemailer)
  fixtures.js           the fictional studio / client / bank data: edit this to make it yours
design/                 the locked visual reference
docs/                   the click by click setup walkthroughs
scripts/                setup-lark-base.mjs, verify-setup.mjs, reset-demo.mjs
invoice-generator-guide/ the Claude Code skill that runs the guided setup
```

## License

[MIT](LICENSE). All five dependencies are permissive licensed.

---

Built by Saysheji as an open template for learning how a small tool, a database backend, and an automation fit together. If you found this through the video, welcome.
