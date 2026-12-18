// 2027 一月限定體驗活動：前台設定。
// endpoint 留空 = 報名頁顯示「報名即將開放」，不會送出任何資料。
// Apps Script 部署好之後，把網頁應用程式網址（.../exec）貼到 endpoint 即開放報名。
// sessions：家長在報名頁自己選場次。name 必須與 backend/Code.gs 的 SESSIONS 完全一致；
// time、grades 只用於顯示（grades = 建議年級，選到不同年級會提醒但不擋）。
export const EVENT = {
  id: '2027-01-trial',
  name: '1/10 玩樂高體驗活動',
  endpoint: 'https://script.google.com/macros/s/AKfycbwZq0pkFsaNi9yKs7YOVvLcXqfnUaXxyoXfKp5w885etfu06wkItHQoqVKE4tC9T3Fj/exec',
  sessions: [
    {name: '第一場 09:00–10:20', label: '第一場', time: '09:00–10:20', audience: '建議國小 1–3 年級', grades: [1, 2, 3]},
    {name: '第二場 10:40–12:00', label: '第二場', time: '10:40–12:00', audience: '建議國小 4–6 年級', grades: [4, 5, 6]}
  ],
  privacyVersion: '2026-12-17-v1'
};
