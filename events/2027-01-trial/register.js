import {EVENT} from './config.js?v=20261218c';

const form=document.getElementById('event-form'),button=document.getElementById('submit-button'),error=document.getElementById('form-error'),dialog=document.getElementById('success-dialog');
const open=Boolean(EVENT.endpoint);
const requestId=crypto.randomUUID(),startedAt=Date.now();
let token='',busy=false,completed=false,captcha=null;

// 場次由家長選；選了年級但還沒選場次時，先幫忙勾建議的那一場。
const sessionBox=document.getElementById('session-options'),sessionHint=document.getElementById('session-result');
EVENT.sessions.forEach((s,i)=>{
 const label=document.createElement('label');label.className='session-card';
 const input=Object.assign(document.createElement('input'),{type:'radio',name:'session',value:s.name,required:i===0});
 const text=document.createElement('span');
 text.innerHTML='<b></b><strong></strong><small></small>';
 text.querySelector('b').textContent=s.label;text.querySelector('strong').textContent=s.time;text.querySelector('small').textContent=s.audience;
 label.append(input,text);sessionBox.append(label);
});
const picked=()=>EVENT.sessions.find(s=>s.name===form.elements.session.value);
function checkFit(){
 const g=Number(form.elements.grade.value),s=picked();
 const off=Boolean(g&&s&&!s.grades.includes(g));
 sessionHint.hidden=!off;
 if(off)sessionHint.textContent='提醒：'+s.label+'的內容是為'+s.audience.replace('建議','')+'設計的，若不是和兄弟姊妹一起參加，建議選另一場。';
}
form.elements.grade.addEventListener('change',()=>{
 if(!picked()){const s=EVENT.sessions.find(x=>x.grades.includes(Number(form.elements.grade.value)));if(s)form.querySelector('input[name=session][value="'+s.name+'"]').checked=true;}
 checkFit();
});
sessionBox.addEventListener('change',checkFit);

function fail(message){error.hidden=false;error.textContent=message;}
async function callBackend(action,data){
 const response=await fetch(EVENT.endpoint,{method:'POST',credentials:'omit',redirect:'follow',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,data})});
 if(!response.ok)throw new Error('無法連線');
 return response.json();
}

if(!open){
 document.getElementById('closed-notice').hidden=false;
 for(const el of form.elements)el.disabled=true;
}else{
 import('../../recaptcha.js?v=20261107').then(m=>{captcha=m.createCaptcha(document.getElementById('registrationCaptcha'));});
 button.textContent='準備報名表…';
 callBackend('token').then(result=>{
  if(!result.ok||!result.token)throw new Error(result.message||'連線失敗');
  token=result.token;button.disabled=false;button.innerHTML='送出報名 <span>→</span>';
 }).catch(e=>fail(e.message&&e.message!=='連線失敗'&&e.message!=='無法連線'?e.message:'報名表暫時無法連線，請重新整理頁面後再試。'));
}

form.addEventListener('submit',event=>{
 event.preventDefault();if(!open||busy||completed)return;
 error.hidden=true;
 if(!picked()){fail('請先選擇要參加的場次。');sessionBox.scrollIntoView({block:'center'});return;}
 if(!form.reportValidity())return;
 const data=Object.fromEntries(new FormData(form));
 data.consent=form.elements.consent.checked;
 data.phone=String(data.phone).replace(/[ -]/g,'');data.email=String(data.email).trim().toLowerCase();
 if(!/^(09\d{8}|\+8869\d{8})$/.test(data.phone)){fail('請確認手機號碼，例：0912-345-678。');form.elements.phone.focus();return;}
 if(!captcha||!captcha.token()){fail('請先完成「我不是機器人」驗證。');return;}
 const params=new URLSearchParams(location.search);
 Object.assign(data,{submissionId:requestId,token,startedAt,privacyVersion:EVENT.privacyVersion,source:['utm_source','utm_medium','utm_campaign'].map(k=>params.get(k)).filter(Boolean).join(' / ')||'活動報名頁',recaptchaToken:captcha.token()});
 delete data['g-recaptcha-response'];
 busy=true;button.disabled=true;button.textContent='正在送出，請稍候…';
 callBackend('submit',data).then(result=>{
  busy=false;
  if(result&&result.ok){
   completed=true;button.textContent='報名已收到';
   const put=(id,v)=>{document.getElementById(id).textContent=v;};
   put('receipt-id',result.registrationId);put('receipt-child',data.childName);put('receipt-session',data.session);put('receipt-email',data.email);
   dialog.showModal();
  }else{captcha.reset();button.disabled=false;button.innerHTML='重新送出報名 <span>→</span>';fail(result?.message||'暫時無法完成報名，請稍後再試。');}
 }).catch(()=>{
  captcha.reset();busy=false;button.disabled=false;button.innerHTML='重新送出報名 <span>→</span>';
  fail('連線中斷，尚未確認是否送出成功。請重新勾選驗證後再送出；系統會依報名編號避免重複登記。');
 });
});
dialog.querySelectorAll('.close,.dismiss').forEach(el=>el.addEventListener('click',()=>dialog.close()));
form.addEventListener('focusout',e=>{if(e.target.matches('input:not([type=checkbox]),select,textarea'))e.target.classList.add('touched');});
