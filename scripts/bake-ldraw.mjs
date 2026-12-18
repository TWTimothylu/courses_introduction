// 把 Studio 2.0 匯出的 LDraw 模型（.ldr）烘成網頁用的輕量 3D 資料（robot-model.js）。
// 用法：node scripts/bake-ldraw.mjs <模型.ldr> <輸出.js>
// 零件幾何從本機 Studio 2.0 的 LDraw 零件庫讀取；輸出每個零件的頂點、法線、顏色與步驟編號。
import fs from 'node:fs';
import path from 'node:path';

const [, , inFile, outFile] = process.argv;
if (!inFile || !outFile) { console.error('用法：node scripts/bake-ldraw.mjs <模型.ldr> <輸出.js>'); process.exit(1); }
const LIB = process.env.LDRAW_DIR || 'C:/Program Files/Studio 2.0/ldraw';
const SEARCH = ['UnOfficial/parts', 'UnOfficial/p', 'parts', 'p', 'UnOfficial', '', 'p/48', 'UnOfficial/p/48', 'p/8'].map((d) => path.join(LIB, d));

// ---- 顏色表 ----
const COLORS = {};
for (const line of fs.readFileSync(path.join(LIB, 'LDConfig.ldr'), 'utf8').split(/\r?\n/)) {
  const m = line.match(/!COLOUR\s+\S+\s+CODE\s+(\d+)\s+VALUE\s+#([0-9A-Fa-f]{6})\s+EDGE\s+#([0-9A-Fa-f]{6})/);
  if (m) COLORS[m[1]] = { value: m[2], edge: m[3] };
}
function rgb(code, edge) {
  if (/^0x2/i.test(code)) return code.slice(3, 9);
  // Studio 的橡膠色用 10000＋色號（例：10322 = Medium Azure 橡膠）
  const c = COLORS[code] || COLORS[String(+code - 10000)] || COLORS['71'];
  return edge ? c.edge : c.value;
}

// ---- 讀檔（含 MPD 內的子模型）----
const inline = {};
const fileCache = {};
function splitMpd(text) {
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*0\s+FILE\s+(.+?)\s*$/);
    if (m) { cur = m[1].toLowerCase(); inline[cur] = []; continue; }
    if (/^\s*0\s+NOFILE/.test(line)) { cur = null; continue; }
    if (cur) inline[cur].push(line);
  }
}
// 網頁用低細節：高解析圓柱（48 等分）改用一般 16 等分版本
const LOW = process.env.LDRAW_HIRES ? false : true;
function load(name) {
  let key = name.toLowerCase().replace(/\\/g, '/');
  if (LOW && key.startsWith('48/')) key = key.slice(3);
  if (inline[key]) return inline[key];
  if (fileCache[key]) return fileCache[key];
  for (const dir of SEARCH) {
    const p = path.join(dir, key);
    if (fs.existsSync(p)) { fileCache[key] = fs.readFileSync(p, 'utf8').split(/\r?\n/); return fileCache[key]; }
  }
  throw new Error('找不到零件檔：' + name);
}

// ---- 矩陣 ----
const mul = (a, b) => { // 4x4 row-major as [a..l] 12 numbers: x y z a b c d e f g h i
  const [ax, ay, az, a1, a2, a3, a4, a5, a6, a7, a8, a9] = a;
  const [bx, by, bz, b1, b2, b3, b4, b5, b6, b7, b8, b9] = b;
  return [
    ax + a1 * bx + a2 * by + a3 * bz, ay + a4 * bx + a5 * by + a6 * bz, az + a7 * bx + a8 * by + a9 * bz,
    a1 * b1 + a2 * b4 + a3 * b7, a1 * b2 + a2 * b5 + a3 * b8, a1 * b3 + a2 * b6 + a3 * b9,
    a4 * b1 + a5 * b4 + a6 * b7, a4 * b2 + a5 * b5 + a6 * b8, a4 * b3 + a5 * b6 + a6 * b9,
    a7 * b1 + a8 * b4 + a9 * b7, a7 * b2 + a8 * b5 + a9 * b8, a7 * b3 + a8 * b6 + a9 * b9,
  ];
};
const apply = (m, x, y, z) => [m[0] + m[3] * x + m[4] * y + m[5] * z, m[1] + m[6] * x + m[7] * y + m[8] * z, m[2] + m[9] * x + m[10] * y + m[11] * z];
const det = (m) => m[3] * (m[7] * m[11] - m[8] * m[10]) - m[4] * (m[6] * m[11] - m[8] * m[9]) + m[5] * (m[6] * m[10] - m[7] * m[9]);
const ID = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];

