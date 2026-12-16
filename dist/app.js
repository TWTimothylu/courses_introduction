const coursePhotos={"essential":{"asset":"essential-class","note":"簡易樂高機器人班・課堂實拍","alt":"孩子在電腦與積木作品之間操作、測試","large":1280},"prime":{"asset":"prime-build","note":"樂高機器人課堂實拍","alt":"孩子近距離觀察手中的樂高機器人","large":1200},"scratch":{"asset":"scratch-create","note":"Scratch 課堂實拍","alt":"孩子在筆電上操作 Scratch 角色與程式","large":1200},"robot-python":{"asset":"robot-build","note":"機器人課堂情境，非 Python 課堂實拍","alt":"孩子動手組裝桌上的樂高機器人","large":1200},"python":{"asset":"coding-space","note":"Scratch 課堂情境，非 Python 課堂實拍","alt":"孩子在教室的筆電前操作 Scratch 程式","large":1200}};
const courses=[{"id":"essential","name":"簡易樂高機器人班","tag":"第一台機器人","line":"喜歡動手，就從積木開始。","min":1,"max":3,"group":"1-3","grade":"1–3 年級｜小一 — 小三","price":"6,600","features":["組裝機器人，認識簡單機械","用圖像指令，練習程式邏輯","設計與改裝，實現自己的想法"],"equipment":"無需自備教具","detail":"使用 LEGO Spike Essential。透過組裝與圖像程式，練習空間認知、機械原理與解決問題。"},{"id":"prime","name":"樂高機器人班","tag":"動手解決真實任務","line":"讓自己造的機器人，聽懂指令。","min":3,"max":7,"group":"3-7","grade":"3–7 年級｜小三 — 國一","price":"7,800","features":["設計機構，學習機械原理","積木式程式，控制機器人動作","拆解任務，測試並改良作品"],"equipment":"第一期免費提供教具","detail":"使用 LEGO Spike Prime。第二期起需自備教具，或每期加收 2,000 元使用教室教具。自備教具享三期、每期 1,200 元課程費折扣。"},{"id":"scratch","name":"Scratch 程式班","tag":"自己的遊戲，自己設計","line":"把玩遊戲的熱情，變成創作力。","min":3,"max":7,"group":"3-7","grade":"3–7 年級｜小三 — 國一","price":"7,800","features":["設計角色、關卡與道具","用積木程式，建立遊戲規則","創作遊戲，練習邏輯與除錯"],"equipment":"無需自備教具","detail":"使用 Scratch，在遊戲創作中練習程式邏輯與運算思維，結合電腦繪圖，讓孩子設計自己的角色與作品。"},{"id":"robot-python","name":"樂高機器人 Python 班","tag":"讓程式走進真實世界","line":"用文字程式，挑戰更進階的機器人。","min":6,"max":12,"group":"6-12","grade":"6–12 年級｜小六 — 高三","price":"7,800","features":["Python 語法與函式","控制感測器與馬達","自走車、機械手臂等專題挑戰"],"equipment":"第一期免費提供教具","detail":"使用 LEGO Spike Prime 與 Pybricks Python。第二期起自備教具享三期、每期 1,200 元折扣；使用教室教具則每期加收 2,000 元。"},{"id":"python","name":"Python 程式班","tag":"從邏輯走向文字程式","line":"寫出自己的小工具，解決生活問題。","min":6,"max":12,"group":"6-12","grade":"6–12 年級｜小六 — 高三","price":"7,800","features":["變數、條件、迴圈與函式","資料結構、演算法與除錯","小遊戲、自動化工具與爬蟲入門"],"equipment":"需自備 Windows 或 macOS 筆電","detail":"從基礎語法到資料結構，以情境題與專題實作練習問題拆解，逐步建立獨立編寫程式的能力。"}];
// 2027 學費調整（見 ../PRICING_UPDATE_2027.md）：生效日前顯示原價＋預告，生效後直接顯示新價。須與 scripts/price-change.json 相同（建置時檢查）。
const priceChange={"effective":"2027-03-11T00:00:00+08:00","prices":{"essential":"7,200","prime":"8,400","scratch":"8,400","robot-python":"8,400","python":"8,400"}};
const priceIsNew=()=>Date.now()>=Date.parse(priceChange.effective);
const currentPrice=c=>priceIsNew()?priceChange.prices[c.id]:c.price;
const cardPrice=c=>priceIsNew()?priceChange.prices[c.id]:'<span data-price-new="'+priceChange.prices[c.id]+'">'+c.price+'</span>';

