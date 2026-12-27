# 工作日誌與交接

給接手的人或 AI 助理（GPT／Codex／Claude）看。最新的紀錄放最上面；每筆寫清楚做了什麼、怎麼驗證、還沒做什麼。細部規格仍以 [網站設計規格](site-design-spec.md) 為準，本檔只記錄每次工作的經過與交接重點。

---

## 2026-12-27｜全站提示：App 內建瀏覽器改用預設瀏覽器開啟（Claude，2026-12-27 發布）
- 起因：使用者回報 LINE 內建瀏覽器無法正常看機器人動畫（實際原因尚未查明）。依使用者要求，從任何一頁進站都提示改用預設瀏覽器；提示不放圖片。
- dist/assets/open-in-browser.js 由 scripts/build-site.mjs 加到所有公開頁面（含營隊、活動頁；轉址頁除外），新頁面自動套用；test-site 會檢查。改檔案時記得換 build-site 內的版本號。
- LINE 用網址參數 openExternalBrowser=1；Android 其他 App 用 intent://；iOS 的 Facebook／Instagram 等顯示步驟與複製連結。按「留在這裡繼續看」後以 sessionStorage 記住，同次瀏覽不再提示。
- 驗證：部署流程的測試全部通過；以模擬 UA 檢查 15 頁與各 App 分支。未完成：真機上「跳到外部瀏覽器」待使用者實測。

## 2026-12-27｜兩個課程頁加入樂高機器人組裝動畫（Claude，2026-12-27 發布）
- 樂高機器人班（prime）與樂高機器人 Python 班（robot-python）在「學習內容」與「課堂現場」之間加 #robot-demo 區塊，沿用 1/10 活動頁的動畫。原本的「課程頁機器人動畫.patch」找不到，依使用者指示重做，預覽確認後上線。
- 區塊由 scripts/build-course-pages.mjs 產生（robotText 決定哪些課有、說明文字）；檔案在 dist/assets/robot-build/。robot-build.js、robot-model.js 是活動頁檔案的複本（主站頁面不可連到 events/），之後若改動畫，兩邊要一起更新並換版本號。活動頁未改。
- 驗證：部署流程的測試全部通過；prime 以 1280px、robot-python 以 375px 確認動畫播完、無水平溢出。

## 2026-12-25｜1/10 活動頁地點改為地址為主、店名為輔（Claude，網頁 2026-12-25 發布）
- 依使用者要求，介紹頁三處（主視覺、活動資訊、頁尾）與報名頁摘要改為先寫「台北市萬華區東園街 68-4 號」，店名「家吶子台式居酒屋」為輔；「場地協力：家吶子台式居酒屋」是署名，不動。event.css 版本 20261225a（兩頁同步）。
- 驗證：build-site、test-site、test-seo 通過；1280px 與 375px 截圖確認。
- 確認信：backend/Code.gs 的 EVENT.place 也改為地址在前，2026-12-25 以 teacher_lu 重新登入 clasp 後部署 @4（exec 網址不變），status 回 ready:true。未實際寄測試信。

## 2026-12-18｜1/10 活動頁「認識課程」樂高機器人組裝動畫（Claude，2026-12-18 發布）
- 使用者用 Studio 2.0 畫好 26 零件、11 步的 SPIKE 小車（原檔在 events/2027-01-trial/model/）。scripts/bake-ldraw.mjs 讀本機 Studio 的 LDraw 零件庫、用 meshoptimizer 減面，烘成 robot-model.js（gzip 約 270 KB，接近該區才載入）；robot-build.js 自寫 WebGL 繪製，不用外部套件。
- 流程：往下滑逐步組裝（可倒退）→ 原地轉一圈 → 開出去繞一大圈（鏡頭拉遠拉高）→ 開回原位，共 6 秒，期間鎖捲動、可按「跳過動畫」→ 收回捲動區（位置不跳）。原本用 localStorage 只播一次，同日依使用者要求改成每次載入都重播（載入時已在該區下方則直接收起、不鎖捲動）。減少動態／無 WebGL 顯示 dist/assets/event-robot-720.webp。
- 驗證：build-site、test-site、test-seo 通過；1280px 與 375px 逐格截圖確認組裝、繞圈、完成畫面，無水平溢出、無主控台錯誤。
- Studio 橡膠色以 10000＋色號表示（10322），烘焙時已換算。
- 同日再改：不再跟著捲動組裝、也不鎖捲動。區塊出現一半時自動播放，整段 7 秒（組裝 3 秒＋轉圈繞圈約 4 秒），播完顯示「再看一次」；拿掉跳過按鈕與拉長的捲動區。

