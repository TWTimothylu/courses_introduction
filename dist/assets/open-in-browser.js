// 在 LINE、Facebook、Instagram 等 App 的內建瀏覽器開啟時，提示改用手機的預設瀏覽器。
// 由 scripts/build-site.mjs 加到所有公開頁面。一般瀏覽器不會看到，也不會加入任何畫面。按「留在這裡繼續看」後，同一次瀏覽不再提示。
(() => {
  const ua = navigator.userAgent;
  const android = /Android/i.test(ua);
  const app = /\bLine\//i.test(ua) ? 'LINE'
    : /Instagram/i.test(ua) ? 'Instagram'
    : /Barcelona/i.test(ua) ? 'Threads'
    : /FBAN|FBAV|FB_IAB|MessengerForiOS/i.test(ua) ? 'Facebook'
    : /MicroMessenger/i.test(ua) ? '微信'
    : android && /; wv\)/.test(ua) ? 'App' : '';
  if (!app) return;
  const KEY = 'open-in-browser-dismissed';
  try { if (sessionStorage.getItem(KEY)) return; } catch { /* 無法使用儲存空間時照常提示 */ }

  const clean = new URL(location.href);
  clean.searchParams.delete('openExternalBrowser');
  // LINE：官方網址參數，會交給預設瀏覽器。Android 其他 App：用 intent 開啟。iOS 其他 App 沒有可靠的直接開啟方式。
  let openUrl = '';
  if (app === 'LINE') { const u = new URL(clean); u.searchParams.set('openExternalBrowser', '1'); openUrl = u.href; }
  else if (android) openUrl = 'intent://' + clean.host + clean.pathname + clean.search + '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end';

  const style = document.createElement('style');
  style.textContent = `
.oib{position:fixed;inset:auto 0 0;width:100%;max-width:480px;max-height:94vh;margin:0 auto;padding:0;border:0;border-radius:26px 26px 0 0;background:#fff;color:#152640;overflow:auto;z-index:100;box-shadow:0 -12px 50px #0b172b40;font-size:16px;line-height:1.65}
.oib::backdrop{background:#0f1c30a6}
.oib[open]{animation:oib-up .32s cubic-bezier(.2,.8,.2,1)}
@keyframes oib-up{from{transform:translateY(40px);opacity:0}}
.oib-body{padding:30px 24px calc(18px + env(safe-area-inset-bottom))}
.oib-tag{display:inline-block;margin:0 0 10px;padding:4px 12px;border-radius:30px;background:#fff0e7;color:#a33a0d;font-size:13px;font-weight:700}
.oib h2{margin:0 0 8px;font-size:25px;line-height:1.35;letter-spacing:-.4px}
.oib h2:focus{outline:0}
.oib-text{margin:0 0 18px;color:#566274}
.oib-steps{list-style:none;margin:0 0 18px;padding:0;display:grid;gap:8px}
.oib-steps li{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:14px;background:#f3f6fa;font-size:15px}
.oib-steps b{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#152640;color:#fff;font-size:13px}
.oib-btn{display:flex;width:100%;min-height:54px;align-items:center;justify-content:center;padding:10px 18px;border:1px solid #cfd8e3;border-radius:14px;background:#fff;color:#152640;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
.oib-btn+.oib-btn{margin-top:10px}
.oib-btn.is-main{border-color:#b94413;background:#b94413;color:#fff;font-size:17px}
.oib-btn:focus-visible,.oib-stay:focus-visible{outline:3px solid #2771d8;outline-offset:3px}
.oib-stay{display:block;width:100%;min-height:44px;margin-top:8px;border:0;background:none;color:#566274;font:inherit;font-size:15px;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
.oib-help{margin:12px 0 0;color:#566274;font-size:13px;text-align:center}
@media(min-width:700px){.oib{inset:0;margin:auto;height:fit-content;border-radius:26px}}
@media(prefers-reduced-motion:reduce){.oib[open]{animation:none}}`;
  document.head.append(style);

  const where = app === 'App' ? ' App ' : ` ${app} `;
  const box = document.createElement('dialog');
  box.className = 'oib';
  box.setAttribute('aria-labelledby', 'oib-title');
  box.innerHTML = `<div class="oib-body"><p class="oib-tag">你正在${where}裡瀏覽</p>
<h2 id="oib-title" tabindex="-1">請用手機的<br>預設瀏覽器開啟</h2>
<p class="oib-text">在 App 裡，部分內容可能無法正常顯示。改用預設瀏覽器（如 Safari 或 Chrome），瀏覽更完整。</p>
${openUrl ? '<a class="oib-btn is-main" data-open>用預設瀏覽器開啟</a>' : '<ol class="oib-steps"><li><b>1</b><span>點畫面角落的「⋯」選單</span></li><li><b>2</b><span>選擇用瀏覽器開啟</span></li></ol>'}
<button type="button" class="oib-btn${openUrl ? '' : ' is-main'}" data-copy>複製網頁連結</button>
<button type="button" class="oib-stay">留在這裡繼續看</button>
<p class="oib-help" role="status">${openUrl ? '沒有反應？複製連結，再貼到瀏覽器的網址列。' : '也可以複製連結，再貼到瀏覽器的網址列。'}</p></div>`;
  if (openUrl) box.querySelector('[data-open]').href = openUrl;

  const html = document.documentElement;
  const close = () => {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* 略過 */ }
    html.style.overflow = ''; box.remove();
  };
  box.querySelector('.oib-stay').addEventListener('click', close);
  box.addEventListener('cancel', close);
  box.querySelector('[data-copy]').addEventListener('click', async (e) => {
    let ok = false;
    try { await navigator.clipboard.writeText(clean.href); ok = true; } catch {
      const t = document.createElement('textarea');
      t.value = clean.href; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;opacity:0';
      box.append(t); t.select(); t.setSelectionRange(0, t.value.length);
      try { ok = document.execCommand('copy'); } catch { /* 略過 */ }
      t.remove();
    }
    e.target.textContent = ok ? '已複製 ✓' : '複製網頁連結';
    box.querySelector('.oib-help').textContent = ok ? '打開 Safari 或 Chrome，貼到網址列就可以看了。' : '無法自動複製，請從 App 的選單選擇用瀏覽器開啟。';
  });

  document.body.append(box);
  html.style.overflow = 'hidden';
  if (box.showModal) box.showModal(); else box.setAttribute('open', '');
  box.querySelector('h2').focus();
})();
