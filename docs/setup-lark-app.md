# Create your Lark (or Feishu) app

This gives you a **App ID** and **App Secret**, the credentials the invoice generator uses to talk to your own Lark Base. You do this once. It takes about 5 minutes.

> Lark International and mainland Feishu are the same product on two hosts. Pick the one your account lives on:
> * Lark (international): [open.larksuite.com](https://open.larksuite.com) → keep `LARK_DOMAIN=https://open.larksuite.com`
> * Feishu (mainland China): [open.feishu.cn](https://open.feishu.cn) → set `LARK_DOMAIN=https://open.feishu.cn` in your `.env`

## 1. Open the developer console

Go to the **Developer Console** and sign in with your normal Lark/Feishu account:

* Lark: https://open.larksuite.com
* Feishu: https://open.feishu.cn

## 2. Create a custom app

1. Click **Create App** (or **Create Custom App**).
2. Choose **Custom App** (built for your own workspace, not the app marketplace).
3. Give it a name (for example, "Invoice Generator") and any icon. Description is optional.
4. Create it.

## 3. Copy the App ID and App Secret

On the app's **Credentials & Basic Info** page you will see:

* **App ID**, looking like `cli_XXXXXXXXXXXXXXXX`
* **App Secret**, a long random string

You will need both. The App ID is a low sensitivity identifier. The **App Secret is a password**: treat it like one. You will paste it into your local `.env` file yourself, and it never leaves your machine.

## 4. Add permissions (scopes)

Open the **Permissions & Scopes** page and add the scopes below. Use the search box on that page to find each one by name.

| Scope | Why the app needs it |
|---|---|
| `bitable:app` | Read and write your Base: create the tables, read the client/project dropdowns, write invoice records. |
| `drive:drive` | Upload the generated PDF and attach it to the invoice record. |
| `im:message:send_as_bot` | Only if you set up the phone notification automation later (Step 6). Lets the notification be sent. Skip it if you do not want notifications. |

> **Scope names can differ slightly between Lark and Feishu, and Lark occasionally renames them.** The three above are what the app functionally needs (Base access, file upload, and messaging for the optional notification). If a later step returns a permission error (Lark code `91403` or `1254302`), come back here, search for the capability named in the error, add it, and **release a new version** (Step 5). `docs/troubleshooting.md` maps each error code to the scope it wants.

## 5. Release a version (this is the step people forget)

A custom app does nothing until a version is **released**. On the **Version Management & Release** (or **App Release**) page:

1. Create a version (any version number is fine).
2. Submit it. If your workspace requires admin approval, an admin has to approve it before it goes live. If that is you, approve it. If not, you are waiting on your admin (see `docs/troubleshooting.md`).
3. Wait until the version shows as **enabled / released**.

Any time you change scopes, you have to release **again** for the change to take effect.

## 6. Put the credentials in `.env`

In the project folder, copy `.env.example` to `.env` if you have not already, then fill in:

```
LARK_APP_ID=cli_your_app_id_here
LARK_APP_SECRET=your_app_secret_here
```

Leave the rest for now. `.env` is git ignored, so these never get committed.

**Never paste your App Secret into a chat, a commit, or anywhere public.** If you ever do by accident, go back to the console and regenerate it.

## Next

Continue to `docs/setup-base-access.md` to create the Base and give this app access to it.
