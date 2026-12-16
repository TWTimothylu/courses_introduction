// 2027 學費調整：檢查 price-change.js 在台灣時間 2027-03-11 午夜切換新價、隱藏公告，以及首頁卡片在生效前後的輸出。
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const cfg = JSON.parse(read('scripts/price-change.json'));
const effective = Date.parse(cfg.effective);
assert.equal(effective, Date.parse('2027-03-10T16:00:00Z'), 'Effective at Taiwan midnight');

// Client switch on an open page.
let now = effective - 5000;
const prices = [{ textContent: '7,800', dataset: { priceNew: '8,400' } }, { textContent: '6,600', dataset: { priceNew: '7,200' } }];
const notices = [{ hidden: false }, { hidden: false }];
let scheduled;
const window = { addEventListener() {} };
vm.runInNewContext(read('dist/price-change.js'), {
  window, Date: { parse: Date.parse, now: () => now },
  document: { querySelectorAll: s => s === '[data-price-new]' ? prices : s === '[data-price-notice]' ? notices : [], addEventListener() {} },
  clearTimeout() {}, setTimeout(fn, delay) { scheduled = { fn, delay }; }
});
assert.deepEqual(prices.map(p => p.textContent), ['7,800', '6,600'], 'Old price before midnight');
assert.ok(notices.every(n => !n.hidden), 'Notice visible before midnight');
assert.equal(scheduled.delay, 5000, 'Switch scheduled for midnight');
now = effective;
scheduled.fn();
assert.deepEqual(prices.map(p => p.textContent), ['8,400', '7,200'], 'New price from midnight');
assert.ok(notices.every(n => n.hidden), 'Notice hidden from midnight');

// Long waits are split below the setTimeout limit.
now = Date.parse('2026-12-16T12:00:00+08:00');
window.syncPriceChange();
assert.ok(scheduled.delay <= 2147483647, 'Delay within setTimeout limit');

// Homepage cards rendered by app.js before and after the effective date.
const renderCards = at => {
  const elements = {};
  const ctx = { document: { getElementById: id => elements[id] ??= { textContent: '', innerHTML: '' } }, Date: class extends Date { static now() { return at; } } };
  vm.runInNewContext(read('dist/app.js').split('const gradeControl=')[0] + "\nrenderCourses('all');", ctx, { timeout: 1000 });
  return elements['course-grid'].innerHTML;
};
const before = renderCards(effective - 1), after = renderCards(effective);
assert.equal((before.match(/data-price-notice/g) || []).length, 5, 'Five card notices before');
assert.match(before, /<span data-price-new="7,200">6,600<\/span>/);
assert.ok(!after.includes('data-price') && !after.includes('price-change'), 'No notice after');
assert.equal((after.match(/NT\$ 8,400 /g) || []).length, 4);
assert.equal((after.match(/NT\$ 7,200 /g) || []).length, 1);
console.log('Price change passed: Taiwan midnight switch, notices hidden, homepage cards before and after.');