function renderCourses(value='all'){
const list=courses.filter(c=>value==='all'||c.group===value);
document.getElementById('count').textContent=value==='all'?'目前顯示全部 '+list.length+' 門課程。':'已找到 '+list.length+' 門適合 '+value.replace('-', '–')+' 年級的課程。';
document.getElementById('course-cta-label').textContent=value==='all'?'查看全部 '+list.length+' 門課程':'查看 '+list.length+' 門適合課程';
document.getElementById('course-results-title').textContent=value==='all'?'探索全部 '+list.length+' 門課程。':value.replace('-', '–')+' 年級，適合的課程。';
document.getElementById('course-grid').innerHTML=list.map(c=>'<article class="course"><figure class="course-card-photo"><img src="assets/'+coursePhotos[c.id].asset+'-640.webp" srcset="assets/'+coursePhotos[c.id].asset+'-640.webp 640w, assets/'+coursePhotos[c.id].asset+'-'+coursePhotos[c.id].large+'.webp '+coursePhotos[c.id].large+'w" sizes="(max-width:650px) calc(100vw - 44px), (max-width:1000px) 45vw, 380px" width="640" height="480" loading="lazy" decoding="async" alt="'+coursePhotos[c.id].alt+'"><figcaption>'+coursePhotos[c.id].note+'</figcaption></figure><div class="course-top"><span class="course-tag">'+c.tag+'</span><h3>'+c.name+'</h3><p>'+c.line+'</p><p class="class-size">6 人以下小班教學</p></div><div class="course-body"><span class="grade-label">'+c.grade+'</span><ul>'+c.features.map(f=>'<li>'+f+'</li>').join('')+'</ul><p class="price">NT$ '+cardPrice(c)+' <small>/ 12 堂・每堂 1.5 小時</small></p>'+(priceIsNew()?'':'<p class="price-change" data-price-notice>2027/3/11 起調整為 NT$ '+priceChange.prices[c.id]+'<span>（3/10 前報名維持原價）</span></p>')+(['prime','scratch'].includes(c.id)?'<a class="offer-course-link" href="#new-student-offer" data-new-student-offer hidden>指定時段｜新生首期 12 堂 $5,000 →</a>':'')+'<p class="equipment">'+c.equipment+'</p><a class="course-detail-link" href="course-'+c.id+'.html?grade='+encodeURIComponent(value)+'" aria-label="認識'+c.name+'">認識這門課 <span aria-hidden="true">→</span></a><a class="button" href="trial.html?course='+c.id+'" aria-label="預約'+c.name+'免費體驗">預約免費體驗 ↗</a></div></article>').join('');
if (typeof window !== 'undefined') window.syncNewStudentOffer?.();
return list.map(c=>({name:c.name,grades:c.grade,price:currentPrice(c)}));
}
const gradeControl=[...document.querySelectorAll('.grade-chips input')];
const validGroups=['all','1-3','3-7','6-12'];
let currentGroup=new URLSearchParams(location.search).get('grade');
if(!validGroups.includes(currentGroup)){try{currentGroup=sessionStorage.getItem('course-grade');}catch{}}
if(!validGroups.includes(currentGroup))currentGroup='all';
const syncGradeControls=()=>gradeControl.forEach(input=>{input.checked=input.value===currentGroup;});
const finderCta=document.querySelector('.course-finder-cta');
gradeControl.forEach(input=>input.addEventListener('change',()=>{
if(!input.checked||!validGroups.includes(input.value))return;
currentGroup=input.value;
try{sessionStorage.setItem('course-grade',currentGroup);}catch{}
const url=new URL(location.href);url.searchParams.set('grade',currentGroup);history.replaceState(null,'',url);
syncGradeControls();
renderCourses(currentGroup);
// Draw the eye to the next step after choosing in the hero.
if(finderCta&&input.name==='grade'){finderCta.classList.remove('nudge');void finderCta.offsetWidth;finderCta.classList.add('nudge');}
}));
syncGradeControls();
renderCourses(currentGroup);
window.addEventListener('pageshow',()=>{syncGradeControls();renderCourses(currentGroup);});
document.querySelectorAll('video').forEach(v=>v.addEventListener('play',()=>document.querySelectorAll('video').forEach(other=>{if(other!==v)other.pause()})));

// Homepage navigation and motion enhancements. Everything stays usable without them.
(()=>{
const header=document.querySelector('.site-header');
if(!header)return;
const nav=header.querySelector('nav');
const toggle=header.querySelector('.menu-toggle');
const updateHeader=()=>header.classList.toggle('is-scrolled',window.scrollY>8&&header.getBoundingClientRect().top<=0);
window.addEventListener('scroll',updateHeader,{passive:true});
updateHeader();
if(toggle&&nav){
toggle.hidden=false;
const setMenu=open=>{header.classList.toggle('menu-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'關閉選單':'開啟選單');};
toggle.addEventListener('click',()=>setMenu(toggle.getAttribute('aria-expanded')!=='true'));
nav.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false);});
document.addEventListener('click',e=>{if(!header.contains(e.target))setMenu(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){setMenu(false);toggle.focus();}});
}
if(!('IntersectionObserver' in window))return;
const links=new Map([...nav.querySelectorAll('a[href^="#"]')].map(link=>[link.getAttribute('href').slice(1),link]));
const visible=new Set();
const spy=new IntersectionObserver(entries=>{
entries.forEach(entry=>entry.isIntersecting?visible.add(entry.target.id):visible.delete(entry.target.id));
links.forEach((link,id)=>visible.has(id)?link.setAttribute('aria-current','true'):link.removeAttribute('aria-current'));
},{rootMargin:'-45% 0px -54% 0px'});
links.forEach((link,id)=>{const section=document.getElementById(id);if(section)spy.observe(section);});
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('in');reveal.unobserve(entry.target);}}),{rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.offer-card,.camp-banner,.section-heading,.video-grid figure,.results>*,.closing .wrap').forEach(el=>{
if(el.getBoundingClientRect().top<window.innerHeight)return;
el.classList.add('reveal');reveal.observe(el);
});
})();
