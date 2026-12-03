import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {renderHome,renderCourse,card,publicCamps} from '../public/render.js';
const allCamps=JSON.parse(fs.readFileSync('data/camps.json')),camps=publicCamps(allCamps);
test('build exposes complete crawlable content and distinct metadata without JavaScript',()=>{
 execFileSync(process.execPath,['scripts/build.mjs']);
 const descriptions=new Set();
 for(const file of ['index.html',...camps.map(c=>`course-${c.id}.html`)]){
 const html=fs.readFileSync('dist/'+file,'utf8');
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 assert.ok(html.includes('台北市萬華區莒光路347巷20號1樓'));
 assert.ok(html.includes('register.html'));
 assert.ok(!html.includes('正在載入營隊資訊'));
 assert.ok(html.includes('rel="canonical"'));
 assert.ok(!html.includes('noindex'));
 descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
 JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
 }
 assert.equal(descriptions.size,4);
 const home=fs.readFileSync('dist/index.html','utf8');
 for(const c of camps){assert.ok(home.includes(`href="course-${c.id}.html"`));const html=fs.readFileSync(`dist/course-${c.id}.html`,'utf8');for(const p of [].concat(c.description))assert.ok(html.includes(p));for(const day of c.schedule)assert.ok(html.includes(day[0]));}
 const map=fs.readFileSync('dist/sitemap.xml','utf8');assert.equal((map.match(/<loc>/g)||[]).length,4);assert.ok(!map.includes('register.html'));
 assert.ok(fs.readFileSync('dist/register.html','utf8').includes('noindex,follow'));
});
test('shared templates show regular prices without expired promotions',()=>{
 for(const c of camps){assert.ok(renderCourse(c).includes('data-base-price'));for(const html of [card(c),renderCourse(c),renderCourse(c,undefined,true)]){assert.ok(html.includes('營隊費用'));assert.ok(!/早鳥|price-countdown|<del/.test(html));for(const p of c.plans)assert.ok(html.includes(p.price.toLocaleString('zh-TW')));}}
 assert.equal((renderHome(camps).match(/<article /g)||[]).length,3);
});

test('retired essential camp is hidden and forwards to the robot camp',()=>{
 execFileSync(process.execPath,['scripts/build.mjs']);
 const html=fs.readFileSync('dist/course-essential.html','utf8');
 assert.ok(html.includes('noindex,follow'));assert.ok(html.includes('window.location.replace'));assert.ok(html.includes('course-robot.html'));
 const visible=['index.html','course-robot.html','course-rc.html','course-scratch.html','register.html','camps.json','sitemap.xml'].map(f=>fs.readFileSync('dist/'+f,'utf8')).join('');
 for(const stale of ['小小樂高工程師','SPIKE Essential','一至二年級','course-essential'])assert.ok(!visible.includes(stale),stale);
 assert.ok(!fs.readFileSync('backend/Catalog.gs','utf8').includes('"essential"'));
 const robot=fs.readFileSync('dist/course-robot.html','utf8');
 for(const s of ['AI 的第一步：讓機器人自己感測、判斷、行動','robot-loop.webm','robot-loop.mp4','robot-poster.jpg','playsinline','孩子沒寫過程式，跟得上嗎？','og:image" content="https://www.creativstacks.info/camps/2027-winter/assets/robot-ad.webp'])assert.ok(robot.includes(s),s);
 assert.ok(!/AI 機器人|樂高 AI/.test(robot));
});
