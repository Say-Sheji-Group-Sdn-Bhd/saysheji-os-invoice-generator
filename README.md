# 发票生成器 · Invoice Generator
**选客户、选项目、填项目明细，按一下就出一张 A4 PDF 发票，存进你自己的 Lark Base。**
**Pick a client and a project, add line items, click once: an A4 PDF invoice, saved into your own Lark Base.**

> Saysheji OS · saysheji-os-invoice-generator

## 中文

### 它帮你做什么
- 在自己电脑上开一个发票页面，几下就做好一张整齐的 A4 PDF 发票。
- 发票自动写进你自己的 Lark（或飞书）Base，PDF 当附件挂上去，客户、项目、发票三张表连在一起。
- 可选：发票做好时手机收到通知；也可以用 Gmail 直接把发票寄给客户。
- 不用开任何账号就能先玩示范版，大约三分钟看到整个流程跑通，再决定要不要接上你的 Base。
- 你的公司名、银行资料、客户资料改在 `src/fixtures.js`，就变成你自己的发票工具。

### 适合谁 / 不适合谁
适合：已经用 Lark 或飞书、想要一个自己掌控的简单发票工具的小公司老板。
不适合：需要完整会计系统、税务申报或多币种账务的人；不想碰任何电脑设置、完全不想在浏览器点几下的人。

### 装之前要有
- Claude Code（走引导安装的话）。
- Node.js 18 或更新版本，加上 `git`。
- 第一次 `npm install` 会下载大约 170 MB 的 Chromium，用来生成 PDF。
- 接正式版时：一个免费的 Lark 或飞书账号，还有大约 10 分钟你要自己在浏览器点的步骤。
- 可选：一个开了两步验证的 Gmail，用来寄发票。

### 怎么装
最简单：打开 Boss PA 训练网站 bosspa.saysheji.my 的「安装」页，复制那段 prompt 贴进 Claude Code。

这个不是 `npx skills add` 装的。它是一个程序，下载到你电脑上，再在那个文件夹里打开 Claude Code：

```bash
git clone https://github.com/Say-Sheji-Group-Sdn-Bhd/saysheji-os-invoice-generator.git && cd saysheji-os-invoice-generator
```

文件夹里自带一个引导 skill `invoice-generator-guide`，Claude Code 在这个文件夹里会自己读到它，不用另外安装。

### 装好之后怎么开始
在这个文件夹里打开 Claude Code，说：**"build my invoice generator"**。

它会先检查你的电脑，然后问你：先看示范版，还是直接接上你的 Base。示范版大约 2 分钟，完整接上 Lark 大约 20 到 40 分钟。中途停下也没关系，下次再说同一句，它会从你停的地方接着做。

### 它不会做的事
- 永远不会叫你把 App Secret 或 Gmail 应用密码贴进对话，这些只由你自己贴进 `.env`。
- 不会把 `.env` 读进对话，也不会把它提交上 git。
- 每一步都用检查脚本验证，不靠你一句「好了」。
- 寄信有白名单：不在名单里的收件人，整封信都不寄；名单空着就什么都不寄。
- 资料存在你自己的 Lark 账号里，不经过 Saysheji。

技术细节看 `invoice-generator-guide/SKILL.md` · Technical detail: `invoice-generator-guide/SKILL.md`

### 更新
这个程序不在 boss-pa-update 的范围里（boss-pa-update 只管 `npx skills` 装的 skill）。要更新，在程序文件夹里跑 `git pull`，或请 Claude Code 帮你拉最新版。

## English

### What it does for you
- A simple invoice page on your own computer turns a few clicks into a clean A4 PDF invoice.
- Each invoice is written into your own Lark (or Feishu) Base with the PDF attached, across three linked tables: clients, projects, invoices.
- Optional: a phone notification when an invoice is ready, and Gmail sending straight to the client.
- A demo runs with no account at all, so you can see the whole flow work in about three minutes before you connect anything.
- Put your company name, bank details and clients in `src/fixtures.js` and it becomes your own invoice tool.

### Who it is for
For: small business owners already on Lark or Feishu who want a simple invoice tool they control.
Not for: anyone who needs full accounting, tax filing or multi currency books; anyone unwilling to do a few minutes of clicking in a browser.

### Before you install
- Claude Code (for the guided setup).
- Node.js 18 or newer, and `git`.
- The first `npm install` downloads a Chromium build (about 170 MB) that renders the PDF.
- For the live version: a free Lark or Feishu account, and about 10 minutes of browser clicks only you can do.
- Optional: a Gmail account with 2 Step Verification, for emailing invoices.

### Install
Simplest: open the Install page on the Boss PA training site bosspa.saysheji.my, copy the prompt and paste it into Claude Code.

This one is not installed with `npx skills add`. It is a program you download, then open Claude Code inside its folder:

```bash
git clone https://github.com/Say-Sheji-Group-Sdn-Bhd/saysheji-os-invoice-generator.git && cd saysheji-os-invoice-generator
```

The folder carries its own guide skill, `invoice-generator-guide`, which Claude Code picks up when it runs in that folder. Nothing else to install.

### Start using it
Open Claude Code in that folder and say: **"build my invoice generator"**.

It checks your machine, then asks: demo first, or straight to your own Base? The demo takes about 2 minutes; full Lark wiring about 20 to 40 minutes. Stop whenever you like: say the same sentence again later and it picks up where you left off.

### What it never does
- It never asks you to paste your App Secret or Gmail app password into the chat. You put those into `.env` yourself.
- It never reads `.env` into the conversation and never commits it to git.
- It checks every step with a verify script instead of taking "it worked" on trust.
- Email has an allowlist: if any recipient is not on it, the whole send is refused, and an empty list refuses every send.
- Your data lives in your own Lark account, not with Saysheji.

### Updates
This program is outside boss-pa-update, which only covers skills installed with `npx skills`. To update, run `git pull` in the program's folder, or ask Claude Code to pull the latest version for you.

---
MIT License. Derived from an MIT-licensed original; see LICENSE. © 2026 Say Sheji Group Sdn Bhd for the changes.
Saysheji · 说清楚，做到底。
