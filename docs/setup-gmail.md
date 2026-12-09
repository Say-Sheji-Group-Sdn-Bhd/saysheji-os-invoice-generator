# Optional: send the invoice by email

This is optional. Without it, the app still generates PDFs and writes to your Base; the email button just returns a clear "not configured" message. If you set it up, you can email the generated PDF from a Gmail account.

Gmail does not let apps log in with your normal password. You need a **16 character app password**, which requires 2 Step Verification to be on. About 5 minutes.

## 1. Turn on 2 Step Verification

1. Go to your Google Account: https://myaccount.google.com/security
2. Under **How you sign in to Google**, turn on **2 Step Verification** if it is not already on. Follow the prompts (you will confirm with your phone).

App passwords are only available once 2 Step Verification is on.

## 2. Create an app password

1. Go to https://myaccount.google.com/apppasswords (or search "App passwords" in your Google Account).
2. Give it a name, for example "Invoice Generator".
3. Google shows you a **16 character password** in four groups of four, like `abcd efgh ijkl mnop`.
4. Copy it. You will not be able to see it again after you close the dialog.

## 3. Put it in `.env`

```
GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=abcdefghijklmnop
```

* `GMAIL_USER` is your normal Gmail address.
* `GMAIL_APP_PASSWORD` is the 16 character app password. You can keep or remove the spaces, both work; the example above has them removed.

The app password is a credential. Keep it in `.env` (which is git ignored) and never paste it into a chat or a commit. If it leaks, delete it from the App passwords page and make a new one.

## 4. Set who the demo is allowed to email

This app has a hard safety rule: it will only send to addresses on an allowlist, so a demo can never accidentally email a real client. Set it to **your own address** while testing:

```
DEMO_EMAIL_ALLOWLIST=you@gmail.com
```

You can list several addresses separated by commas. Any recipient (To or CC) that is not on the list makes the whole send get refused by the server, no matter what the form says. An **empty** allowlist means every send is refused, which is the safe default.

## 5. Test it

1. Restart the server so it picks up the new `.env` values.
2. Generate an invoice.
3. Use the email button to send it **to your own address** (the one on the allowlist).
4. Check your inbox.

If it refuses to send, the recipient is probably not on `DEMO_EMAIL_ALLOWLIST`. If it errors, re check `GMAIL_USER` and `GMAIL_APP_PASSWORD`. See `docs/troubleshooting.md`.
