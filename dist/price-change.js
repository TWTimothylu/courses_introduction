// 2027 學費調整：2027-03-11 00:00（台灣時間）起，把 [data-price-new] 換成新價、隱藏 [data-price-notice]。
// 日期須與 scripts/price-change.json 相同（build-course-pages.mjs 會檢查）。建置日期已過生效日時，頁面直接輸出新價，此檔不再有作用。
(() => {
  const effective = Date.parse('2027-03-11T00:00:00+08:00');
  let timer;
  window.syncPriceChange = () => {
    clearTimeout(timer);
    const remaining = effective - Date.now();
    if (remaining <= 0) {
      document.querySelectorAll('[data-price-new]').forEach(el => { el.textContent = el.dataset.priceNew; });
      document.querySelectorAll('[data-price-notice]').forEach(el => { el.hidden = true; });
      return;
    }
    // 頁面開著跨過午夜時也會切換；setTimeout 上限約 24.8 天，超過就分段等待。
    timer = setTimeout(window.syncPriceChange, Math.min(remaining, 2147483000));
  };
  window.addEventListener('pageshow', window.syncPriceChange);
  document.addEventListener('visibilitychange', window.syncPriceChange);
  window.syncPriceChange();
})();