// 把一個零件（遞迴展開）烘成三角形與邊線，座標為零件自己的座標系
function bakePart(name, color) {
  const tris = []; const cols = []; const edges = [];
  (function walk(lines, m, col, invert) {
    let ccw = true; let invNext = false;
    for (const raw of lines) {
      const t = raw.trim().split(/\s+/);
      if (t[0] === '0') {
        if (t[1] === 'BFC') {
          if (t.includes('CW')) ccw = false;
          if (t.includes('CCW')) ccw = true;
          if (t.includes('INVERTNEXT')) invNext = true;
        }
        continue;
      }
      const c = t[1] === '16' ? col : t[1] === '24' ? col + ':e' : t[1];
      if (t[0] === '1') {
        const n = t.slice(2, 14).map(Number);
        const sub = t.slice(14).join(' ');
        const mm = mul(m, n);
        walk(load(sub), mm, c, invert !== invNext !== (det(n) < 0));
        invNext = false;
      } else if (t[0] === '2') {
        const v = t.slice(2, 8).map(Number);
        edges.push(...apply(m, v[0], v[1], v[2]), ...apply(m, v[3], v[4], v[5]));
      } else if (t[0] === '3' || t[0] === '4') {
        const v = t.slice(2).map(Number);
        const pts = [];
        for (let i = 0; i < (t[0] === '3' ? 3 : 4); i++) pts.push(apply(m, v[i * 3], v[i * 3 + 1], v[i * 3 + 2]));
        const flip = (!ccw) !== invert;
        const faces = t[0] === '3' ? [[0, 1, 2]] : [[0, 1, 2], [0, 2, 3]];
        const hex = c.endsWith(':e') ? rgb(c.slice(0, -2), true) : rgb(c, false);
        for (const f of faces) {
          const o = flip ? [f[0], f[2], f[1]] : f;
          for (const k of o) tris.push(...pts[k]);
          cols.push(hex);
        }
      }
    }
  })(load(name), ID, color, false);
  return { tris, cols, edges };
}

// 依折角計算平滑法線，並合併重複頂點成索引網格
// 減面：用 meshoptimizer 的 QEM 簡化（顏色交界會保留）。需先在任一資料夾 npm i meshoptimizer，並以 MESHOPT_DIR 指向該資料夾。
const RATIO = +(process.env.LDRAW_RATIO || 1);
const CELL = 0;
let Simp = null;
if (RATIO < 1) {
  const dir = process.env.MESHOPT_DIR;
  if (!dir) throw new Error('要減面請設定 MESHOPT_DIR');
  const url = 'file:///' + path.join(dir, 'node_modules/meshoptimizer/index.js').replace(/\\/g, '/');
  Simp = (await import(url)).MeshoptSimplifier; await Simp.ready;
}
function simplify({ tris, cols }) {
  if (!Simp) return { tris, cols };
  const outT = []; const outC = [];
  for (const color of [...new Set(cols)]) { // 每種顏色分開簡化，顏色交界不會被吃掉
    const map = new Map(); const pos = []; const idx = [];
    for (let t = 0; t < cols.length; t++) {
      if (cols[t] !== color) continue;
      for (let k = 0; k < 3; k++) {
        const i = t * 9 + k * 3; const key = `${Math.round(tris[i] * 100)},${Math.round(tris[i + 1] * 100)},${Math.round(tris[i + 2] * 100)}`;
        let id = map.get(key); if (id === undefined) { id = pos.length / 3; map.set(key, id); pos.push(tris[i], tris[i + 1], tris[i + 2]); }
        idx.push(id);
      }
    }
    const target = Math.max(3, Math.floor(idx.length * RATIO / 3) * 3);
    const [res] = Simp.simplify(new Uint32Array(idx), new Float32Array(pos), 3, target, +(process.env.LDRAW_ERR || 0.01), process.env.LDRAW_LOCK ? ['LockBorder'] : []);
    for (let i = 0; i < res.length; i += 3) {
      for (let k = 0; k < 3; k++) outT.push(pos[res[i + k] * 3], pos[res[i + k] * 3 + 1], pos[res[i + k] * 3 + 2]);
      outC.push(color);
    }
  }
  return { tris: outT, cols: outC };
}

function simplifyEdges(e) {
  const out = []; const seen = new Set();
  const g = CELL || 0.5;
  const r = (v) => Math.round(v / g) * g;
  for (let i = 0; i < e.length; i += 6) {
    const a = [r(e[i]), r(e[i + 1]), r(e[i + 2])], b = [r(e[i + 3]), r(e[i + 4]), r(e[i + 5])];
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < MIN_EDGE) continue;
    const k1 = a.join() + '|' + b.join(), k2 = b.join() + '|' + a.join();
    if (seen.has(k1) || seen.has(k2)) continue; seen.add(k1);
    out.push(...a, ...b);
  }
  return out;
}
const MIN_EDGE = +(process.env.LDRAW_MIN_EDGE || 3);

