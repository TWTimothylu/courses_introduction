// 認識課程：往下滑組裝樂高機器人（WebGL，不用外部套件）
// 1. 滑動時照 Studio 2.0 的步驟一塊塊組起來，往回滑會拆回去
// 2. 組好後機器人原地轉一圈、開出去繞一大圈再開回原位，播放期間暫停捲動（約 6 秒，可按「跳過動畫」）
// 3. 同一個瀏覽器只播一次；看過、減少動態效果、或不支援 WebGL 時直接顯示完成圖
const KEY = 'ev-robot-built-v1';
const box = document.querySelector('[data-robot-build]');

if (box) init(box);

function init(box) {
  const stage = box.querySelector('.ev-build-stage');
  const canvas = box.querySelector('canvas');
  const label = box.querySelector('.ev-build-step');
  const bar = box.querySelector('.ev-build-bar i');
  const skip = box.querySelector('.ev-build-skip');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) { /* 無痕模式：當作沒看過 */ }
  if (new URLSearchParams(location.search).get('robot') === 'replay') seen = false; // 測試用：?robot=replay 重播
  if (seen || reduce) return; // 保持靜態完成圖

  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl || !gl.getExtension('OES_element_index_uint')) return;

  box.classList.add('is-live'); // 這時才把區塊拉長、顯示畫布
  let model = null; let ready = false;
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting) && !model) {
      model = import('./robot-model.js?v=20261218b').then((m) => { setup(m.default); ready = true; draw(); });
    }
  }, { rootMargin: '600px 0px' });
  io.observe(box);

  // ---------- WebGL ----------
  const VS = `attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat4 M;uniform mat4 VP;uniform float a;varying vec3 vn;varying vec3 vc;varying vec3 vw;
void main(){vec4 w=M*vec4(p*0.25,1.0);vw=w.xyz;vn=mat3(M)*n;vc=c;gl_Position=VP*w;}`;
  const FS = `precision mediump float;varying vec3 vn;varying vec3 vc;varying vec3 vw;uniform float a;uniform vec3 eye;
void main(){vec3 N=normalize(vn);if(!gl_FrontFacing)N=-N;vec3 L=normalize(vec3(-0.45,-1.0,-0.6));vec3 V=normalize(eye-vw);
float d=max(dot(N,L),0.0);float h=0.5-0.5*N.y;vec3 col=vc*(0.34+0.18*h+0.55*d);
col+=pow(max(dot(N,normalize(L+V)),0.0),40.0)*0.22;gl_FragColor=vec4(col*a,a);}`;
  const LVS = `attribute vec3 p;uniform mat4 M;uniform mat4 VP;void main(){gl_Position=VP*M*vec4(p*0.25,1.0);gl_Position.z-=0.0006*gl_Position.w;}`;
  const LFS = `precision mediump float;uniform vec3 c;uniform float a;void main(){gl_FragColor=vec4(c*a,a);}`;
  function prog(vs, fs) {
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr);
    const u = {}; const at = {};
    for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; u[n] = gl.getUniformLocation(pr, n); }
    for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(pr, i).name; at[n] = gl.getAttribLocation(pr, n); }
    return { pr, u, at };
  }
  const P = prog(VS, FS); const PL = prog(LVS, LFS);
  const b64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));
  const hex = (h) => [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  function buf(target, data) { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; }

  let meshes = []; let parts = []; let steps = 1; let center = [0, 0, 0]; let radius = 150; let wheels = [];
  function setup(d) {
    steps = d.steps;
    meshes = d.meshes.map((m) => {
      const pos = new Int16Array(b64(m.pos).buffer); const ci = b64(m.col);
      const rgb = new Uint8Array(ci.length * 3);
      const pal = m.pal.map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
      ci.forEach((k, i) => { rgb.set(pal[k], i * 3); });
      const idx = m.big ? new Uint32Array(b64(m.idx).buffer) : new Uint16Array(b64(m.idx).buffer);
      const edges = new Int16Array(b64(m.edges).buffer);
      // 法線：每個頂點累加相鄰三角形的面法線（烘焙時已在折角處拆開頂點）
      const nf = new Float32Array(pos.length);
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
        const u = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]];
        const v = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
        const n = cross(u, v);
        for (const k of [a, b, c]) { nf[k] += n[0]; nf[k + 1] += n[1]; nf[k + 2] += n[2]; }
      }
      const nb = new Int8Array(pos.length);
      for (let i = 0; i < nf.length; i += 3) { const l = Math.hypot(nf[i], nf[i + 1], nf[i + 2]) || 1; nb[i] = nf[i] / l * 127; nb[i + 1] = nf[i + 1] / l * 127; nb[i + 2] = nf[i + 2] / l * 127; }
      return {
        pos: buf(gl.ARRAY_BUFFER, pos), nor: buf(gl.ARRAY_BUFFER, nb), col: buf(gl.ARRAY_BUFFER, rgb),
        idx: buf(gl.ELEMENT_ARRAY_BUFFER, idx), count: idx.length, type: m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
        edges: buf(gl.ARRAY_BUFFER, edges), ecount: edges.length / 3, edge: hex(m.edge === '333333' ? '1b1b1b' : m.edge), name: m.name, raw: pos,
      };
    });
    parts = d.parts.map((p) => ({ ...p, M: ldraw(p.m) }));
    // 模型範圍（用零件位置估算）
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of parts) {
      const r = meshes[p.mesh].raw;
      for (let i = 0; i < r.length; i += 3 * 7) {
        const v = mulv(p.M, [r[i] / 4, r[i + 1] / 4, r[i + 2] / 4]);
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); }
      }
    }
    center = lo.map((v, k) => (v + hi[k]) / 2);
    radius = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2;
    groundY = hi[1];
    wheels = parts.filter((p) => /^39367/.test(meshes[p.mesh].name)).map((p) => [p.m[1], p.m[2]]);
    wheelR = Math.max(10, groundY - (wheels[0] ? wheels[0][0] : groundY - 70));
  }
  let groundY = 0; let wheelR = 70;

  // ---------- 矩陣（column-major, 4x4） ----------
  function ldraw(m) { return [m[3], m[6], m[9], 0, m[4], m[7], m[10], 0, m[5], m[8], m[11], 0, m[0], m[1], m[2], 1]; }
  function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function mulv(m, v) { return [0, 1, 2].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]); }
  const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const RX = (t) => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const RY = (t) => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  function persp(f, asp, n, fa) { const t = 1 / Math.tan(f / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]; }
  function look(e, c, up) {
    const z = norm(sub(e, c)); const x = norm(cross(up, z)); const y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const clamp = (t) => Math.max(0, Math.min(1, t));

  // ---------- 狀態 ----------
  let progress = 0; // 0..1 組裝進度
  let drive = null; // { t0 } 播放開走動畫中
  let done = false;

  function scrollProgress() {
    const r = box.getBoundingClientRect();
    const total = box.offsetHeight - stage.offsetHeight;
    return total > 0 ? clamp(-r.top / total) : 1;
  }
  const BUILD_END = 0.86; // 進度到這裡組好；再往下一點觸發開走
  function onScroll() {
    if (done || drive) return;
    const p = scrollProgress();
    progress = clamp(p / BUILD_END);
    if (p >= 0.9 && ready) startDrive();
    draw();
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { draw(); }, { passive: true });

  // 播放開走動畫時鎖住捲動
  const stop = (e) => { if (drive) e.preventDefault(); };
  const keys = (e) => { if (drive && [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'End', 'Home'].includes(e.key)) e.preventDefault(); };
  addEventListener('wheel', stop, { passive: false });
  addEventListener('touchmove', stop, { passive: false });
  addEventListener('keydown', keys);

  function startDrive() {
    progress = 1; drive = { t0: performance.now() };
    box.classList.add('is-driving');
    const lockY = scrollY; drive.lockY = lockY;
    requestAnimationFrame(tick);
  }
  const DRIVE_MS = 6000;
  window.__robotFrame = (ms) => { if (ready) draw(ms); }; // 測試用：畫出開走動畫的某一格
  function tick(now) {
    if (!drive) return;
    if (scrollY !== drive.lockY) scrollTo(0, drive.lockY);
    const t = now - drive.t0;
    draw(t);
    if (t < DRIVE_MS) requestAnimationFrame(tick); else finish();
  }

  function finish() {
    if (done) return;
    done = true; drive = null; progress = 1;
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* 忽略 */ }
    // 把拉長的捲動區收回，畫面上的機器人位置不跳動
    const before = stage.getBoundingClientRect().top;
    box.classList.remove('is-driving');
    box.classList.add('is-done');
    const after = stage.getBoundingClientRect().top;
    scrollBy(0, after - before);
    label.textContent = '完成！';
    draw();
  }
  skip.addEventListener('click', () => { drive = null; finish(); });

  // ---------- 繪製 ----------
  function draw(driveT) {
    if (!ready) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // 進度 → 第幾步、步內進度
    const sp = progress * steps;
    const cur = Math.min(steps - 1, Math.floor(sp));
    const frac = progress >= 1 ? 1 : sp - cur;
    if (!done) {
      label.textContent = `步驟 ${Math.min(steps, cur + 1)} / ${steps}`;
      bar.style.transform = `scaleX(${progress})`;
    }

    // 開走動畫（時間軸，秒）：原地轉一圈 → 往前開出去繞一大圈 → 開回原位
    // 0–1.8 原地轉 360°｜1.8–2.1 停一下｜2.1–5.6 繞圈｜鏡頭在繞圈時拉遠、拉高，最後回來
    let yaw = 0; let ox = 0; let oz = 0; let sMid = 0; let camK = 0;
    if (driveT !== undefined) {
      const s = driveT / 1000;
      if (s < 1.8) yaw = ease(s / 1.8) * Math.PI * 2;
      else if (s >= 2.1) {
        const phi = ease((s - 2.1) / 3.5) * Math.PI * 2; // 繞圈：車頭方向轉了多少
        const Rc = radius * 1.4; // 繞圈半徑
        yaw = phi; ox = Rc * (Math.cos(phi) - 1); oz = -Rc * Math.sin(phi); sMid = Rc * phi;
      }
      camK = s < 1.9 ? 0 : s < 5.2 ? ease((s - 1.9) / 0.7) : 1 - ease((s - 5.2) / 0.6);
    }

    // 鏡頭：組裝時慢慢繞 1/4 圈
    const az = (done ? 1 : progress) * -0.9 + 0.55; // 弧度
    const el = 0.42 + 0.5 * camK;
    const dist = radius * 2.45 * Math.max(1, 1.25 / (w / h)) * (1 + 1.7 * camK); // 手機直式畫面拉遠
    const look0 = [center[0] - radius * 1.4 * camK, center[1], center[2]]; // 繞圈時看向圓心
    const eye = [look0[0] + Math.sin(az) * Math.cos(el) * dist, look0[1] - Math.sin(el) * dist, look0[2] - Math.cos(az) * Math.cos(el) * dist];
    const V = look(eye, look0, [0, -1, 0]);
    const VP = mul(persp(0.62, w / h, dist * 0.2, dist * 6), V);

    const car = driveT === undefined ? T(0, 0, 0)
      : mul(T(center[0] + ox, 0, center[2] + oz), mul(RY(yaw), T(-center[0], 0, -center[2])));

    for (const p of parts) {
      if (p.step > cur) continue;
      let M = p.M; let alpha = 1;
      if (p.step === cur && !done) {
        const k = ease(frac / 0.8);
        M = mul(T(0, -(1 - k) * radius * 1.4, 0), M);
        alpha = Math.min(1, frac / 0.25);
      }
      if (/^39367/.test(meshes[p.mesh].name)) {
        // 輪子滾動角度 = 這個輪子往前走的距離 / 輪子半徑（轉彎時內外輪不同）
        const th = driveT === undefined ? 0 : (sMid + (p.m[0] - center[0]) * yaw) / wheelR;
        M = mul(T(0, p.m[1], p.m[2]), mul(RX(th), mul(T(0, -p.m[1], -p.m[2]), M)));
      }
      M = mul(car, M);
      const m = meshes[p.mesh];
      gl.useProgram(P.pr);
      gl.uniformMatrix4fv(P.u.M, false, M); gl.uniformMatrix4fv(P.u.VP, false, VP); gl.uniform1f(P.u.a, alpha); gl.uniform3fv(P.u.eye, eye);
      bind(P.at.p, m.pos, 3, gl.SHORT, false); bind(P.at.n, m.nor, 3, gl.BYTE, true); bind(P.at.c, m.col, 3, gl.UNSIGNED_BYTE, true);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.idx);
      gl.drawElements(gl.TRIANGLES, m.count, m.type, 0);
      gl.disableVertexAttribArray(P.at.n); gl.disableVertexAttribArray(P.at.c);
      gl.useProgram(PL.pr);
      gl.uniformMatrix4fv(PL.u.M, false, M); gl.uniformMatrix4fv(PL.u.VP, false, VP); gl.uniform3fv(PL.u.c, m.edge); gl.uniform1f(PL.u.a, alpha * 0.85);
      bind(PL.at.p, m.edges, 3, gl.SHORT, false);
      if (m.ecount) gl.drawArrays(gl.LINES, 0, m.ecount);
    }
  }
  function bind(loc, b, size, type, normalized) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, normalized, 0, 0); }
}
