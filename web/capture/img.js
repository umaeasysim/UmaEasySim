// ── 캡처 읽기: 그림 계산 (Worker 안에서 돈다) ──
// 그림 형식: {w, h, d: Uint8Array(RGB 3칸씩)} 또는 회색조 {w, h, d, g: 1}. 앱(OpenCV)과 같은 값이 나오도록 맞춘 것이다.
const rint = v => { const f = Math.floor(v), r = v - f; return r < .5 ? f : r > .5 ? f + 1 : f % 2 ? f + 1 : f };   // 파이썬 round (.5 는 짝수로)
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
const u8 = v => v <= 0 ? 0 : v >= 255 ? 255 : rint(v);
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2 };
function fromRGBA(w, h, px) { const d = new Uint8Array(w * h * 3); for (let i = 0, j = 0; i < px.length; i += 4) { d[j++] = px[i]; d[j++] = px[i + 1]; d[j++] = px[i + 2] } return { w, h, d } }
function crop(img, x1, y1, x2, y2) {   // dummy_matcher._crop
  x1 = Math.max(0, Math.trunc(x1)); y1 = Math.max(0, Math.trunc(y1)); x2 = Math.min(img.w, rint(x2)); y2 = Math.min(img.h, rint(y2));
  return x2 - x1 >= 4 && y2 - y1 >= 4 ? cut(img, x1, y1, x2, y2) : null;
}
function cut(img, x1, y1, x2, y2) {
  const c = img.g ? 1 : 3, w = x2 - x1, h = y2 - y1, d = new Uint8Array(w * h * c);
  for (let y = 0; y < h; y++) d.set(img.d.subarray(((y1 + y) * img.w + x1) * c, ((y1 + y) * img.w + x2) * c), y * w * c);
  return { w, h, d, g: img.g };
}
// 한 방향의 [원본 칸들, 비율들]. 테두리는 끝 칸을 되풀이한다
function taps(n, m, sc, cubic) {
  const k = cubic ? 4 : 2, ix = new Int32Array(m * k), wt = new Float32Array(m * k), A = -.75;
  for (let i = 0; i < m; i++) {
    const p = (i + .5) * sc - .5, s = Math.floor(p), f = p - s;
    const w = cubic ? [((A * (f + 1) - 5 * A) * (f + 1) + 8 * A) * (f + 1) - 4 * A, ((A + 2) * f - (A + 3)) * f * f + 1, ((A + 2) * (1 - f) - (A + 3)) * (1 - f) * (1 - f) + 1, 0] : [1 - f, f];
    if (cubic) w[3] = 1 - w[0] - w[1] - w[2];
    for (let j = 0; j < k; j++) { ix[i * k + j] = lim(s + j - (cubic ? 1 : 0), 0, n - 1); wt[i * k + j] = cubic ? w[j] : rint(w[j] * 2048) }
  }
  return [k, ix, wt];
}
// cv2.resize(INTER_LINEAR / INTER_CUBIC). f: 배율로 부를 때(fx=fy=f), 아니면 w2 × h2 크기로
function resize(img, w2, h2, cubic, f) {
  if (f) { w2 = rint(img.w * f); h2 = rint(img.h * f) }
  if (w2 == img.w && h2 == img.h) return img;
  const c = img.g ? 1 : 3, W = img.w, [k, ix, wx] = taps(W, w2, f ? 1 / f : W / w2, cubic), [, iy, wy] = taps(img.h, h2, f ? 1 / f : img.h / h2, cubic);
  const rows = new Map(), out = new Uint8Array(w2 * h2 * c), S = img.d, n = w2 * c;
  const row = y => {
    let r = rows.get(y); if (r) return r;
    r = new Float32Array(n); const b = y * W * c;
    for (let x = 0; x < w2; x++) for (let j = 0; j < k; j++) { const s = b + ix[x * k + j] * c, w = wx[x * k + j]; for (let q = 0; q < c; q++) r[x * c + q] += S[s + q] * w }
    rows.set(y, r); if (rows.size > 8) rows.delete(rows.keys().next().value);
    return r;
  };
  for (let y = 0; y < h2; y++) {
    const R = []; for (let j = 0; j < k; j++) R.push(row(iy[y * k + j]));
    const o = y * n, a = wy[y * k], b = wy[y * k + 1], [r0, r1, r2, r3] = R;
    if (cubic) { const e = wy[y * k + 2], g = wy[y * k + 3]; for (let i = 0; i < n; i++) { const v = r0[i] * a + r1[i] * b + r2[i] * e + r3[i] * g; out[o + i] = v <= 0 ? 0 : v >= 255 ? 255 : v + .5 } }
    else for (let i = 0; i < n; i++) out[o + i] = (((a * (r0[i] >> 4)) >> 16) + ((b * (r1[i] >> 4)) >> 16) + 2) >> 2;   // cv2 의 정수 계산 그대로
  }
  return { w: w2, h: h2, d: out, g: img.g };
}
function resizeArea(img, w2, h2) {   // cv2.resize(INTER_AREA) 줄이기. 늘리는 방향은 선형으로 (회색조만)
  const ax = (n, m) => {
    const sc = n / m, t = [];
    for (let i = 0; i < m; i++) {
      const l = [];
      if (sc >= 1) { const a = i * sc, b = Math.min((i + 1) * sc, n), W = b - a; for (let s = Math.floor(a); s < b - 1e-9; s++) l.push([s, (Math.min(s + 1, b) - Math.max(s, a)) / W]) }
      else { let s = Math.floor(i * sc), f = (i + 1) - (s + 1) / sc; f = f <= 0 ? 0 : f - Math.floor(f); l.push([s, 1 - f], [Math.min(s + 1, n - 1), f]) }
      t.push(l);
    }
    return t;
  };
  const X = ax(img.w, w2), Y = ax(img.h, h2), d = new Uint8Array(w2 * h2);
  for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { let v = 0; for (const [sy, a] of Y[y]) for (const [sx, b] of X[x]) v += img.d[sy * img.w + sx] * a * b; d[y * w2 + x] = u8(v) }
  return { w: w2, h: h2, d, g: 1 };
}
// ── 글자 상자를 찾을 때 쓰는 도형 ──
function hull(P) {
  P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).filter((p, i, a) => !i || p[0] != a[i - 1][0] || p[1] != a[i - 1][1]); if (P.length < 3) return P;
  const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = Q => { const h = []; for (const p of Q) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p) } h.pop(); return h };
  return [...half(P), ...half(P.reverse())];
}
function minRect(P) {   // cv2.minAreaRect → [네 꼭짓점, 짧은 변]
  const H = hull(P); let best = null;
  if (H.length < 2) return [[H[0], H[0], H[0], H[0]], 0];
  for (let i = 0; i < H.length; i++) {
    const a = H[i], b = H[(i + 1) % H.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue;
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, y] of H) { const u = x * ux + y * uy, v = -x * uy + y * ux; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v }
    const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A - 1e-6) best = { A, ux, uy, u0, u1, v0, v1 };
  }
  const { ux, uy, u0, u1, v0, v1 } = best, pt = (u, v) => [u * ux - v * uy, u * uy + v * ux];
  return [[pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)], Math.min(u1 - u0, v1 - v0)];
}
function miniBox(P) {   // rapidocr get_mini_boxes: 왼쪽 위부터 시계 방향
  const [q, s] = minRect(P), p = q.map(v => v.map(x => Math.round(x * 1e4) / 1e4)).sort((a, b) => a[0] - b[0]);
  const [a, d] = p[1][1] > p[0][1] ? [0, 1] : [1, 0], [b, c] = p[3][1] > p[2][1] ? [2, 3] : [3, 2];
  return [[p[a], p[b], p[c], p[d]], s];
}
function unclip(B, ratio) {   // pyclipper 로 둥글게 넓히기
  let A = 0, L = 0; for (let i = 0; i < 4; i++) { const a = B[i], b = B[(i + 1) % 4]; A += a[0] * b[1] - a[1] * b[0]; L += Math.hypot(b[0] - a[0], b[1] - a[1]) }
  const D = Math.abs(A) / 2 * ratio / L, q = B.map(p => p.map(Math.trunc)), out = [], n = Math.max(1, Math.ceil(Math.PI / 2 / (2 * Math.acos(1 - Math.min(.25, D * .25) / D))));
  for (let i = 0; i < 4; i++) {
    const p = q[(i + 3) % 4], c = q[i], e = q[(i + 1) % 4], N = (s, t) => Math.atan2(-(t[0] - s[0]), t[1] - s[1]);
    let a = N(p, c), b = N(c, e); while (b < a - 1e-9) b += 2 * Math.PI; if (b - a > Math.PI) b = a;
    for (let k = 0; k <= n; k++) { const t = a + (b - a) * k / n; out.push([Math.round(c[0] + D * Math.cos(t)), Math.round(c[1] + D * Math.sin(t))]) }
  }
  return out;
}
function boxScore(P, W, H, B) {   // rapidocr box_score_fast: 상자 안 평균
  const xs = B.map(p => p[0]), ys = B.map(p => p[1]), f = (v, n) => lim(v, 0, n - 1);
  const x0 = f(Math.floor(Math.min(...xs)), W), x1 = f(Math.ceil(Math.max(...xs)), W), y0 = f(Math.floor(Math.min(...ys)), H), y1 = f(Math.ceil(Math.max(...ys)), H);
  const q = B.map(p => [Math.trunc(p[0] - x0), Math.trunc(p[1] - y0)]); let s = 0, n = 0;
  for (let y = 0; y <= y1 - y0; y++) {
    let a = 1e9, b = -1e9;
    for (let i = 0; i < 4; i++) { const u = q[i], v = q[(i + 1) % 4]; if (u[1] == v[1]) { if (u[1] == y) { a = Math.min(a, u[0], v[0]); b = Math.max(b, u[0], v[0]) } } else if (y >= Math.min(u[1], v[1]) && y <= Math.max(u[1], v[1])) { const x = u[0] + (v[0] - u[0]) * (y - u[1]) / (v[1] - u[1]); a = Math.min(a, x); b = Math.max(b, x) } }
    for (let x = Math.max(0, Math.round(a)); x <= Math.min(x1 - x0, Math.round(b)); x++) { s += P[(y + y0) * W + x + x0]; n++ }
  }
  return n ? s / n : 0;
}
function cropQuad(img, B) {   // rapidocr get_rotate_crop_image. 똑바른 상자는 그대로 잘라 낸다
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), w = Math.trunc(Math.max(D(B[0], B[1]), D(B[2], B[3]))), h = Math.trunc(Math.max(D(B[0], B[3]), D(B[1], B[2])));
  let o;
  if (B[0][0] == B[3][0] && B[1][0] == B[2][0] && B[0][1] == B[1][1] && B[2][1] == B[3][1]) o = cut(img, B[0][0], B[0][1], B[0][0] + w, B[0][1] + h);
  else {
    // 정사각형(0~w, 0~h) → 상자 네 꼭짓점으로 가는 원근 변환
    const [p0, p1, p2, p3] = B, dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], sx = p0[0] - p1[0] + p2[0] - p3[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], sy = p0[1] - p1[1] + p2[1] - p3[1], z = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / z, k = (dx1 * sy - sx * dy1) / z, a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + k * p3[0], d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + k * p3[1];
    const cw = f => { const A = -.75, q = f + 1, r = 1 - f, w0 = ((A * q - 5 * A) * q + 8 * A) * q - 4 * A, w1 = ((A + 2) * f - (A + 3)) * f * f + 1, w2 = ((A + 2) * r - (A + 3)) * r * r + 1; return [w0, w1, w2, 1 - w0 - w1 - w2] };
    o = { w, h, d: new Uint8Array(w * h * 3) };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, t = g * u + k * v + 1, X = (a * u + b * v + p0[0]) / t, Y = (d * u + e * v + p0[1]) / t, ix = Math.floor(X), iy = Math.floor(Y), wx = cw(X - ix), wy = cw(Y - iy);
      for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < 4; j++) { const r = lim(iy + j - 1, 0, img.h - 1) * img.w; for (let i = 0; i < 4; i++) s += img.d[(r + lim(ix + i - 1, 0, img.w - 1)) * 3 + c] * wx[i] * wy[j] } o.d[(y * w + x) * 3 + c] = u8(s) }
    }
  }
  if (o.h / o.w < 1.5) return o;
  const r = { w: o.h, h: o.w, d: new Uint8Array(o.d.length) };   // 세로로 긴 상자는 왼쪽으로 눕힌다
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) for (let c = 0; c < 3; c++) r.d[(y * r.w + x) * 3 + c] = o.d[(x * o.w + o.w - 1 - y) * 3 + c];
  return r;
}
