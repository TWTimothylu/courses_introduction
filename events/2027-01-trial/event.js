// 活動頁主視覺輪播：左右按鈕、圓點、每 5 秒自動換一張（滑鼠停留或減少動態時暫停）
document.querySelectorAll('[data-carousel]').forEach((box) => {
  const track = box.querySelector('.ev-track');
  const slides = [...track.children];
  const dots = box.querySelector('.ev-dots');
  let index = 0;
  let timer = null;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const buttons = slides.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `第 ${i + 1} 張`);
    b.addEventListener('click', () => { go(i); restart(); });
    dots.append(b);
    return b;
  });

  function mark(i) {
    index = i;
    buttons.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'));
  }
  function go(i) {
    const n = (i + slides.length) % slides.length;
    // While a button-triggered smooth scroll is moving, ignore scroll events so quick repeated clicks are not undone.
    target = n; targetUntil = Date.now() + 900;
    track.scrollTo({ left: slides[n].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
    mark(n);
  }
  let target = null, targetUntil = 0;
  function restart() {
    clearInterval(timer);
    if (!reduce) timer = setInterval(() => go(index + 1), 5000);
  }

  box.querySelector('.ev-prev').addEventListener('click', () => { go(index - 1); restart(); });
  box.querySelector('.ev-next').addEventListener('click', () => { go(index + 1); restart(); });
  track.addEventListener('scroll', () => {
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (target !== null && Date.now() < targetUntil) { if (i === target) target = null; return; }
    target = null;
    if (i !== index) mark(i);
  }, { passive: true });
  box.addEventListener('mouseenter', () => clearInterval(timer));
  box.addEventListener('mouseleave', restart);
  box.addEventListener('focusin', () => clearInterval(timer));
  box.addEventListener('focusout', restart);

  mark(0);
  restart();
});
