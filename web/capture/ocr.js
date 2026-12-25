// ── 캡처 읽기: 글자 상자 찾기와 읽기. 앱의 rapid_ocr.py(RapidOCR 3.10 + PP-OCRv5)와 같은 순서와 설정 ──
let SES = null, CHARS = null;
const rgbT = (img, W, H, out, off, f) => { const n = W * H; for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) { const s = (y * img.w + x) * 3, t = off + y * W + x; out[t] = f(img.d[s + 2], 0); out[t + n] = f(img.d[s + 1], 1); out[t + 2 * n] = f(img.d[s], 2) } };   // 모델은 BGR 순서
async function detect(img) {
  const { w, h } = img, r = Math.max(w, h) > 1920 ? 1920 / Math.max(w, h) : 1, W = rint(Math.trunc(w * r) / 32) * 32, H = rint(Math.trunc(h * r) / 32) * 32; if (!W || !H) return [];
  const x = new Float32Array(W * H * 3); rgbT(resize(img, W, H), W, H, x, 0, v => (v / 255 - .5) / .5);
  const o = await SES.det.run({ [SES.det.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, H, W]) }), P = o[SES.det.outputNames[0]].data;
  // 0.3 보다 큰 곳을 이어진 덩어리로 묶고, 덩어리마다 가장자리 점으로 상자를 만든다
  const seen = new Uint8Array(W * H), st = new Int32Array(W * H), out = [];
  for (let i = 0; i < W * H; i++) if (P[i] > .3 && !seen[i]) {
    let n = 0; st[n++] = i; seen[i] = 1; const L = new Map();
    while (n) {
      const p = st[--n], px = p % W, py = (p - px) / W, e = L.get(py); if (!e) L.set(py, [px, px]); else { if (px < e[0]) e[0] = px; if (px > e[1]) e[1] = px }
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (!seen[q] && P[q] > .3) { seen[q] = 1; st[n++] = q } }
    }
    const pts = []; for (const [y, [a, b]] of L) pts.push([a, y], [b, y]);
    let [B, s] = miniBox(pts); if (s < 3 || boxScore(P, W, H, B) < .5) continue;
    [B, s] = miniBox(unclip(B, 1.5)); if (s < 5) continue;
    B = B.map(([a, b]) => [lim(rint(a / W * w), 0, w), lim(rint(b / H * h), 0, h)]);
    const X = B.slice().sort((a, b) => a[0] - b[0]), l = X.slice(0, 2).sort((a, b) => a[1] - b[1]), g = X.slice(2).sort((a, b) => a[1] - b[1]);
    B = [l[0], g[0], g[1], l[1]].map(([a, b]) => [lim(a, 0, w - 1), lim(b, 0, h - 1)]);
    if (Math.trunc(Math.hypot(B[0][0] - B[1][0], B[0][1] - B[1][1])) > 3 && Math.trunc(Math.hypot(B[0][0] - B[3][0], B[0][1] - B[3][1])) > 3) out.push(B);
  }
  out.sort((a, b) => a[0][1] - b[0][1]); let line = 0;
  return out.map((B, i) => { if (i && B[0][1] - out[i - 1][0][1] >= 10) line++; return [line, B] }).sort((a, b) => a[0] - b[0] || a[1][0][0] - b[1][0][0]).map(v => v[1]);
}
// 한 장: 상자들과, 읽을 한 줄 그림들. again = 자신 없을 때 다시 읽을 확대 그림
async function findText(src) {
  const k = src.w < 1000 ? 2 : 1; let img = k == 1 ? src : resize(src, 0, 0, true, 2), rx = 1, ry = 1; const W = img.w, H = img.h;
  if (Math.max(W, H) > 4000) { const r = 4000 / Math.max(W, H), w = rint(Math.trunc(W * r) / 32) * 32, h = rint(Math.trunc(H * r) / 32) * 32; img = resize(img, w, h); rx = W / w; ry = H / h }
  return (await detect(img)).map(B => {
    const xs = B.map(p => lim(p[0] * rx, 0, W) / k), ys = B.map(p => lim(p[1] * ry, 0, H) / k), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const c = cut(src, Math.max(0, Math.trunc(b[0]) - 4), Math.max(0, Math.trunc(b[1]) - 4), Math.min(src.w, Math.trunc(b[2]) + 7), Math.min(src.h, Math.trunc(b[3]) + 5));
    return { box: b, line: cropQuad(img, B), again: resize(c, 0, 0, true, Math.min(4, Math.max(1, 48 / c.h))) };
  });
}
async function readLines(L) {   // 비율이 비슷한 줄 최대 6개를 한 번에
  let m = 320 / 48; for (const c of L) m = Math.max(m, c.w / c.h);
  const W = Math.trunc(48 * m), x = new Float32Array(L.length * 3 * 48 * W);
  L.forEach((c, i) => { const w = Math.min(W, Math.ceil(48 * (c.w / c.h))); rgbT(resize(c, w, 48), W, 48, x, i * 3 * 48 * W, v => (v / 255 - .5) / .5) });
  const o = (await SES.rec.run({ [SES.rec.inputNames[0]]: new ort.Tensor('float32', x, [L.length, 3, 48, W]) }))[SES.rec.outputNames[0]], [N, T, C] = o.dims, y = o.data, out = [];
  for (let n = 0; n < N; n++) {
    let t = '', s = 0, k = 0, prev = -1;
    for (let i = 0; i < T; i++) { const b = (n * T + i) * C; let j = 0, v = y[b]; for (let c = 1; c < C; c++) if (y[b + c] > v) { v = y[b + c]; j = c } if (j && j != prev) { t += j == C - 1 ? ' ' : CHARS[j - 1]; s += v; k++ } prev = j }
    out.push([t, k ? s / k : 0]);
  }
  return out;
}