## 2026-12-17（下午）｜1/10 活動頁改版（Claude，2026-12-18 發布）
- 套用雲端 Claude 與使用者做的 event-page-2027-01-10 patch（文案、主視覺輪播 event.js），再依使用者要求以資訊設計重排整頁；使用者指示先不要推上線。
- 新順序（家長掃碼後的問題順序）：主視覺＋重點三項（日期／對象／地點）→ 活動資訊（單一卡片：場次表＋地點、費用、家長、攜帶、主辦，標籤欄共用 22% 對齊）→ 活動流程 01–03 → 認識課程（＋號圖解、4 種能力、現場優惠）→ 常見問題（陪同、攜帶已移入活動資訊）→ 報名。文案未改寫，只重組。
- 修正：輪播快速連點會被平滑捲動重設（加 target＋900ms 保護）；標題「思考力」「（星期日）上午」用 .nowrap 避免孤字；CSS 版本 20261217d、JS 20261217c。
- 驗證：build-site、test-site 通過；1280px 與 375px 無水平溢出，報名頁不受影響。
- 待確認（照交接）：場次時間、家吶子「場地協力」寫法與地址；報名頁場次與 Apps Script 後台尚未建立。

---

- 加官方 LINE（https://lin.ee/7FoFpdM）：常見問題「還有其他問題」改為加 LINE 問老師；報名成功視窗註明「送出表單就完成報名，不需另外加 LINE」，下方附加 LINE 邀請。event.css 版本 20261217e（兩頁同步）。

- 報名頁依活動重整（2026-12-18）：標題改 1/10 玩樂高體驗活動；左欄加日期/場次/地點/名額摘要；年級限國小 1–6；場次依年級自動安排（1–3 第一場、4–6 第二場），不用選；後台 SESSIONS 加 capacity 16，額滿擋下（聯絡進度含「取消」不佔名額）；確認信帶日期、地點、場次。build-site 改為清空 _site 內容而非刪資料夾（Windows 資料夾被占用時 EBUSY）。

- 場次改為家長自選（使用者要求）：報名表第一段「01 選擇場次」兩張場次卡；選年級時若還沒選場次會先勾建議場次，選到不同年級的場次只提醒不擋。後台只驗場次名稱與名額，不再依年級分。

- 後台已建立（2026-12-18，teacher_lu）：Apps Script「1/10 玩樂高體驗活動報名後台」scriptId 1ThIk5CQslzj1wfy8NYFuNUFFKV27AqzdD3N5fMoF3SQ-j0fvEmjKTKwL（backend/.clasp.json），部署 @1 的 exec 已填入 config.js；使用者已設 RECAPTCHA_SECRET_KEY 並執行 setup，status 回 ready:true。注意：clasp create-script 會用預設值覆蓋 appsscript.json，需從 git 還原再 push。reCAPTCHA 只接受 creativstacks.info 網域，本機無法完成送出測試，要上線後實測。

- 使用者確認（2026-12-18）：場次 09:00–10:20、10:40–12:00 與地點「家吶子台式居酒屋／台北市萬華區東園街 68-4 號」正確。地圖連結（店名＋地址的 Google 地圖搜尋）加在介紹頁主視覺與活動資訊、報名頁摘要、確認信（EVENT.mapUrl）。

