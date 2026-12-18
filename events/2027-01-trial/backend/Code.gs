/**
 * 2027 一月限定體驗活動：報名後台（獨立 Apps Script 專案、獨立 Google 試算表）。
 * 以 teacher_lu@creativstacks.info 擁有並部署，信件由該帳號寄出。
 * 第一次使用：執行 setup()（會自動建立報名試算表與寄信排程），再部署為網頁應用程式。
 */
const SETTINGS = Object.freeze({
  sender: 'teacher_lu@creativstacks.info',
  senderName: '創意方塊機器人教室',
  notify: 'arway.lu@gmail.com',
  sheetName: '活動報名',
  spreadsheetTitle: '2027 一月限定體驗活動｜報名管理表',
  idPrefix: 'E2701-'
});
// 活動資訊：會出現在確認信。內容確定後在這裡更新，再「部署→管理部署作業→新版本」。
const EVENT = Object.freeze({
  name: '1/10 玩樂高體驗活動',
  date: '2027/1/10（日）',
  time: '',      // 各場時間寫在 SESSIONS，確認信會帶出該場時間
  place: '家吶子台式居酒屋（台北市萬華區東園街 68-4 號）',
  notes: '',     // 例：請攜帶水壺
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=%E5%AE%B6%E5%90%B6%E5%AD%90%E5%8F%B0%E5%BC%8F%E5%B1%85%E9%85%92%E5%B1%8B%20%E5%8F%B0%E5%8C%97%E5%B8%82%E8%90%AC%E8%8F%AF%E5%8D%80%E6%9D%B1%E5%9C%92%E8%A1%9768-4%E8%99%9F',
  pageUrl: 'https://www.creativstacks.info/events/2027-01-trial/'
});
// 場次：家長自己選。name 必須與網站 events/2027-01-trial/config.js 的 sessions 完全一致。
// capacity = 每場名額；聯絡進度填「取消」的報名不算名額。
const SESSIONS = [
  {name:'第一場 09:00–10:20', capacity:16},
  {name:'第二場 10:40–12:00', capacity:16}
];
const GRADES = {1:'國小一年級',2:'國小二年級',3:'國小三年級',4:'國小四年級',5:'國小五年級',6:'國小六年級'};
const PRIVACY_VERSION = '2026-12-17-v1';
const HEADERS = ['報名時間','報名編號','場次','小朋友名字','年級','學校','家長稱呼','家長手機','家長Email','備註','報名來源','個資使用同意','同意條款版本','聯絡進度','確認信狀態','寄信時間','寄信錯誤','寄信嘗試次數','管理員通知狀態','請求識別碼'];
const COL = Object.freeze({email:8,mailStatus:14,mailTime:15,mailError:16,mailAttempts:17,adminStatus:18,requestId:19});

