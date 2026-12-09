# Optional: get a phone notification when an invoice is ready

This is optional. Skip it and everything else still works. If you set it up, your Lark/Feishu app pings your phone the moment an invoice PDF is generated and attached.

## The one idea that makes this work

The invoice generator writes each invoice to your Base in **two steps**: it creates the record first (no attachment), then updates the same record to add the PDF. That second write flips the **Sales Invoice Attachment** field from empty to filled. Your automation watches for exactly that change and fires the notification.

There is a catch that trips almost everyone up:

> **This app writes to your Base through the API, not by typing in cells.** Some automations only react to changes a human makes by hand and quietly ignore changes made through the API. If yours is like that, it will never fire, and nothing will look broken, you just get no ping. So after you build the automation, you **must** test it with a real generated invoice (below). If the test is silent, use the scripted path in the appendix, which is built specifically to watch API writes.

## Path A: build it in the Base UI (start here)

1. Open your Base and find **Automations** (often a toolbar button, or under the **`···`** / more menu, sometimes labelled **Workflows**).
2. Create a new automation.
3. **Trigger:** choose "when a record meets a condition" (or "when a record is updated") on the **Invoices** table, with the condition **Sales Invoice Attachment is not empty**.
4. **Action:** choose "send a Lark/Feishu message", set the recipient to **yourself**, and write a short message, for example: `An invoice PDF is ready.`
5. Turn the automation **on**.

Then run the test in the last section. If the ping arrives, you are done. If it does not, go to Path B.

## Path B (appendix): create it through the API

This path is more involved but is the one proven to fire on this app's API writes. It is for people comfortable with the Lark Base workflow API. The key is a single trigger setting, `trigger_control_list: ["openAPIBatchUpdate"]`, which is what tells the automation to react to API writes.

The workflow definition looks like this (two steps: a trigger, then a message action):

```jsonc
{
  "title": "Invoice PDF Ready Notification",
  "steps": [
    {
      "id": "step_trigger",
      "type": "SetRecordTrigger",
      "title": "When the attachment is filled",
      "next": "step_notify",
      "children": { "links": [] },
      "data": {
        "table_name": "Invoices",
        "field_watch_info": [
          { "field_name": "Sales Invoice Attachment", "operator": "isNotEmpty", "value": [] }
        ],
        "trigger_control_list": ["openAPIBatchUpdate"]   // this is what makes it fire on API writes
      }
    },
    {
      "id": "step_notify",
      "type": "LarkMessageAction",
      "title": "Notify me",
      "children": { "links": [] },
      "data": {
        "send_to_everyone": false,
        "receiver": [
          { "value_type": "user", "value": { "id": "<YOUR_OPEN_ID>" } }
        ],
        "title":   [{ "value_type": "text", "value": "Invoice ready" }],
        "content": [{ "value_type": "text", "value": "An invoice PDF is ready to send." }]
      }
    }
  ]
}
```

Two things you have to supply yourself:

* **`<YOUR_OPEN_ID>`**: the recipient has to be a specific user id (an `ou_...` value), not an email. You can resolve your own open_id from your email with the Contacts API (`contact/v3/users/batch_get_id`), which needs a contacts scope on your app.
* If you want the message to include the invoice number or amount, reference those fields by their **field id** (not name), in the form `$.step_trigger.<field_id>`. Fetch the field ids from `bitable/v1/apps/{base}/tables/{invoices_table}/fields`.

New workflows are created **disabled**. After creating, enable it (the workflow-enable call, or the toggle in the Base UI).

## Test it (do this either way)

1. Make sure the server is in live mode (see the main README).
2. Generate one invoice.
3. Watch your phone. A Lark/Feishu notification should arrive within a few seconds.

If nothing arrives:

* Confirm the automation is **enabled**.
* Confirm the trigger watches **Sales Invoice Attachment**, condition **is not empty**, on the **Invoices** table.
* If you built it in the UI (Path A) and it stays silent, that automation is almost certainly ignoring API writes. Switch to Path B.

The server itself cannot see whether the notification was delivered (delivery happens entirely inside Lark), so this last check is something only you can confirm on your own device.

> If you are doing this with Claude Code (the guided setup), you do not have to figure the fix out alone. Tell it "the notification did not arrive." It can re read the trigger's settings, tell you whether the automation is watching API writes, and, if you want, build the Path B version for you. This step is the one part of the setup that depends on your phone, so an extra pair of eyes (yours on the ping, the AI on the config) is the fastest way through it.
