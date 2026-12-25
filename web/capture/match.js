// ── 캡처 읽기: 읽은 글자를 게임 자료와 맞추기. 앱의 dummy_matcher.py 를 그대로 옮긴 것 (한국어 화면만) ──
// 글자 상자: {b: [x1, y1, x2, y2], t: [읽은 글자, 확대해서 다시 읽은 글자(없을 수 있음)]}
const STAT_K = ['speed', 'stamina', 'power', 'guts', 'wisdom'], STAT_N = ['스피드', '스태미나', '파워', '근성', '지능'];
const APT_K = ['turf', 'dirt', 'short', 'mile', 'mid', 'long', 'nige', 'senkou', 'sashi', 'oikomi'], APT_N = ['잔디', '더트', '단거리', '마일', '중거리', '장거리', '도주', '선행', '선입', '추입'];
const STRAT = ['', '도주', '선행', '선입', '추입', '대도주'], GRADES = 'SABCDEFG', SYMS = '○◎×', OK = 86, REVIEW = 70;
const TABS = { skill: '스킬', inherit: '계승', info: '육성 정보' }, LV = ['LV', 'Lv', 'lv', 'Lｖ', 'Ｌｖ', 'Lⅴ', 'LⅤ', 'Iv', 'lV', 'L'];
const norm = s => String(s ?? '').replace(/[ \u3000]/g, '').replace(/！/g, '!').replace(/？/g, '?').replace(/[・･]/g, '·').replace(/[〇◯]/g, '○').replace(/\.\.\./g, '…').replace(/···/g, '…').replace(/(?<=[가-힣ぁ-んァ-ヶ一-龯])[Oo0]$/, '○');
const plain = s => norm(s).replace(/[()（）·\-]/g, '');
// rapidfuzz fuzz.ratio 와 같은 값 (가장 긴 공통 부분열)
function ratio(a, b) {
  const m = a.length, n = b.length; if (!m && !n) return 100; if (!m || !n) return 0; let l = 0;
  if (m < 32) { const M = {}; for (let i = 0; i < m; i++) M[a[i]] = (M[a[i]] || 0) | 1 << i; let S = -1; for (let j = 0; j < n; j++) { const u = S & (M[b[j]] || 0); S = (S + u) | (S - u) } S = ~S & (m == 31 ? 0x7fffffff : (1 << m) - 1); while (S) { S &= S - 1; l++ } }
  else { let p = new Uint16Array(n + 1); for (let i = 0; i < m; i++) { const q = new Uint16Array(n + 1); for (let j = 0; j < n; j++) q[j + 1] = a[i] == b[j] ? p[j] + 1 : Math.max(p[j + 1], q[j]); p = q } l = p[n] }
  return (1 - (m + n - 2 * l) / (m + n)) * 100;
}
const extract = (q, L, k) => L.map(([id, n]) => [id, n, ratio(q, n)]).sort((a, b) => b[2] - a[2]).slice(0, k);   // L: [[번호, 이름]]
// ── 게임 자료 (페이지가 넘겨준 것): skills {번호: [이름, 희귀도, 한국 출시]}, cards [[번호, 이름, 의상, 적성, 고유기들, 한국 출시]], inh {고유기: 계승기}, run {번호: 각질 제한} ──
let DB = null;
function setDB(d) {
  DB = d; const back = new Set(Object.values(d.inh).map(String)); d.card = Object.fromEntries(d.cards.map(c => [c[0], c])); d.choices = []; d.single = []; d.fam = {};
  for (const i in d.skills) { const n = norm(d.skills[i][0]); if (!n || back.has(i)) continue; d.choices.push([i, n]); if (n.length > 2 && SYMS.includes(n.at(-1))) (d.fam[plain(n.slice(0, -1))] ??= {})[n.at(-1)] ??= i; else d.single.push([i, plain(n)]) }
  d.famL = Object.keys(d.fam).map(k => [k, k]);
}
const skName = i => DB.skills[i]?.[0] ?? '?';
// ── 글자 상자 도우미 ──
const cx = b => (b.b[0] + b.b[2]) / 2, cy = b => (b.b[1] + b.b[3]) / 2, bh = b => Math.max(1, b.b[3] - b.b[1]);
const isWord = (b, w) => b.t.some(t => { t = plain(t); const k = plain(w); return t == k || k.length >= 3 && Math.abs(t.length - k.length) <= 1 && ratio(t, k) >= 75 });
const findLabel = (B, w) => B.reduce((m, b) => isWord(b, w) && (!m || cy(b) < cy(m)) ? b : m, null);
function nearest(B, lab, pred, below) {
  const lx = cx(lab), ly = cy(lab), h = bh(lab); let best = null, bd = 1e9;
  for (const b of B) {
    if (b == lab || !pred(b)) continue; const dx = cx(b) - lx, dy = cy(b) - ly; let d;
    if (below) { if (dy <= 0 || Math.abs(dx) > h * 4 || dy > h * 6) continue; d = dy + Math.abs(dx) * .5 } else { if (dx <= 0 || Math.abs(dy) > h * .8 || dx > h * 8) continue; d = dx + Math.abs(dy) * 3 }
    if (d < bd) { best = b; bd = d }
  }
  return best;
}
// ── 화면 배치 (가로 554px 로 환산한 상세 화면 좌표) ──
const BASE_W = 554, APT_XY = [[159, 308], [258, 308], [159, 339], [258, 339], [358, 339], [457, 339], [159, 369], [258, 369], [358, 369], [457, 369]], GRADE_X = { 159: 201, 258: 299, 358: 398, 457: 497 };
const STAT_XY = [[101, 264], [201, 264], [303, 264], [403, 264], [505, 264]], RATING_XY = [115, 203], COL_X = [66, 317], COL_END = [238, 500], LV_X = [238, 274], PITCH = 55.8;
const layout = (u, ox = 0, oy = 0) => ({ u, ox, oy, x: v => v * u + ox, y: v => v * u + oy });
function fitHeader(F) {   // F: [[적성 칸 번호, 상자]]
  if (F.length < 4) return null; const mean = L => L.reduce((a, b) => a + b, 0) / L.length, s = F.map(([k]) => APT_XY[k]), d = F.map(([, b]) => [cx(b), cy(b)]);
  const sx = mean(s.map(p => p[0])), sy = mean(s.map(p => p[1])), dx = mean(d.map(p => p[0])), dy = mean(d.map(p => p[1])); let den = 0, num = 0;
  s.forEach((p, i) => { den += (p[0] - sx) ** 2 + (p[1] - sy) ** 2; num += (p[0] - sx) * (d[i][0] - dx) + (p[1] - sy) * (d[i][1] - dy) }); if (den < 1000) return null;
  const u = num / den; if (u <= .2) return null; const ox = dx - u * sx, oy = dy - u * sy;
  return Math.max(...s.map((p, i) => Math.max(Math.abs(p[0] * u + ox - d[i][0]), Math.abs(p[1] * u + oy - d[i][1])))) < 12 * u ? layout(u, ox, oy) : null;
}
function fitColumns(B, W) {   // 스킬 목록만 있는 캡처: 두 칸의 이름 시작 위치로 배율을 잡는다
  const xs = B.filter(b => plain(b.t[0]).length >= 2).map(b => b.b[0]).sort((a, b) => a - b);
  if (xs.length >= 6) { let i = 1; for (let k = 2; k < xs.length; k++) if (xs[k] - xs[k - 1] > xs[i] - xs[i - 1]) i = k; const l = xs.slice(0, i), r = xs.slice(i); if (l.length >= 3 && r.length >= 3) { const a = median(l), u = (median(r) - a) / (COL_X[1] - COL_X[0]), z = u * BASE_W / W; if (z > .4 && z < 1.3) return layout(u, a - COL_X[0] * u) } }
  return layout(W / BASE_W);
}
// ── 그림에서 직접 보는 것: 등급 색, ○/◎ 모양, 탭 색 ──
const gradeRect = (l, k) => { const [x, y] = APT_XY[k], gx = l.x(GRADE_X[x]), gy = l.y(y), u = l.u; return [gx - 70 * u, gy - 14 * u, gx + 18 * u, gy + 14 * u] };
function grade(img, B, l, k) {
  const [lx, ly] = APT_XY[k], gx = l.x(GRADE_X[lx]), gy = l.y(ly), u = l.u; let letter = null, color = null;
  for (const b of B) if (Math.abs(cx(b) - gx) < 14 * u && Math.abs(cy(b) - gy) < 10 * u) for (let t of b.t) { t = norm(t).toUpperCase(); if (t.length == 1 && GRADES.includes(t)) letter ||= t }
  const c = crop(img, gx - 12 * u, gy - 10 * u, gx + 13 * u, gy + 10 * u); if (!c) return [letter, false];
  const hue = [], n = c.w * c.h; let dark = 0;
  for (let i = 0; i < n * 3; i += 3) {   // cv2 HSV (H 0~180)
    const R = c.d[i], G = c.d[i + 1], Bl = c.d[i + 2], V = Math.max(R, G, Bl), D = V - Math.min(R, G, Bl); if (V < 190) dark++; if (!V || rint(D * 255 / V) <= 70) continue;
    let h = (V == R ? (G - Bl) / D : V == G ? 2 + (Bl - R) / D : 4 + (R - G) / D) * 30; if (h < 0) h += 180; h = rint(h); hue.push(h >= 180 ? h - 180 : h);
  }
  if (hue.length > n * .05) { const h = median(hue); color = ([['A', 5, 16], ['S', 17, 30], ['C', 40, 85], ['D', 90, 116], ['F', 117, 130], ['E', 131, 160], ['B', 161, 180]].find(g => h >= g[1] && h <= g[2]) || [null])[0] } else if (dark > n * .1) color = 'G';
  if (!color) return [letter, false];
  return 'CDE'.includes(color) ? [letter || color, letter == color] : [color, !letter || letter == color];
}
function textMap(c) {   // 스킬 이름 글자색(갈색)에 가까울수록 0, 배경은 255
  const n = c.w * c.h, d = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 3) d[i] = lim((Math.sqrt((c.d[j] - 104) ** 2 + (c.d[j + 1] - 66) ** 2 + (c.d[j + 2] - 36) ** 2) - 30) / 150, 0, 1) * 255;
  return { w: c.w, h: c.h, d, g: 1 };
}
const invert = m => { for (let i = 0; i < m.d.length; i++) m.d[i] = 255 - m.d[i]; return m };
let TPL = null; const RINGS = {}, K4 = 4;
function setShapes(raw) {   // 기준 그림: ○ 5장, ◎ 10장, × 4장 (56×56), 고유기 레벨 숫자 6장 (16×20)
  const one = (o, w, h) => { let s = 0; for (let i = 0; i < w * h; i++) s += raw[o + i]; const m = s / (w * h), L = []; let v = 0; for (let i = 0; i < w * h; i++) { v += (raw[o + i] - m) ** 2; if (raw[o + i]) L.push([i % w, (i / w) | 0, raw[o + i]]) } return { w, h, m, sd: Math.sqrt(v), x: Int32Array.from(L, p => p[0]), y: Int32Array.from(L, p => p[1]), v: Float64Array.from(L, p => p[2]), off: null, W: 0 } };
  let o = 0; const take = (n, w, h) => Array.from({ length: n }, () => { const t = one(o, w, h); o += w * h; return t }); TPL = { '○': take(5, 56, 56), '◎': take(10, 56, 56), '×': take(4, 56, 56), dig: take(6, 16, 20) };
}
// cv2.matchTemplate(TM_CCOEFF_NORMED) 의 최댓값. 두 칸씩 건너 훑고 가장 닮은 곳 둘레만 다시 본다
function matchMax(s, T) {
  const { w: W, h: H, d } = s, I = new Float64Array((W + 1) * (H + 1)), Q = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) { let a = 0, b = 0; for (let x = 0; x < W; x++) { const v = d[y * W + x]; a += v; b += v * v; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + a; Q[(y + 1) * (W + 1) + x + 1] = Q[y * (W + 1) + x + 1] + b } }
  let best = -1;
  for (const t of T) {
    const mx = W - t.w, my = H - t.h; if (mx < 0 || my < 0) continue;
    if (t.W != W) { t.W = W; t.off = Int32Array.from(t.x, (x, i) => t.y[i] * W + x) }
    const sum = (A, x, y) => A[(y + t.h) * (W + 1) + x + t.w] - A[y * (W + 1) + x + t.w] - A[(y + t.h) * (W + 1) + x] + A[y * (W + 1) + x], N = t.w * t.h, seen = new Map();
    const at = (x, y) => { const k = y * W + x; if (seen.has(k)) return seen.get(k); const a = sum(I, x, y), e = Math.sqrt(Math.max(0, sum(Q, x, y) - a * a / N)); let c = 0; if (e > 1e-6) { for (let i = 0; i < t.off.length; i++) c += d[k + t.off[i]] * t.v[i]; c = (c - t.m * a) / (e * t.sd) } seen.set(k, c); return c };
    let L = []; for (let y = 0; y <= my; y += 2) for (let x = 0; x <= mx; x += 2) L.push([at(x, y), x, y]);
    L.sort((a, b) => b[0] - a[0]); if (L[0][0] < best - .15) continue;
    for (const [, x, y] of L.slice(0, 6)) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (x + i >= 0 && y + j >= 0 && x + i <= mx && y + j <= my) best = Math.max(best, at(x + i, y + j));
  }
  return best;
}
function ringMasks(r) {   // 반지름 r 원의 테두리 / 바로 바깥(오른쪽) / 안쪽 원 자리. 줄마다 이어진 구간으로 둔다
  if (RINGS[r]) return RINGS[r]; const n = Math.trunc(1.5 * r) + 1;
  return RINGS[r] = [(x, d) => d > .86 * r && d < 1.04 * r, (x, d) => d > 1.2 * r && d < 1.42 * r && x > -.3 * r, (x, d) => d > .42 * r && d < .7 * r].map(f => { const R = []; let c = 0; for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (f(x, Math.hypot(x, y))) { let e = x; while (e < n && f(e + 1, Math.hypot(e + 1, y))) e++; R.push([y, x, e + 1]); c += e + 1 - x; x = e } return { R, c } });
}
function findRing(s) {   // 가장 뚜렷한 원 → [뚜렷함, 안쪽에 원이 더 있는 정도]
  const { w: W, h: H, d } = s, P = new Int32Array((W + 1) * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) P[y * (W + 1) + x + 1] = P[y * (W + 1) + x] + d[y * W + x];
  const avg = (m, x, y) => { let v = 0; for (const [dy, a, b] of m.R) { const Y = y + dy; if (Y < 0 || Y >= H) continue; const p = x + a, q = x + b, o = Y * (W + 1); v += P[o + (q > W ? W : q < 0 ? 0 : q)] - P[o + (p < 0 ? 0 : p > W ? W : p)] } return v / m.c / 255 };
  let best = [0, 0];
  for (let k = 0; k < 10; k++) {
    const [ln, ar, ins] = ringMasks(rint((3.4 + .2 * k) * K4 * 10) / 10), L = [], at = (x, y) => { const v = avg(ln, x, y); return v <= .2 ? v : v - avg(ar, x, y) };
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const v = at(x, y); if (v > .25) L.push([v, x, y]) }
    L.sort((a, b) => b[0] - a[0]);
    for (const [, x0, y0] of L.slice(0, 6)) for (let y = Math.max(0, y0 - 1); y <= Math.min(H - 1, y0 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(W - 1, x0 + 1); x++) { const v = at(x, y); if (v > best[0]) best = [v, avg(ins, x, y) / Math.max(avg(ln, x, y), .01)] }
  }
  return best;
}
function symbol(img, b, u) {   // 이름 끝 기호 → [기호, 확실한지]
  const y = cy(b), c = crop(img, b.b[2] - 16 * u, y - 11 * u, b.b[2] + 20 * u, y + 12 * u); if (!c) return [null, false];
  const s = resize(invert(textMap(c)), 0, 0, true, K4 / u); if (s.h < 14 * K4 || s.w < 14 * K4) return [null, false];
  const [clear, inner] = findRing(s);
  if (clear >= .6) return inner <= .15 ? ['○', true] : inner >= .4 ? ['◎', true] : [inner >= .28 ? '◎' : '○', false];
  const o = matchMax(s, TPL['○']); if (o >= .75) return ['○', true];
  const v = matchMax(s, TPL['◎']), x = matchMax(s, TPL['×']);
  if (x > Math.max(o, v) + .05) return ['×', false]; if (o > v + .1) return ['○', false]; return ['◎', v >= .42 && o < .68];
}
function activeTab(img, T, u) {   // 초록색으로 켜진 탭
  let best = 'skill', bv = .25;
  for (const k in T) { const b = T[k], c = crop(img, cx(b) - 45 * u, b.b[1], cx(b) + 45 * u, b.b[3]); if (!c) continue; let n = 0; for (let i = 0; i < c.d.length; i += 3) if (c.d[i + 1] > c.d[i] + 50 && c.d[i + 1] > c.d[i + 2] + 50) n++; const v = n / (c.w * c.h); if (v > bv) { best = k; bv = v } }
  return best;
}
// ── 스킬 이름 대조 ──
function matchName(texts, look) {   // look(): 그림에서 본 [기호, 확실한지] → [후보 [[번호, 점수]], 상태]
  const score = new Map(), famOf = new Map(), put = (i, s) => score.set(i, Math.max(score.get(i) || 0, s)); let sy = null;
  for (const raw of texts) {
    const n = norm(raw), tail = n && SYMS.includes(n.at(-1)) ? n.at(-1) : null, t = plain(tail ? n.slice(0, -1) : n); if (!t) continue;
    for (const [i, , s] of extract(t, DB.single, 4)) put(i, s);
    const hits = extract(t, DB.famL, 3); if (t.length > 2 && DB.fam[t.slice(0, -1)]) hits.push([t.slice(0, -1), '', 100]);   // 기호를 엉뚱한 글자로 읽은 경우
    for (const [k, , s] of hits) {   // 그림은 이 이름이 뽑힐 수 있을 때만 본다 (오래 걸린다)
      const F = DB.fam[k], near = s >= REVIEW || s >= Math.max(0, ...score.values()); if (near) sy ??= look(); const want = near && sy[0] || tail, i = F[want] || F['◎'] || F['○'] || Object.values(F)[0]; put(i, s); famOf.set(i, [k, near && want in F && !!sy[1]]) }
  }
  let cand = [...score].sort((a, b) => b[1] - a[1]); if (!cand.length) return [[], 'unread'];
  const [id, sc] = cand[0], f = famOf.get(id);
  if (f) { const sib = Object.values(DB.fam[f[0]]).filter(i => i != id); cand = [cand[0], ...sib.map(i => [i, sc]), ...cand.slice(1).filter(c => !sib.includes(c[0]))] }   // 기호만 다른 형제를 다른 후보 맨 앞에
  if (sc < REVIEW) return [cand.slice(0, 5), 'unread'];
  const rival = Math.max(0, ...[...score].filter(([i]) => i != id).map(c => c[1]));
  if (!f && sc >= 75 && sc - rival >= 35) return [cand.slice(0, 5), 'ok'];   // 한두 글자를 잘못 읽었어도 닮은 스킬이 하나뿐이면 확인을 받지 않는다 (앱에는 없는 규칙)
  return [cand.slice(0, 5), sc >= OK && (sc >= 99.5 || rival < sc - 6) && (!f || f[1]) ? 'ok' : 'review'];
}
function skillEntry(cand, state, raw) { const id = cand.length && state != 'unread' ? cand[0][0] : null; return { id, name: id ? skName(id) : '', score: cand.length ? rint(cand[0][1]) : 0, state, raw, alts: (id ? cand.slice(1) : cand).slice(0, 5).map(([i, s]) => [i, skName(i), rint(s)]) } }
function readCells(img, l, B, top, bottom) {   // 스킬 칸을 화면 순서대로
  const u = l.u, cells = [];
  for (const b of B) { const y = cy(b); if (!(top < y && y < bottom)) continue; const x = (b.b[0] - l.ox) / u, col = x >= COL_X[0] - 20 && x < COL_END[0] - 8 ? 0 : x >= COL_X[1] - 20 && x < COL_END[1] ? 1 : -1; if (col >= 0 && b.t.some(t => /[0-9A-Za-z가-힣ぁ-んァ-ヶ一-龯]/.test(t))) cells.push([y, col, b]) }
  if (!cells.length) return [];
  const rows = []; for (const [y, col, b] of cells.sort((a, b) => a[0] - b[0])) { if (!rows.length || y - rows.at(-1).ys[0] >= 24 * u) rows.push({ ys: [], c: [[], []] }); rows.at(-1).ys.push(y); rows.at(-1).c[col].push(b) }
  const mid = rows.map(r => r.ys.reduce((a, b) => a + b, 0) / r.ys.length), gaps = mid.slice(1).map((m, i) => m - mid[i]).filter(g => g > .8 * PITCH * u && g < 1.2 * PITCH * u), pitch = gaps.length ? median(gaps) : PITCH * u, full = [];
  rows.forEach((r, i) => { if (i) { const miss = rint((mid[i] - mid[i - 1]) / pitch) - 1; for (let k = 1; k <= Math.min(miss, 10); k++) full.push([mid[i - 1] + (mid[i] - mid[i - 1]) * k / (miss + 1), [[], []]]) } full.push([mid[i], r.c]) });   // 두 칸 다 못 읽은 줄도 자리를 채운다
  const lo = Math.max(top, 0), hi = Math.min(bottom, img.h), out = [];
  for (const [y, c] of full) for (const col of [0, 1]) {
    const x1 = l.x(COL_X[col]), x2 = l.x(COL_END[col]), rect = [l.x(COL_X[col] - 38), y - 22 * u, x2 + (col ? 22 : 36) * u, y + 22 * u]; let e;
    const bs = c[col].map(b => [rint((cy(b) - y) / (12 * u)), b]).sort((a, b) => a[0] - b[0] || a[1].b[0] - b[1].b[0]).map(v => v[1]);
    if (bs.length) { const T = [bs.map(b => b.t[0]).join(''), bs.map(b => b.t.at(-1)).join('')]; e = skillEntry(...matchName([...new Set(T)], () => symbol(img, bs.at(-1), u)), T[0]) }
    else { const k = crop(img, x1 - 3 * u, y - 10 * u, x2, y + 10 * u); if (!k || textMap(k).d.reduce((a, v) => a + (v < 110), 0) <= 40 * u * u) continue; e = skillEntry([], 'unread', '') }   // 빈 칸은 건너뛴다
    e.edge = y - 16 * u < lo || y + 16 * u > hi; e.rect = rect; out.push(e);
  }
  return out;
}
// ── 여러 장 잇기: 앞 장 끝과 다음 장 처음의 겹친 줄을 찾아 한 번만 남긴다 ──
function joinPages(parts) {
  parts = parts.slice().sort((a, b) => !a[1].some(s => s.own) - !b[1].some(s => s.own)); let skills = parts.length ? [...parts[0][1]] : []; const alone = []; parts = parts.slice(1);
  while (parts.length) {
    const have = new Set(skills.map(s => s.id).filter(Boolean)); let i = 0;
    for (; i < parts.length; i++) { const inner = parts[i][1].filter(s => !s.edge).map(s => s.id); if (inner.length && inner.every(x => have.has(x))) break; const [m, ok] = mergeSkills(skills, parts[i][1]); if (ok) { skills = m; break } }
    if (i == parts.length) { i = 0; skills = [...skills, ...parts[0][1]]; alone.push(parts[0][0]) }
    parts.splice(i, 1);
  }
  return [skills, alone];
}
const RANK = { ok: 2, review: 1, unread: 0 };
function mergeSkills(a, b) {
  if (!a.length || !b.length) return [[...a, ...b], true]; let tail = 0, head = 0, best = null;
  while (tail < Math.min(2, a.length) && a.at(-1 - tail).edge) tail++; while (head < Math.min(2, b.length) && b[head].edge) head++;
  for (let ta = 0; ta <= tail; ta++) for (let hb = 0; hb <= head; hb++) { const A = a.slice(0, a.length - ta), B = b.slice(hb); for (let k = 1; k <= Math.min(A.length, B.length); k++) { let same = 0, diff = 0; for (let i = 0; i < k; i++) { const p = A[A.length - k + i].id, q = B[i].id; if (p && q) p == q ? same++ : diff++ } if (same && diff * 4 <= same) { const v = same - 2 * diff, w = -ta - hb; if (!best || v > best.v || v == best.v && w > best.w) best = { v, w, A, B, k } } } }
  if (!best) return [[...a, ...b], false]; const { A, B, k } = best, mid = [];
  for (let i = 0; i < k; i++) { const p = A[A.length - k + i], q = B[i], e = RANK[q.state] > RANK[p.state] || RANK[q.state] == RANK[p.state] && q.score > p.score ? q : p; if (p.own && e == q) q.own = true; mid.push(e) }
  return [[...A.slice(0, A.length - k), ...mid, ...B.slice(k)], true];
}
function readLevel(B) {
  const got = []; for (const b of B) for (let t of b.t) { t = norm(t); const p = LV.find(p => t.startsWith(p)); if (p) t = t.slice(p.length); t = t.replace(/^[.:]+/, ''); if (/^[1-6]$/.test(t)) got.push(+t) }
  return got.length ? [got[0], new Set(got).size == 1] : [null, false];
}
function levelDigit(img, l, y) {   // 고유기 칸 오른쪽 끝의 숫자를 그림으로 본다
  const u = l.u, c = crop(img, l.x(LV_X[0] - 2), y - 11 * u, l.x(LV_X[1] + 2), y + 11 * u); if (!c) return [null, false];
  const s = invert(textMap(resize(c, 0, 0, true, 110 / c.h))), { w: W, h: H, d } = s, seen = new Uint8Array(W * H); let m = null;
  for (let i = 0; i < W * H; i++) if (d[i] > 90 && !seen[i]) {
    const st = [i]; seen[i] = 1; let x0 = W, x1 = 0, y0 = H, y1 = 0;
    while (st.length) { const p = st.pop(), x = p % W, y = (p / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const X = x + k, Y = y + j, q = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && d[q] > 90 && !seen[q]) { seen[q] = 1; st.push(q) } } }
    const w = x1 - x0 + 1, h = y1 - y0 + 1; if (h > .28 * H && h < .75 * H && w / h > .2 && w / h < 1.1 && (!m || x0 > m.x)) m = { x: x0, y: y0, w, h };   // 가장 오른쪽 글자 = 숫자
  }
  if (!m || m.x + m.w / 2 < .6 * W) return [null, false];
  const nw = Math.min(16, Math.max(2, rint(m.w * 20 / m.h))), r = resizeArea(cut(s, m.x, m.y, m.x + m.w, m.y + m.h), nw, 20), g = { w: 16, h: 20, d: new Uint8Array(320), g: 1 }, o = (16 - nw) >> 1;
  for (let y = 0; y < 20; y++) for (let x = 0; x < nw; x++) g.d[y * 16 + o + x] = r.d[y * nw + x];
  const v = TPL.dig.map((t, i) => [matchMax(g, [t]), i + 1]).sort((a, b) => b[0] - a[0]);
  return v[0][0] < .55 ? [null, false] : [v[0][1], v[0][0] >= .7 && v[0][0] - v[1][0] >= .1];
}
const isNum = b => /^\d{2,4}$/.test(norm(b.t[0]).replace(/,/g, '')), num = b => { const v = b ? +norm(b.t[0]).replace(/,/g, '') : 0; return v >= 1 && v <= 2500 ? v : null };
// ── 본체: 같은 출주자의 캡처 여러 장 [{img, boxes}] → 읽은 결과 ──
function readPages(pages) {
  const r = { cands: [], card: null, stats: Array(5).fill(null), apt: Array(10).fill(null), strategy: null, skills: [], ulv: null, rating: null, pending: {}, notes: [], where: {} };
  const ask = (k, label, why, page, rect) => r.pending[k] = { label, why, page, rect };
  let head0 = [], aptSeen = false, last = null, firstTab = null; const parts = [];
  pages.forEach(({ img, boxes }, pg) => {
    const no = pg + 1, B = boxes.filter(b => b.t[0].trim()); if (!B.length) { r.notes.push(`${no}번째 캡처에서 글자를 읽지 못했습니다.`); return }
    const W = img.w;
    // 1) 스탯: 먼저 읽힌 장의 값을 쓰고, 빠진 값만 다음 장에서 채운다
    STAT_N.forEach((w, i) => { const lab = r.stats[i] == null && findLabel(B, w), n = lab && (nearest(B, lab, isNum, true) || nearest(B, lab, isNum, false)); if (n) r.stats[i] = num(n) });
    // 2) 적성: 라벨로 배치를 맞춘 뒤 정해진 칸을 본다
    let l = fitHeader(APT_N.map((w, k) => [k, findLabel(B, w)]).filter(v => v[1])); const head = !!l;
    if (head) {
      const u = l.u; STAT_K.forEach((k, i) => { const x = l.x(STAT_XY[i][0]), y = l.y(STAT_XY[i][1]); r.where[k] ??= { page: pg, rect: [x - 74 * u, y - 40 * u, x + 25 * u, y + 20 * u] }; if (r.stats[i] == null) r.stats[i] = num(B.find(b => isNum(b) && Math.abs(cx(b) - x) < 24 * u && Math.abs(cy(b) - y) < 12 * u)) });
      if (r.rating == null) { const x = l.x(RATING_XY[0]), y = l.y(RATING_XY[1]); for (const b of B) { const n = norm(b.t[0]).replace(/[,.\s]/g, ''); if (/^\d{3,6}$/.test(n) && Math.abs(cx(b) - x) < 40 * u && Math.abs(cy(b) - y) < 14 * u) { r.rating = +n; r.where.rating = { page: pg, rect: [x - 60 * u, y - 14 * u, x + 60 * u, y + 14 * u] }; break } } }
      APT_K.forEach((k, i) => { if (aptSeen && !r.pending[k]) return; const rect = gradeRect(l, i), [g, sure] = grade(img, B, l, i); r.where[k] = { page: pg, rect }; if (g && sure) { r.apt[i] = g; delete r.pending[k] } else if (!aptSeen) { r.apt[i] = g; ask(k, APT_N[i] + ' 적성', g ? '읽은 값이 맞는지 확인' : '못 읽음', pg, rect) } });
      aptSeen = true;
    }
    // 3) 스킬 목록 구간
    let T = {}; for (const k in TABS) { const b = findLabel(B, TABS[k]); if (b) T[k] = b }
    if (Object.keys(T).length >= 2) { const m = median(Object.values(T).map(cy)); T = Object.fromEntries(Object.entries(T).filter(([, b]) => Math.abs(cy(b) - m) < 1.2 * bh(b))) }
    const tabs = Object.keys(T).length >= 2; if (!tabs) T = {};
    l ||= last ? layout(last[0] * W, last[1] * W) : fitColumns(B, W); last = [l.u / W, l.ox / W];
    const top = tabs ? Math.max(...Object.values(T).map(b => b.b[3])) : head ? l.y(425) : -1; if (head || tabs) head0.push(...B.filter(b => cy(b) < top));
    if (tabs && activeTab(img, T, l.u) != 'skill') { r.notes.push(`${no}번째 캡처는 스킬 탭이 아니어서 목록을 스킬로 읽지 않았습니다.`); return }
    const close = findLabel(B.filter(b => cy(b) > top), '닫기'), E = readCells(img, l, B, top, close ? close.b[1] - 5 * l.u : 1e9); if (!E.length) return; for (const e of E) e.page = pg;
    // 4) 고유기 레벨: 첫 스킬 칸 오른쪽 끝
    if (r.ulv == null) {
      const lvb = B.filter(b => cy(b) > top && cy(b) < top + 72 * l.u && cx(b) > l.x(LV_X[0] - 12) && cx(b) < l.x(LV_X[1] + 6)); let sure; [r.ulv, sure] = readLevel(lvb);
      if (E[0].rect[1] < top + 72 * l.u && (tabs || lvb.length)) { const [seen, clear] = levelDigit(img, l, (E[0].rect[1] + E[0].rect[3]) / 2); if (seen) { sure = clear && (r.ulv == null || r.ulv == seen || !sure); r.ulv = seen } }   // 글자보다 숫자 모양이 정확하다
      if (r.ulv) { E[0].own = true; if (!sure) ask('ulv', '고유기 레벨', '읽은 값이 맞는지 확인', pg, E[0].rect) }   // 레벨이 붙는 첫 칸 = 자기 고유기
    }
    if (tabs) firstTab ??= E[0]; parts.push([no, E]);
  });
  if (parts.length && r.ulv == null) { if (firstTab) { firstTab.own = true; ask('ulv', '고유기 레벨', '못 읽음', firstTab.page, firstTab.rect) } else ask('ulv', '고유기 레벨', '고유기가 있는 첫 화면을 찾지 못함') }
  let alone; [r.skills, alone] = joinPages(parts); const own = r.skills.find(s => s.own); if (own) r.where.ulv = { page: own.page, rect: own.rect };
  for (const n of alone) r.notes.push(`${n}번째 캡처가 다른 캡처와 겹치는 줄이 없습니다. 사이에 빠진 스킬이 없는지 확인해 주세요.`);
  const had = new Set(); for (const s of r.skills) { if (s.id && had.has(s.id) && s.state == 'ok') s.state = 'review'; had.add(s.id) }   // 같은 스킬이 두 번이면 확인을 받는다
  if (r.stats.some(Boolean)) r.stats.forEach((v, i) => { if (v == null) ask(STAT_K[i], STAT_N[i], '못 읽음') }); else ask('stats', '스탯 전체', '스탯 화면을 찾지 못함');
  if (!aptSeen) ask('apt', '적성 전체', '적성 화면을 찾지 못함 (의상 기본 적성으로 채움)'); if (!parts.length) r.notes.push('스킬 목록을 찾지 못했습니다. 스킬 탭 화면을 넣어 주세요.');
  pickCard(r, head0.length ? head0 : pages.flatMap(p => p.boxes), ask); finish(r, ask); return r;
}
function pickCard(r, B, ask) {   // 캐릭터·의상: 칭호 [..] 글자 + 이름 글자 + 첫 칸의 고유기
  const T = B.map(b => norm(b.t[0])), br = T.filter(t => /[[［]/.test(t)), titles = br.length ? br : T, own = r.skills.find(s => s.own && s.id)?.id, U = new Set(own ? [own] : r.skills.map(s => s.id)), L = [];
  for (const c of DB.cards) { if (!c[5]) continue; const n = norm(c[1]), t = norm(c[2]); let v = Math.max(0, ...titles.map(x => Math.max(ratio(x, t), ratio(x, n + t)))); if (T.includes(n)) v += 10; if (c[4].some(u => U.has(String(u)))) v += 25; L.push([c[0], v]) }
  L.sort((a, b) => b[1] - a[1]); setCands(r, L); if (L[0]?.[1] >= 60) r.card = L[0][0]; else ask('card', '캐릭터[의상]', '확실히 찾지 못함. 목록에서 골라 주세요');
}
const setCands = (r, L) => r.cands = L.slice(0, 5).map(([i, s]) => [i, DB.card[i][1] + ' ' + DB.card[i][2], rint(s)]);
function finish(r, ask) {   // 고유기/계승기 구분, 한국 미출시 제외, 각질 추정
  const c = r.card && DB.card[r.card], own = new Set((c ? c[4] : []).map(String));
  for (const s of r.skills) { if (!s.id) continue; if (DB.inh[s.id] && !own.has(s.id) && !s.own) { s.id = String(DB.inh[s.id]); s.name = skName(s.id) } if (!DB.skills[s.id]?.[2]) { s.state = 'removed'; s.why = '한섭 미출시' } }   // 다른 캐릭터의 고유기 = 계승기
  if (c) r.apt = r.apt.map((v, i) => v || c[3][i] || null);
  const ids = new Set(r.skills.filter(s => s.id && s.state != 'removed').map(s => s.id));
  if (ids.has('202051')) r.strategy = 5;
  else { const g = i => GRADES.indexOf(r.apt[6 + i] || 'G'), vote = [0, 0, 0, 0]; for (const i of ids) { const L = DB.run[i] || []; if (L.length && L.length <= 2) for (const s of L) if (s <= 4) vote[s - 1]++ } const b = Math.min(g(0), g(1), g(2), g(3)); let m = -1; for (let i = 0; i < 4; i++) if (g(i) <= b + 1 && (m < 0 || vote[i] > vote[m] || vote[i] == vote[m] && g(i) < g(m))) m = i; r.strategy = m + 1 }
  ask('strategy', '각질', `추정: ${STRAT[r.strategy]} (이 화면에는 출전 각질이 나오지 않음)`);
}
