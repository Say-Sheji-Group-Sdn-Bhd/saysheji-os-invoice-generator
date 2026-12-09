# Troubleshooting

Run the doctor first. It tells you which stage is failing without printing any secret:

```
node scripts/verify-setup.mjs            # runs every check
node scripts/verify-setup.mjs --auth     # just the credentials
node scripts/verify-setup.mjs --base     # just Base access
node scripts/verify-setup.mjs --schema   # just the tables and fields
```

## Lark / Feishu error codes

| Code | Meaning | Fix |
|---|---|---|
| `91403`, `1254302`, `1254045` | Permission denied on the Base. | Your app is not a collaborator on the Base, or it is but the app version was never **released**. Add the app in the Base's Share panel with Edit rights (`docs/setup-base-access.md`), and release a version in the console (`docs/setup-lark-app.md`, Step 5). |
| `1254005` / not found | Wrong Base token, or the Base is a Wiki. | Check `LARK_BASE_TOKEN` is the part after `/base/` in the URL. If your URL says `/wiki/` instead of `/base/`, create the Base in My Space instead (`docs/setup-base-access.md`). |
| `99991663`, `99991661`, or an auth failure | App ID / App Secret wrong, or `LARK_DOMAIN` wrong. | Re check `LARK_APP_ID` and `LARK_APP_SECRET`. If your account is on mainland Feishu, set `LARK_DOMAIN=https://open.feishu.cn`. |
| `99992402` (field validation failed) | The schema does not match what the app expects. | Re run `node scripts/setup-lark-base.mjs`. It is safe to re run: it fills in only what is missing. Then `node scripts/verify-setup.mjs --schema`. |
| `1254045` on upload / attachment step | Missing the file upload scope. | Add `drive:drive` in the console's Permissions page, then **release** a new version. |
| `91403` only on the notification step | Missing the messaging scope. | Add `im:message:send_as_bot`, release again. Or skip the notification (it is optional). |

Whenever you change scopes, you have to **release a new version** for the change to take effect. This is the single most common reason a fix "does not work".

## The app stays in demo mode after I filled in `.env`

* Restart the server. `.env` is read once at startup.
* Run `node scripts/verify-setup.mjs --auth --base --schema`. All three must PASS. Live mode needs all six `LARK_*` values present and valid: `LARK_APP_ID`, `LARK_APP_SECRET`, `LARK_BASE_TOKEN`, and the three `LARK_TABLE_*` ids.
* The three `LARK_TABLE_*` ids are written for you by `node scripts/setup-lark-base.mjs --write-env`. If they are blank, run that.

## The dropdowns are empty / an invoice number repeats

* This means reads are not reaching the Base. Run `node scripts/verify-setup.mjs --base --schema`.
* If you have more than 20 clients or invoices and something still looks truncated, make sure you are on the current code: the app pages through all records, so this should not happen.

## My admin has to approve app releases and I am stuck

Some organizations require an administrator to approve every app version before it goes live. If that is your workspace and you are not an admin, you cannot finish the Lark setup by yourself: ask your admin to approve the release, or use a personal Lark/Feishu account where you are your own admin. Demo mode works with no account at all in the meantime.

## Puppeteer / Chromium problems

* First `npm install` downloads a Chromium build (about 170 MB). If it failed, run `npm install` again on a stable connection.
* On Linux you may need system libraries for headless Chromium. The error message names the missing library; install it with your package manager.
* If you deliberately skipped the Chromium download (`PUPPETEER_SKIP_DOWNLOAD=1`), PDF generation will fail until Chromium is available. Remove that variable and reinstall.

## Port 3010 is already in use

Another process is on that port. Either stop it, or set a different port in `.env`, for example `PORT=3020`, and restart.

## Email

* **"not configured" (501):** `GMAIL_USER` or `GMAIL_APP_PASSWORD` is missing. See `docs/setup-gmail.md`.
* **"refusing to send" (403):** the recipient is not on `DEMO_EMAIL_ALLOWLIST`. Add the address (use your own), restart, try again.
* **auth error from Gmail:** the app password is wrong, or 2 Step Verification is off. Make a fresh app password.