function json_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function doGet(e){
  if(e&&e.parameter&&e.parameter.action==='status')return json_({ok:true,event:'2027-01-trial',ready:Boolean(PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'))});
  return HtmlService.createHtmlOutput('<p><a target="_top" href="'+EVENT.pageUrl+'">前往活動報名頁</a></p>');
}
function doPost(e){
  try{
    const body=JSON.parse(e.postData.contents);
    if(body.action==='token')return json_({ok:true,token:getFormToken_()});
    if(body.action==='submit')return json_(submit_(body.data||{}));
    return json_({ok:false,message:'不支援的操作'});
  }catch(err){
    return json_({ok:false,saved:false,message:err&&err.message?err.message:'暫時無法完成報名，請稍後再試。'});
  }
}
function getFormToken_(){
  const token=Utilities.getUuid();
  CacheService.getScriptCache().put('form:'+token,String(Date.now()),21600);
  return token;
}

function clean_(v,max,label,required){
  const s=String(v==null?'':v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim();
  if(required&&!s)throw new Error('請填寫'+label);
  if(s.length>max)throw new Error(label+'太長了');
  return s;
}
// Prevent spreadsheet formula injection.
function cell_(s){return /^[=+\-@]/.test(s)?"'"+s:s;}
function validate_(d){
  if(d.website)throw new Error('無法完成報名');
  if(d.consent!==true)throw new Error('請勾選個人資料使用同意');
  const grade=String(d.grade);
  if(!Object.prototype.hasOwnProperty.call(GRADES,grade))throw new Error('請選擇年級');
  const slot=SESSIONS.filter(s=>s.name===String(d.session||''))[0];
  if(!slot)throw new Error('請選擇場次');
  const phone=String(d.phone||'').replace(/[ -]/g,'');
  if(!/^(09\d{8}|\+8869\d{8})$/.test(phone))throw new Error('請確認手機號碼，例：0912-345-678');
  const email=String(d.email||'').trim().toLowerCase();
  if(email.length>160||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('請確認 Email');
  const requestId=String(d.submissionId||'');
  if(!/^[0-9a-f-]{36}$/i.test(requestId))throw new Error('請重新整理頁面後再試');
  return {
    session:slot.name,
    childName:clean_(d.childName,40,'小朋友名字',true),
    grade:GRADES[grade],
    school:clean_(d.school,80,'就讀學校',true),
    parentName:clean_(d.parentName,40,'家長稱呼',true),
    phone,email,
    notes:clean_(d.notes,800,'備註',false),
    source:clean_(d.source,120,'報名來源',false),
    requestId
  };
}
function sheet_(){
  const id=PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if(!id)throw new Error('報名尚未開放');
  const sheet=SpreadsheetApp.openById(id).getSheetByName(SETTINGS.sheetName);
  if(!sheet)throw new Error('找不到報名工作表');
  const headers=sheet.getRange(1,1,1,HEADERS.length).getValues()[0];
  if(JSON.stringify(headers)!==JSON.stringify(HEADERS))throw new Error('報名表欄位已變更，請聯絡管理者');
  return sheet;
}
function findByRequest_(sheet,requestId){
  const last=sheet.getLastRow();if(last<2)return null;
  const ids=sheet.getRange(2,COL.requestId+1,last-1,1).getValues();
  for(let i=0;i<ids.length;i++)if(ids[i][0]===requestId)return sheet.getRange(i+2,1,1,HEADERS.length).getValues()[0];
  return null;
}
function recentCount_(sheet,email,phone){
  const last=sheet.getLastRow();if(last<2)return 0;
  const from=Math.max(2,last-300),rows=sheet.getRange(from,1,last-from+1,HEADERS.length).getValues();
  const hourAgo=Date.now()-3600000,tail=p=>String(p).replace(/\D/g,'').slice(-9);
  return rows.filter(r=>new Date(r[0]).getTime()>hourAgo&&(String(r[COL.email]).toLowerCase()===email||tail(r[7])===tail(phone))).length;
}
function isFull_(sheet,session){
  const slot=SESSIONS.find(s=>s.name===session);if(!slot)return false;
  const last=sheet.getLastRow();if(last<2)return false;
  const rows=sheet.getRange(2,1,last-1,14).getValues();
  return rows.filter(r=>r[2]===session&&String(r[13]).indexOf('取消')<0).length>=slot.capacity;
}

function submit_(raw){
  const d=validate_(raw);
  const cache=CacheService.getScriptCache();
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  let row;
  try{
    const sheet=sheet_();
    const existing=findByRequest_(sheet,d.requestId);
    if(existing)return {ok:true,saved:true,registrationId:existing[1],duplicate:true};
    if(!raw.token||!cache.get('form:'+raw.token))throw new Error('表單已過期，請重新整理頁面後再填寫');
    if(Date.now()-Number(raw.startedAt||0)<3000)throw new Error('送出太快了，請確認資料後再送出');
    if(isFull_(sheet,d.session))throw new Error('「'+d.session+'」已額滿，謝謝您的支持！如想排候補，請加入官方 LINE 留言：https://lin.ee/7FoFpdM');
    if(recentCount_(sheet,d.email,d.phone)>=3)throw new Error('同一聯絡方式短時間內報名次數過多，請稍後再試');
    verifyRecaptcha_(raw.recaptchaToken);
    const regId=SETTINGS.idPrefix+Utilities.getUuid().slice(0,8).toUpperCase();
    row=[new Date(),regId,d.session,d.childName,d.grade,d.school,d.parentName,d.phone,d.email,d.notes,d.source,'同意',PRIVACY_VERSION,'待確認','待寄送','','',0,'待寄送',d.requestId].map((v,i)=>typeof v==='string'&&i!==COL.requestId?cell_(v):v);
    sheet.appendRow(row);
    SpreadsheetApp.flush();
    cache.remove('form:'+raw.token);
  }finally{lock.releaseLock();}
  // Mail after the row is saved; failures are retried by processMailQueue.
  let emailStatus='queued';
  try{processMailQueue();const saved=findByRequest_(sheet_(),d.requestId);if(saved&&saved[COL.mailStatus]==='已寄出')emailStatus='sent';}catch(ignore){}
  return {ok:true,saved:true,registrationId:row[1],emailStatus};
}

function esc_(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function eventLines_(){
  return [['活動',EVENT.name],['日期',EVENT.date],['時間',EVENT.time],['地點',EVENT.place],['地圖',EVENT.mapUrl]].filter(x=>x[1]);
}
function parentMail_(r){
  const info=eventLines_().concat(r[2]?[['場次',r[2]]]:[]).concat([['報名編號',r[1]],['參加者',r[3]+'（'+r[4]+'）']]);
  const text=r[6]+' 您好：\n\n已收到 '+r[3]+' 的「'+EVENT.name+'」報名，謝謝您！\n\n'+info.map(x=>x[0]+'：'+x[1]).join('\n')+(EVENT.notes?'\n\n注意事項：'+EVENT.notes:'')+'\n\n活動前我們會再以 Email 寄送活動通知。活動資訊：'+EVENT.pageUrl+'\n如需更改或取消，請直接回覆這封信。\n\n創意方塊機器人教室';
  const html='<div style="font-family:Arial,\'Microsoft JhengHei\',sans-serif;color:#152640;line-height:1.8;max-width:560px">'+
    '<p>'+esc_(r[6])+' 您好：</p><p>已收到 <b>'+esc_(r[3])+'</b> 的「'+esc_(EVENT.name)+'」報名，謝謝您！</p>'+
    '<table style="border-collapse:collapse;background:#f5f7fa;border-radius:8px;width:100%">'+info.map(x=>'<tr><td style="padding:8px 14px;color:#637083;white-space:nowrap">'+esc_(x[0])+'</td><td style="padding:8px 14px;font-weight:bold">'+(x[0]==='地圖'?'<a href="'+esc_(x[1])+'" style="color:#b94413">開啟 Google 地圖</a>':esc_(x[1]))+'</td></tr>').join('')+'</table>'+
    (EVENT.notes?'<p><b>注意事項：</b>'+esc_(EVENT.notes)+'</p>':'')+
    '<p>活動前我們會再以 Email 寄送活動通知。<br><a href="'+EVENT.pageUrl+'" style="color:#b94413">查看活動資訊</a></p><p>如需更改或取消，請直接回覆這封信。</p><p>創意方塊機器人教室</p></div>';
  return {to:r[COL.email],subject:'【創意方塊】已收到「'+EVENT.name+'」報名｜'+r[3],body:text,htmlBody:html,name:SETTINGS.senderName,replyTo:SETTINGS.sender};
}
function adminMail_(r){
  const lines=HEADERS.slice(0,13).map((h,i)=>h+'：'+(i===0?Utilities.formatDate(new Date(r[0]),'Asia/Taipei','yyyy/MM/dd HH:mm'):r[i]));
  return {to:SETTINGS.notify,subject:'【創意方塊｜活動新報名】'+r[3]+'｜'+r[4],body:lines.join('\n'),name:'創意方塊報名通知',replyTo:r[COL.email]};
}
/** Sends pending confirmation and admin mails. Runs after each submission and every 5 minutes. */
function processMailQueue(){
  const lock=LockService.getScriptLock();if(!lock.tryLock(10000))return;
  try{
    const sheet=sheet_(),last=sheet.getLastRow();if(last<2)return;
    const rows=sheet.getRange(2,1,last-1,HEADERS.length).getValues();
    rows.forEach((r,i)=>{
      const n=i+2;
      if(['待寄送','待重試'].includes(r[COL.mailStatus])&&Number(r[COL.mailAttempts])<3&&MailApp.getRemainingDailyQuota()>0){
        try{MailApp.sendEmail(parentMail_(r));sheet.getRange(n,COL.mailStatus+1,1,3).setValues([['已寄出',new Date(),'']]);}
        catch(err){sheet.getRange(n,COL.mailStatus+1,1,3).setValues([['待重試',new Date(),String(err.message||err).slice(0,300)]]);}
        sheet.getRange(n,COL.mailAttempts+1).setValue(Number(r[COL.mailAttempts])+1);
      }
      if(r[COL.adminStatus]==='待寄送'&&MailApp.getRemainingDailyQuota()>0){
        try{MailApp.sendEmail(adminMail_(r));sheet.getRange(n,COL.adminStatus+1).setValue('已寄出');}catch(ignore){}
      }
    });
  }finally{lock.releaseLock();}
}

/** 第一次使用：在 Apps Script 編輯器選 setup 執行並授權。會建立報名試算表（若尚未建立）與每 5 分鐘的寄信排程。 */
/**
 * 每個場次一張分頁，用公式從「活動報名」自動帶出該場的報名（已取消的不列入）。
 * 可重複執行：已存在的分頁會重寫標題與公式，不會影響「活動報名」的資料。
 */
function setupSessionSheets_(ss){
  const src="'"+SETTINGS.sheetName+"'!";
  const cols=['B','D','E','F','G','H','I','J','N','A'].map(c=>src+c+'2:'+c).join(',');
  const heads=['序號','報名編號','小朋友名字','年級','學校','家長稱呼','家長手機','家長Email','備註','聯絡進度','報名時間'];
  SESSIONS.forEach((slot,i)=>{
    const title=slot.name.split(' ')[0];
    let sh=ss.getSheetByName(title);
    if(!sh)sh=ss.insertSheet(title,i+1);
    sh.clear();
    const q='"'+slot.name+'"';
    const active=src+'C2:C='+q+',ISERROR(SEARCH("取消",'+src+'N2:N))';
    sh.getRange('A1').setValue(slot.name).setFontSize(16).setFontWeight('bold');
    sh.getRange('A2:F2').setValues([['報名人數','','名額',slot.capacity,'剩餘名額','']]);
    sh.getRange('B2').setFormula('=SUMPRODUCT(('+src+'C2:C='+q+')*ISERROR(SEARCH("取消",'+src+'N2:N)))');
    sh.getRange('F2').setFormula('=MAX(0,D2-B2)');
    sh.getRange('A2:F2').setFontWeight('bold');
    sh.getRange('A2').setBackground('#eef0f3');sh.getRange('C2').setBackground('#eef0f3');sh.getRange('E2').setBackground('#eef0f3');
    sh.getRange(3,1,1,heads.length).setValues([heads]).setFontWeight('bold').setBackground('#fbeae0');
    sh.getRange('B4').setFormula('=IFERROR(SORT(FILTER({'+cols+'},'+active+'),10,TRUE),"目前還沒有報名")');
    sh.getRange('A4').setFormula('=ARRAYFORMULA(IF(C4:C="","",ROW(C4:C)-3))');
    sh.getRange('K4:K').setNumberFormat('yyyy/mm/dd hh:mm');
    sh.setFrozenRows(3);
    sh.setColumnWidth(1,50);sh.setColumnWidths(2,10,130);sh.setColumnWidth(9,220);
    sh.getRange('A1:K1').setNote('此分頁由公式自動產生，請不要在這裡輸入。要改資料（例如聯絡進度）請到「'+SETTINGS.sheetName+'」分頁。');
    sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).forEach(p=>p.remove());
    sh.protect().setDescription('自動產生的場次表').setWarningOnly(true);
  });
}

function setup(){
  if(Session.getEffectiveUser().getEmail().toLowerCase()!==SETTINGS.sender)throw new Error('請使用 '+SETTINGS.sender+' 執行與部署');
  const props=PropertiesService.getScriptProperties();
  let ss=props.getProperty('SPREADSHEET_ID')?SpreadsheetApp.openById(props.getProperty('SPREADSHEET_ID')):null;
  if(!ss){ss=SpreadsheetApp.create(SETTINGS.spreadsheetTitle);props.setProperty('SPREADSHEET_ID',ss.getId());}
  let sheet=ss.getSheetByName(SETTINGS.sheetName);
  if(!sheet){sheet=ss.getSheets()[0];sheet.setName(SETTINGS.sheetName);}
  if(sheet.getLastRow()===0)sheet.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);
  sheet.setFrozenRows(1);
  sheet.getRange(1,1,1,HEADERS.length).setFontWeight('bold').setBackground('#eef0f3').setWrap(true);
  sheet.setColumnWidths(1,HEADERS.length,140);sheet.setColumnWidth(10,260);
  sheet.getRange(2,3,sheet.getMaxRows()-1,11).setNumberFormat('@');
  sheet.getRange(2,14,sheet.getMaxRows()-1,1).setDataValidation( // N 欄：聯絡進度
SpreadsheetApp.newDataValidation().requireValueInList(['待確認','已確認','已取消','已出席'],true).setAllowInvalid(true).build());
  setupSessionSheets_(ss);
  if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='processMailQueue'))ScriptApp.newTrigger('processMailQueue').timeBased().everyMinutes(5).create();
  const missing=props.getProperty('RECAPTCHA_SECRET_KEY')?'':'\n⚠ 尚未設定 RECAPTCHA_SECRET_KEY（專案設定→指令碼屬性）。';
  console.log('完成。報名管理表：'+ss.getUrl()+missing);
  return ss.getUrl();
}