- 場次分頁（2026-12-18）：setup 會呼叫 setupSessionSheets_，在報名管理表建「第一場」「第二場」分頁（FILTER 公式自動帶出該場、排除聯絡進度含「取消」者，顯示人數／名額／剩餘）；後台部署 @3；使用者已自行執行 setup。成功視窗改欄位排版（5fa7e74）。測試報名 E2701-B32D00BC 需改為已取消。

## 2026-12-17｜2027 一月限定體驗活動落地頁（Claude，已發布）
- 與外部單位合作的活動，需要 QR code 用的固定網址：/events/2027-01-trial/（介紹頁）與 register.html（報名頁）。網址已交給使用者製作 QR code，不可改名。
- 不公開入口：noindex,nofollow、不進 sitemap、官網不放連結；test-site.mjs 新增檢查（非 events 頁面的 html/js/xml 不得出現 events/）。build-site.mjs 只複製 events/*/ 第一層的 html/css/js，backend 與 README 不發布。
- 內容尚未提供，介紹頁全部顯示「即將公布」。不加 LINE（合作活動）。
- 報名：config.js endpoint 留空 → 表單停用並顯示「報名即將開放」。後台為獨立 Apps Script＋setup() 自動建立的獨立試算表，用 teacher_lu 寄確認信、管理員通知寄 arway.lu。含 reCAPTCHA、蜜罐、表單 token、3 秒、每小時 3 筆、requestId 去重。部署步驟見 events/2027-01-trial/README.md。
- 未完成：clasp 登入過期（invalid_rapt），後台尚未建立部署；需使用者以 teacher_lu 照 README 建立，再把 exec 網址填入 config.js。活動前通知信尚未自動化。

---

## 2026-12-16｜五個常態課程頁與首頁課程卡片加學費調整公告（Claude，已發布）
- 依上層資料夾 PRICING_UPDATE_2027.md：新價 2027-03-11 起生效（簡易班 7,200、其他四門 8,400），3/10 以前報名維持原價；在學生續報原課程不變，轉課才適用新價。
- 價格本身未改：course-details.json、app.js（首頁卡片）、FAQ、手機底部列、JSON-LD／meta 都仍是原價。只在詳情頁費用卡的價格下方加 <aside class="fee-notice">；新價寫在 build-course-pages.mjs 頂端的 newPrice 對照表，原價取 c.price。無倒數計時，營隊頁未動。
- 樣式：course.css 檔尾 .fee-notice，沿用 .offer-course-link 的淺橘底 #fff0e3／深橘字 #9d390e，價格不斷行；course.css 快取版本改 20261216-fee。
- 驗證：重建前先確認產生器輸出與現有五頁逐位元相同；重建後五頁只差公告與 CSS 版本，index／trial／sitemap 不變。瀏覽器 1024px 與 375px 檢查無水平溢出；test-seo、test-offer、test-schedule、test-site 通過（test-site 檢查的是尚未重建的 _site）。
- 首頁（同日，使用者同意）：app.js 第 3–4 行新增 newPrice 對照表，課程卡片價格下方加一行灰色小字 <p class="price-change">2027/3/11 起調整為 NT$ X（3/10 前報名維持原價）</p>，括號部分 inline-block 避免斷在中間；style.css 檔尾 .price-change。index.html 的 app.js／style.css 快取版本改 20261216-fee，並以 build-course-pages（含 build-seo）重建靜態卡片。不用橫幅，避免看起來像促銷壓力。test-seo、test-offer、test-schedule 通過；722px 與 375px 無水平溢出。
- 自動切換（同日，使用者同意三項都做）：生效日與新價只寫在 scripts/price-change.json；dist/app.js 的 priceChange 與 dist/price-change.js 的日期須一致，build-course-pages 會檢查，不一致就建置失敗。
  - 建置時間在 2027-03-11 00:00（台灣）以前：原價包在 <span data-price-new="新價">，公告加 data-price-notice；詳情頁的費用卡、FAQ 費用、底部預約列與首頁卡片都適用。price-change.js（首頁與五個詳情頁載入，已加進 build-site 發布白名單）在午夜換成新價並隱藏公告，頁面開著跨午夜也會切換。
  - 建置時間在生效日以後：直接輸出新價、不輸出公告與 price-change.js（首頁 index.html 仍載入它，無作用）。PRICE_NOW=ISO 時間 可模擬建置日期（build-course-pages 與 build-seo）。
  - pages.yml 新增 schedule（UTC 3/10 16:05、23:05＝台灣 3/11 00:05、07:05）重建發布，並加跑 scripts/test-price-change.mjs。cron 不含年份，調價後可刪。公開 repo 若 60 天無 commit，GitHub 會停用排程，因此不能只靠排程。
  - .mobile-booking span 是 display:block，價格 span 需 .mobile-booking span [data-price-new]{display:inline}；course.css 版本 20261216-auto、app.js 版本 20261216-auto。
  - 驗證：test-price-change、test-seo、test-offer、test-schedule 通過；在暫存複本跑 build-site＋test-site（119 檔，今天與模擬 3/11 兩種建置）通過；以 HTTP 預覽實測 Python 詳情頁與首頁，模擬午夜後價格全部換新、公告隱藏，無 console 錯誤。注意：file:// 預覽不會執行頁面腳本，測切換要用 HTTP。
  - 使用者 Google 日曆已建 2027-03-11 09:00 提醒：檢查網站、確認排程是否成功、收尾清除程式。
- 發布：同日 commit 並 push main，由 GitHub Actions 建置發布（本機 _site 未重建）。只提交本次學費相關檔案；工作區其他既有未提交修改（.gitignore、README、Catalog.gs、email-preview、memory 其他檔、搬移說明）未納入。3/11 之後收尾：course-details.json 與 app.js 的 price 改成新價，移除 priceChange／price-change.js／price-change.json／test-price-change 與 pages.yml 的 schedule 和測試行、詳情頁公告程式。

---

## 2026-12-03｜第三梯改為「樂高智慧機器人營」（Claude）
- 依 `文宣設計/2027冬令營/專案文檔/樂高智慧機器人營_網站更新說明.md`。使用者要求另建新頁、不直接覆蓋舊頁，舊頁不可再被瀏覽，並處理報名系統。
- 資料：camps.json 新增 id `robot`（course-robot.html，國小三年級以上 grades 3–7，SPIKE Prime，5,200 元，2/1–2/3）。舊 `essential` 保留原資料並標 `retired:true, redirectTo:'robot'`；build 以 publicCamps() 濾除，不出現在首頁、日期篩選、報名選項、dist/camps.json、sitemap 與 backend/Catalog.gs。
- 舊頁：dist/course-essential.html 改為 noindex 轉址頁，location.replace 到 course-robot.html 並保留 query／hash（廣告 utm、fbclid 不掉）。舊專案前綴 courses_introduction/camps/2027-winter/course-essential.html 直接轉新頁。
- 報名：app.js `renamedCamps={essential:'robot'}`，舊 `register.html?camp=essential&plan=standard` 自動預選新營隊；一、二年級前後端皆擋。後台 Catalog.gs 已不含 essential（新送出的 essential 會被拒），既有 essential 報名列不受影響。
- 模板：render.js 支援 slogan、cardLine、video 主視覺（webm/mp4/poster，reduced-motion 時暫停）、多段 description、[標題,說明] topics、learnEyebrow/learnTitle/scheduleTitle、每營額外 faq、ctaLine；FAQ Q1/Q2 共用文字改新版。seo.mjs 支援 seoDescription、og:image:alt、Course educationalLevel/material。camps/index.html 營隊清單改名。快取版本 20261203-robot。
- 素材：robot-loop.webm/mp4、robot-poster.jpg、robot.webp 複製到 public/assets；essential.webp 保留未刪。serve-site 補 .webm MIME；新增 .claude/launch.json 預覽設定。
- 驗證：營隊 26 項測試（新增退場轉址、舊名清除、後台資格）、build-site、test-site（117 檔、12 sitemap）、SEO、課表、reCAPTCHA、offer 檢查通過；瀏覽器確認新頁影片播放、手機無溢出、年級篩選空狀態、舊報名連結預選。未送出報名。
- 後台部署：clasp clone 雲端（程式碼.js），只替換第1行 CAMPS，更新原部署為 @13，網址不變。雲端 Scratch 名稱原為「Scratch 營」（與網站「Scratch遊戲程式營」不同），為免影響管理表照舊保留；本機 Catalog.gs 仍是網站名稱，下次部署請同樣保留雲端值。線上驗證：status 正常；robot 二年級回「不符合營隊參加資格」、essential 回「營隊與方案不符」（驗證階段即拒絕，未寫入表格）。之後才 commit／push 前端。私人管理表分頁名與訊息模板、FB／IG 舊廣告素材、Search Console、FB 分享偵錯重抓需使用者處理。
- 管理表（同日，使用者同意）：第三梯公式改為同時計 essential 與 robot（報名總覽 A7:G7、分頁 B4/D4/F4、A7 名單 FILTER），繳費訊息模板營隊名改「樂高智慧機器人營」，分頁「小小工程師營」改名「智慧機器人營」（繳費訊息 A5 引用自動跟隨）。驗證數字未變。注意：W27-A2800A5A 為國小二年級、已繳清的舊營隊學員，新營隊限三年級以上，需使用者決定安排並聯絡家長。
- 卡片圖（同日，使用者指示）：首頁卡片與分享圖改用與其他營隊同風格的招生主圖 robot-ad.webp（來源 文宣設計/2027冬令營/素材/樂高智慧機器人營_冬令營招生主圖_1x1_v3_照片版.png，960px WebP 85；prepare-assets.py 未納入此來源）。課程頁主視覺仍為循環動畫，影片備援圖 robot.webp。camps.json 載入版本改 20261203robot2。
- 課程頁主視覺（同日，使用者指示）：改為招生主圖 robot-ad.webp，與另兩營一致；camps.json 移除 video 欄位（render.js 仍支援 video，備用）。robot-loop.webm/mp4、robot-poster.jpg、robot.webp 保留在 assets 但目前未引用。載入版本 robot3。

---

## 2026-12-03｜修正營隊「得知管道」覆蓋繳費狀態（Claude）
- 原因：營隊後台把得知管道寫在 HEADERS 後的第37欄（AK），但正式表在該處已有人工欄位「繳費狀態、實收淨額、繳費日期、繳費備註」，導致 W27-D7BBCDFB、W27-CD539EB1 的繳費狀態被覆蓋，收款確認訊息無法產生。
- 資料修復：AK12:AK13 清回空白；在表尾新增 AO 欄「得知管道」並移入兩筆值。
- 程式：HEADERS 移除得知管道；改為依第1列欄名「得知管道」找欄位寫入，找不到才在最後一欄之後新增。新增回歸測試（25 項通過）。部署冬令營 @12。
- 教訓：正式表在 HEADERS 之後有人工管理欄位，任何新欄位都要依欄名定位，不可依位置附加。體驗課表無人工欄，得知管道在第32欄正常。


## 2026-11-23｜冬令營報名新增 Google Ads 轉換（Claude）
- 使用者在 Google Ads 建立轉換「提交待開發客戶表單」，事件名稱 ads_conversion___1（照設定頁截圖抄寫）。營隊報名以 fetch 送出、同頁顯示成功，無感謝頁，故不用「網頁載入／點擊」貼法，改在後台確認收件後觸發。
- camps/2027-winter/public/tracking.js：trackRegistrationLead 在 ok + registrationId 後先呼叫 gtag('event','ads_conversion___1',{transaction_id:'camp2027-'+requestId})，與 Meta 是否啟用無關；同一 requestId 以記憶體＋sessionStorage 去重，不帶任何個資；gtag 不存在或被擋時不影響報名。gtag 來自 build-site.mjs 注入的全站 Google 代碼 G-MH5D7SY722。
- 快取版本：app.js 內 tracking.js?v=20261123gads；build.mjs 內 app.js?v=20261123-gads。
- 驗證：營隊 24 項測試（新增 2 項 Google Ads）、build-site、SEO／課表／全站檢查通過。未送出正式報名，未在瀏覽器實測轉換。
- 已確認：此 Ads 轉換來源為 GA4（資源 www.creativstacks.info，事件 ads_conversion___1，轉換類型 ID 7899453519），由 G-MH5D7SY722 送出即可，不需 AW- 代碼。
- 注意：Ads 設定顯示「網頁載入：/camps/2027-winter/register.html」，表示 GA4 有一條 2026-11-12 建立的「建立事件」規則，開啟報名頁就產生 ads_conversion___1（會灌水，且與程式送出的事件重複）。需由使用者到 GA4 管理 → 事件 → 建立事件 刪除該規則。尚未 commit／push。

---

## 2026-11-19｜報名表新增「得知管道」必填題（Claude）
- 體驗課（dist/trial.html、trial.js）與冬令營（camps/2027-winter/public/app.js）新增必填下拉「您從哪裡得知我們的課程？」，選「其他」時需補充說明，送出值為「其他：xxx」。
- 選項：親友／同學家長介紹、Facebook、Instagram、Google 搜尋、Google 地圖、LINE 官方帳號／LINE 群組、學校／安親班傳單、路過看到教室、舊生／曾上過課、其他。
- 後台：兩個 Code.gs 的 HEADERS 最後新增「得知管道」欄（體驗課第32欄、營隊第37欄），不改既有欄位順序；首次寫入時自動補表頭。後台接受空值，讓舊快取頁面仍可報名；體驗課管理員通知信加入得知管道。
- 驗證：體驗課後台測試、營隊 22 項測試、SEO／課表／全站檢查通過；瀏覽器確認兩表單顯示與「其他」切換。未送出正式報名。
- 2026-11-20 部署：以 clasp 將同樣修改套用到雲端合併檔（程式碼.js），更新原部署：體驗課 @8、冬令營 @11，網址不變，status 端點正常。注意：雲端體驗課後台（含 HTML 管理員通知信格式）比本機 registration-backend/Code.gs 新，下次改後台請先 clasp clone 比對，勿直接以本機覆蓋。
- 修正：heardFrom_ 正規式原含原始控制字元，已改為  - 跳脫寫法。

---

## 2026-11-16｜替換冬令營三門課程主圖

執行者：Claude（使用者 Lu 提供四張新版 1:1 招生圖）。使用者同日指示發布，commit 並 push 至 main，由 GitHub Actions 發布。

### 做了什麼

- camps/2027-winter/public/assets 的 rc.webp、scratch.webp、essential.webp 換成新版招生圖（960px、WebP 85，檔名不變，所以卡片、課程頁主圖與分享圖一併更新）。
- 原圖（2000px）存入工作區 營隊課程/網頁用素材，檔名結尾 -v7；prepare-assets.py 的來源改指向 v7，重跑不會換回舊圖。
- 第四張「三營隊總覽」圖只存入素材資料夾（2027寒假冬令營-三營隊總覽-1x1-v7.webp），網站目前沒有對應的位置，尚未使用。

### 驗證

- build-site、test-seo、test-schedule、test-site（111 檔）與營隊 npm test（22 項）通過；本機預覽營隊首頁三張卡片顯示新圖。

### 未完成

- 使用者決定總覽圖先不使用，原圖留在素材資料夾備用。

---

## 2026-11-12｜加入 Google 代碼（G-MH5D7SY722）

執行者：Claude（使用者 Lu 指示，為冬令營 Google 廣告設定）。2026-11-12 由 Claude Code 本機重跑驗證後 commit 並 push 至 main，GitHub Actions 自動發布。

### 做了什麼

- scripts/build-site.mjs：組合 _site 後，在每個公開 HTML 的 `</head>` 前插入 Google 代碼（gtag.js，ID `G-MH5D7SY722`）。只轉址的舊網址頁（含 `window.location.replace`）略過，避免重複計算。來源 dist/ 與營隊 public/ 不含代碼，本機預覽不會送出統計。
- scripts/test-site.mjs：檢查每個非轉址頁剛好有一次 Google 代碼、轉址頁沒有。
- camps/2027-winter/scripts/build.mjs：頁尾「網站使用與廣告成效追蹤」說明加入 Google Analytics／Google Ads 與 Google 合作網站資料說明連結。

### 驗證

在 GitHub main（76576d9）的副本上跑完 pages.yml 的全部步驟：build-site、test-seo、test-schedule、test-site、test-recaptcha、test-backend、營隊 npm test（22 項）全數通過。_site 共 14 個頁面有代碼（首頁、體驗報名、五門課程、404、營隊總覽、冬令營首頁、三營隊頁、報名頁），19 個轉址頁沒有。

### 接手注意

- 若要改 Google 代碼 ID，只改 build-site.mjs 的 `googleTagId` 與 test-site.mjs 的檢查字串。
- 尚未設定 Google Ads 轉換事件（例如營隊報名成功）；若要做，比照 tracking.js 的 Meta Lead 只在後端確認成功後送出，且不送任何個資。

---

## 2026-11-11｜全站互動改版（首頁、五門詳情頁、體驗報名頁）

執行者：Claude Code（使用者 Lu 指示）。
Commit 標題：`Add sticky navigation, grade chips and interaction polish across course pages`（main，已 push，GitHub Actions 自動發布）。

### 使用者的要求

1. 「讓網頁的 UI 使用起來更方便、更有互動感，而且要簡潔、直覺、好看」→ 先做首頁。
2. 「套用到其他頁」→ 延伸到五門課程詳情頁與體驗報名頁。
3. 「commit 和 push，並在本地文檔記錄 log 與 GPT 交接內容」→ 本檔。

營隊頁（camps/）不在這次範圍，沒有修改。

### 做了什麼

**首頁**（dist/index.html、style.css、app.js）

- 頁首置頂（`header.site-header`，只有首頁有這個 class），捲動後加陰影；導覽連結依目前區段標 `aria-current` 並顯示橘色底線。
- 手機（≤650px）新增選單按鈕 `.menu-toggle`，展開五個導覽連結；點連結、點外部、按 Escape 會收合。
- 年級選擇由 `select#grade` 改為兩組原生 radio 按鈕 `.grade-chips`：Hero 內 `name=grade`，課程列表標題旁 `name=grade-list`，兩組同步，點一下即篩選。
- 動態：課程卡片 hover 上浮、切換年級時卡片依序出現、區塊進場淡入（`.reveal`）、Hero 播放鈕脈衝。

**課程詳情頁**（dist/course.css、course.js；scripts/build-course-pages.mjs 只改三個快取版本字串，五頁已重建）

- 桌面（≥751px）把既有 `.mobile-booking` 變成右下浮動預約膠囊；Hero 預約鈕與費用卡都不在畫面內時才顯示（`.is-visible`）。手機底部預約列不變。
- 常見問題改用自訂「＋」圖示，展開時旋轉、答案淡入。
- 學習重點／小班／相關課程卡片 hover 上浮，內容區塊進場淡入。

**體驗報名頁**（dist/trial.css、trial.js；trial.html 只改兩個快取版本字串）

- 表單上方新增置頂的三段進度列 `.form-progress`（由 JS 插在 `<form>` 之前），填完一段會亮起並打勾，點擊可捲到該段。
- 欄位 hover／focus 光暈；離開後仍無效的欄位顯示紅框（`.touched:invalid`）。
- 送出鈕箭頭與成功彈窗進場動畫。

### 接手時一定要知道的限制

- **app.js 必須保留 `const gradeControl=` 這段字串**。scripts/build-seo.mjs 用它把檔案切開，只執行前半段的 `renderCourses` 來產生靜態課程卡片。在它之前的程式只能用 `document.getElementById`。
- **`<article class="course">` 不能加任何屬性**。scripts/test-seo.mjs 用這個完整字串計數（必須是 5）。卡片錯開動畫因此用 CSS `:nth-child`，不是行內樣式。
- **`.course` 的進場動畫要用 `backwards`**，用 `both` 會蓋掉 hover 的位移。
- **詳情頁的 `.reveal` 在動畫結束後會由 JS 移除**（連同 `in` 與 `transition-delay`），否則會蓋掉卡片的 hover 過場。首頁的 reveal 目標沒有 hover 位移，所以保留類別。
- **報名頁新增的程式是 trial.js 檔尾獨立的區塊**，只讀取欄位的 `validity`，不呼叫 `checkValidity()`（避免觸發 invalid 事件）。驗證、token、reCAPTCHA、送出、後端呼叫都沒有動，之後也請不要把兩段混在一起。
- style.css 是首頁與詳情頁共用的；首頁專屬的樣式都掛在 `.site-header` 或首頁才有的 class 上。新增樣式集中在各 CSS 檔尾的「2026-11 interaction pass」區塊。
- 無 JS、列印、`prefers-reduced-motion` 三種情況下內容都直接顯示，不依賴動畫。

### 驗證紀錄

- 桌面 1280px 實際操作：首頁篩選與兩組按鈕同步、錨點跳轉不被頁首遮住、區段高亮；詳情頁浮動預約鈕顯示／隱藏、FAQ 展開；報名頁進度列、紅框、課程預選。
- 手機 375px：首頁實際操作過選單開合與篩選。詳情頁與報名頁因預覽工具截圖被裁切，只量測版面尺寸（無水平溢出、元件位置正確），**尚未用實機目視確認**。
- 通過：`node scripts/build-site.mjs`、`test-seo.mjs`、`test-schedule.mjs`、`test-site.mjs`、`test-offer.mjs`、`test-recaptcha.mjs`。
- **沒有執行** `registration-backend/test-backend.mjs`（它會重寫 dist/email-preview.html，而這次沒碰後端）。GitHub Actions 發布時會跑。
- **沒有送出任何報名**，成功彈窗的動畫因此沒有實測。報名頁即使在本機也連正式後端（`live=true`），測試時不要按送出。

### 尚未完成／可接續

- 用實機手機檢查詳情頁與報名頁（進度列置頂、FAQ 圖示、底部預約列）。
- push 之後確認 GitHub Actions 成功、正式站 https://www.creativstacks.info/ 已是新版（瀏覽器可能要強制重新整理）。
- 營隊頁（camps/2027-winter/public）尚未套用同樣的互動風格；它有自己的 style.css 與 app.js，要做的話需另外規劃。
- 首頁 `.schedule-section` 有 `scroll-margin-top:100px`，加上頁面的 `scroll-padding-top`，從導覽跳到「每週課表」時上方留白偏多。這是改版前就有的狀況，沒有處理。

### 工作目錄裡不屬於這次改版的未提交檔案

以下檔案在開始工作前就已有未提交的修改，這次**刻意沒有 commit**，請先向使用者確認來源再處理：

- `.gitignore`、`README.md`、`dist/email-preview.html`
- `memory/camp-integration.md`、`memory/course-content.md`
- `memory/site-design-spec.md`（含先前未提交的第 20–22 節，以及這次新增的第 23 節；第 23 節的重點已整理在本檔）
- `registration-backend/Code.gs`（規格第 20 節說明它是未驗證的管理員通知草稿，不可當成已部署）
- `搬移與資料夾說明.md`（未追蹤）

### 本機環境備註

- `.git` 的擁有者是另一個本機帳號（CodexSandboxOffline），直接跑 git 會出現 dubious ownership。這次每個指令都加 `-c safe.directory=*`，沒有改全域設定。
- 這個儲存庫的 git 作者設定是 `Codex <codex@local.invalid>`，這次沿用，沒有更改。
- 本機預覽：`node scripts/build-site.mjs` 後執行 `node scripts/serve-site.mjs`（http://127.0.0.1:4175/courses_introduction/）。這次另外用一個只服務 dist 的暫時伺服器（設定在上層資料夾的 `.claude/launch.json`，指向暫存目錄的腳本，暫存檔清掉後即失效，可刪除）。