function toMesh(src) {
  const { tris, cols } = simplify(src);
  const nt = tris.length / 9;
  const fn = new Float32Array(nt * 3);
  for (let i = 0; i < nt; i++) {
    const p = tris.slice(i * 9, i * 9 + 9);
    const ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2];
    const vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    fn[i * 3] = nx / l; fn[i * 3 + 1] = ny / l; fn[i * 3 + 2] = nz / l;
  }
  const key = (x, y, z) => `${Math.round(x * 10)},${Math.round(y * 10)},${Math.round(z * 10)}`;
  const byPos = new Map();
  for (let i = 0; i < nt; i++) for (let k = 0; k < 3; k++) {
    const kk = key(tris[i * 9 + k * 3], tris[i * 9 + k * 3 + 1], tris[i * 9 + k * 3 + 2]);
    if (!byPos.has(kk)) byPos.set(kk, []);
    byPos.get(kk).push(i);
  }
  const COS = Math.cos(38 * Math.PI / 180);
  const verts = new Map(); const pos = []; const nor = []; const col = []; const idx = []; const pal = [];
  for (let i = 0; i < nt; i++) for (let k = 0; k < 3; k++) {
    const x = tris[i * 9 + k * 3], y = tris[i * 9 + k * 3 + 1], z = tris[i * 9 + k * 3 + 2];
    const kk = key(x, y, z);
    let nx = 0, ny = 0, nz = 0;
    for (const j of byPos.get(kk)) {
      if (fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2] >= COS) { nx += fn[j * 3]; ny += fn[j * 3 + 1]; nz += fn[j * 3 + 2]; }
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    const n = [Math.round(nx / l * 127), Math.round(ny / l * 127), Math.round(nz / l * 127)];
    const vk = kk + '|' + n.join(',') + '|' + cols[i];
    let id = verts.get(vk);
    if (id === undefined) {
      id = pos.length / 3; verts.set(vk, id);
      pos.push(x, y, z); nor.push(...n);
      let pi = pal.indexOf(cols[i]); if (pi < 0) { pi = pal.length; pal.push(cols[i]); }
      col.push(pi);
    }
    idx.push(id);
  }
  return { pos, nor, col, idx, pal };
}

// ---- 主模型：照 STEP 分步，展開子模型 ----
const text = fs.readFileSync(inFile, 'utf8');
splitMpd(text);
const mainName = text.match(/^\s*0\s+FILE\s+(.+?)\s*$/m)[1].toLowerCase();
const parts = [];
(function walkModel(lines, m, step0) {
  let step = step0;
  for (const raw of lines) {
    const t = raw.trim().split(/\s+/);
    if (t[0] === '0' && t[1] === 'STEP') { if (m === ID) step++; continue; }
    if (t[0] !== '1') continue;
    const n = t.slice(2, 14).map(Number);
    const sub = t.slice(14).join(' ').toLowerCase();
    const mm = mul(m, n);
    if (inline[sub]) { walkModel(inline[sub], mm, step); continue; } // 子模型的零件算在同一步
    parts.push({ name: sub, color: t[1], m: mm, step });
  }
})(inline[mainName], ID, 0);
const steps = Math.max(...parts.map((p) => p.step)) + 1;

// 同一種零件＋顏色只烘一次
const meshes = new Map();
const out = { steps, meshes: [], parts: [] };
for (const p of parts) {
  const key = p.name + '#' + p.color;
  if (!meshes.has(key)) {
    const baked = bakePart(p.name, p.color);
    const mesh = toMesh(baked);
    meshes.set(key, out.meshes.length);
    const q = (a) => Buffer.from(new Int16Array(a.map((v) => Math.round(v * 4))).buffer).toString('base64');
    out.meshes.push({
      name: p.name,
      pos: q(mesh.pos),
      col: Buffer.from(new Uint8Array(mesh.col).buffer).toString('base64'),
      idx: Buffer.from((mesh.pos.length / 3 > 65535 ? new Uint32Array(mesh.idx) : new Uint16Array(mesh.idx)).buffer).toString('base64'),
      big: mesh.pos.length / 3 > 65535,
      pal: mesh.pal,
      edge: rgb(p.color, true),
      edges: q(simplifyEdges(baked.edges)),
      tri: mesh.idx.length / 3,
    });
  }
  out.parts.push({ mesh: meshes.get(key), step: p.step, m: p.m.map((v) => +v.toFixed(4)) });
}

fs.writeFileSync(outFile, '// 由 scripts/bake-ldraw.mjs 自動產生，請勿手動修改。座標單位為 LDU×4（Int16）；法線由網頁依折角分好的頂點自行計算。\nexport default ' + JSON.stringify(out) + ';\n');
const tri = out.parts.reduce((s, p) => s + out.meshes[p.mesh].tri, 0);
console.log(`零件 ${out.parts.length}、步驟 ${steps}、不同零件 ${out.meshes.length}、三角形 ${tri}、檔案 ${(fs.statSync(outFile).size / 1024).toFixed(0)} KB`);
for (const m of out.meshes) console.log('  ', m.name, m.tri);
