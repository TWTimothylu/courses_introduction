# 2027 一月限定體驗活動（合作活動，QR code 落地頁）

- 介紹頁：https://www.creativstacks.info/events/2027-01-trial/
- 報名頁：https://www.creativstacks.info/events/2027-01-trial/register.html
- **網址已印在文宣 QR code 上，不可更改資料夾名稱。**
- 不公開入口：頁面 noindex、不進 sitemap、官網任何頁面都不連到這裡（scripts/test-site.mjs 會檢查）。
- 不加 LINE（合作活動）。家長聯絡管道為 Email（回覆確認信即寄到 teacher_lu）。

## 檔案
- index.html：活動介紹（內容待填，目前顯示「即將公布」）。
- register.html / register.js：報名表。config.js 的 endpoint 留空時顯示「報名即將開放」且不送出資料。
- event.css：由 dist/trial.css 複製而來，檔尾加上介紹頁樣式。
- backend/：Apps Script 原始碼（不會發布到網站；build-site 只複製本資料夾第一層的 html/css/js）。

## 開放報名步驟（需用 teacher_lu@creativstacks.info 操作）
1. 到 https://script.google.com 新增專案，命名「2027一月活動報名」。
2. 把 backend/Code.gs、Recaptcha.gs 的內容各建一個檔案貼上；專案設定勾選「在編輯器中顯示 appsscript.json」，貼上 backend/appsscript.json。
3. 專案設定 → 指令碼屬性，新增 `RECAPTCHA_SECRET_KEY`，值與體驗課 Apps Script 專案的同名屬性相同（從那邊複製，不要寫進程式或文件）。
4. 編輯器選函式 `setup` → 執行 → 授權。執行記錄會印出自動建立的「報名管理表」網址。
5. 部署 → 新增部署作業 → 網頁應用程式；執行身分「我」、存取權「所有人」。複製 .../exec 網址。
6. 把網址貼到 config.js 的 endpoint，commit + push，報名即開放。
7. 驗證：開 `<exec網址>?action=status` 應回 `{"ok":true,...,"ready":true}`。

## 之後要改內容
- 活動介紹：直接改 index.html。
- 確認信裡的日期／時間／地點：改 Code.gs 頂端 EVENT，然後「管理部署作業 → 編輯 → 新版本」（網址不變）。
- 場次：家長在報名頁自己選。config.js 的 sessions（name）與 Code.gs 的 SESSIONS 要同步改；Code.gs 另有 capacity（每場名額，預設 16），額滿會擋下報名。試算表「聯絡進度」填「取消」的報名不佔名額。
- 活動前通知信：目前未自動寄送，屆時從報名管理表的 Email 欄另外寄送（或再加批次寄信功能）。

## 認識課程的組裝動畫（robot-build.js）

- 模型原檔在 `model/`（Studio 2.0 的 `robot.io`、匯出的 `robot.ldr`、完成圖 `robot.png`），不會發布到網站。
- 改了模型後重新產生 `robot-model.js`（需要本機裝好 Studio 2.0，並在任一資料夾 `npm i meshoptimizer` 供減面用）：
  `MESHOPT_DIR=<裝 meshoptimizer 的資料夾> LDRAW_RATIO=0.5 LDRAW_ERR=0.004 LDRAW_MIN_EDGE=1e9 node scripts/bake-ldraw.mjs events/2027-01-trial/model/robot.ldr events/2027-01-trial/robot-model.js`
  然後把 `robot-build.js` 裡 `robot-model.js?v=` 的版本號改掉。
- 這一區有一半出現在畫面上時自動播放，整段 7 秒（組好 11 步約 3 秒，接著原地轉一圈、繞一圈再開回來），不鎖捲動；每次載入都會播，播完可按「再看一次」。
- 系統開「減少動態效果」或不支援 WebGL 時，顯示 `dist/assets/event-robot-720.webp` 完成圖。
