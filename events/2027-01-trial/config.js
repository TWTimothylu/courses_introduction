// 2027 一月限定體驗活動：前台設定。
// endpoint 留空 = 報名頁顯示「報名即將開放」，不會送出任何資料。
// Apps Script 部署好之後，把網頁應用程式網址（.../exec）貼到 endpoint 即開放報名。
// sessions 為場次選項；留空陣列則不顯示場次欄位。必須與 backend/Code.gs 的 SESSIONS 完全一致。
export const EVENT = {
  id: '2027-01-trial',
  name: '2027 一月限定體驗活動',
  endpoint: '',
  sessions: [],
  privacyVersion: '2026-12-17-v1'
};
