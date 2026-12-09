# Create your Base and give the app access

Your app can talk to Lark now, but it cannot see any data until you (1) create a Base for it and (2) add the app as a collaborator on that Base. This is the step where most "permission denied" problems come from, so it is worth doing carefully. About 3 minutes.

## 1. Create an empty Base

1. Open Lark/Feishu and go to your **own space** (My Space / Workspace, wherever you keep personal docs).
2. Create a new **Base** (also called Bitable). Give it any name, for example "Invoicing".
3. Leave it empty. The provisioning script builds the tables for you in a later step, so you do **not** need to add any tables or fields by hand.

> **Create it in My Space, not inside a Wiki.** A Base in your normal space has a URL like
> `https://…larksuite.com/base/XXXXXXXXXXXXXXXX`.
> A Base created inside a Wiki has a `/wiki/` URL instead, which needs an extra unwrapping step and trips people up. If your Base URL says `/wiki/`, move the Base into My Space, or create a fresh one there.

## 2. Copy the Base token from the URL

Open the Base and look at the browser address bar. The part right after `/base/` is your **Base token** (also called the app token):

```
https://your-org.larksuite.com/base/<YOUR_BASE_TOKEN>
                                     └──── copy this ────┘
```

Put it in `.env` (paste your real token in place of the placeholder):

```
LARK_BASE_TOKEN=<YOUR_BASE_TOKEN>
```

The Base token is a document identifier. It is useless to anyone without your App Secret, so it is fine to keep in `.env`.

## 3. Add your app as a collaborator

This is the part people miss. Creating the Base is not enough: the app is a separate identity and has to be **invited** to the Base.

1. In the open Base, click **Share** (top right).
2. In the people/collaborator search box, search for your **app by name** (the name you gave it in `docs/setup-lark-app.md`).
   * If your app does not appear in the search, it usually means the app version has not been **released** yet. Go back to the developer console and release it (Step 5 of the app setup), then try again.
3. Add the app with **Edit** (or **Full access**) permission. Read only is not enough: the app has to create tables and write invoice records.

## 4. Verify the app can read the Base

From the project folder, run:

```
node scripts/verify-setup.mjs --base
```

* **PASS** means the grant worked and the app can see your Base. Continue to provisioning.
* **FAIL** with a permission code (`91403` / `1254302`) means the app is not a collaborator yet, or the app version is not released. Re-check Step 3 above and the release step, then run it again.

## Next

Continue to provisioning: run `node scripts/setup-lark-base.mjs --write-env` (this builds the three tables), or let the guided skill do it. Then `docs/setup-automation.md` for the optional phone notification.
