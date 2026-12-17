import {EVENT} from './config.js?v=20261217';

const form=document.getElementById('event-form'),button=document.getElementById('submit-button'),error=document.getElementById('form-error'),dialog=document.getElementById('success-dialog');
const open=Boolean(EVENT.endpoint);
const requestId=crypto.randomUUID(),startedAt=Date.now();
let token='',busy=false,completed=false,captcha=null;

// Sessions (場次): shown only when config lists them.
if(EVENT.sessions.length){
 const select=form.elements.session;
 for(const s of EVENT.sessions){const o=document.createElement('option');o.value=o.textContent=s;select.append(o);}
 select.required=true;document.getElementById('session-fieldset').hidden=false;
}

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
   document.getElementById('receipt-message').textContent='已收到 '+data.childName+' 的報名（編號 '+result.registrationId+'）。確認信會寄到 '+data.email+'，也請留意垃圾郵件匣。';
   dialog.showModal();
  }else{captcha.reset();button.disabled=false;button.innerHTML='重新送出報名 <span>→</span>';fail(result?.message||'暫時無法完成報名，請稍後再試。');}
 }).catch(()=>{
  captcha.reset();busy=false;button.disabled=false;button.innerHTML='重新送出報名 <span>→</span>';
  fail('連線中斷，尚未確認是否送出成功。請重新勾選驗證後再送出；系統會依報名編號避免重複登記。');
 });
});
dialog.querySelectorAll('.close,.dismiss').forEach(el=>el.addEventListener('click',()=>dialog.close()));
form.addEventListener('focusout',e=>{if(e.target.matches('input:not([type=checkbox]),select,textarea'))e.target.classList.add('touched');});
