// ── 캡처 읽기 Worker: init(자료·모델) → find(그림 → 상자와 한 줄 그림) / read(한 줄 그림들 → 글자) / match(상자들 → 출주자) ──
onmessage = async e => {
  const { id, op, a } = e.data;
  try {
    let r = true, move = [];
    if (op == 'init') {
      setDB(a.db); setShapes(a.shapes); CHARS = a.chars; ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = a.wasm; ort.env.wasm.wasmPaths = { mjs: URL.createObjectURL(new Blob([a.mjs], { type: 'text/javascript' })) };
      const o = { executionProviders: ['wasm'] }; SES = { det: await ort.InferenceSession.create(a.det, o), rec: await ort.InferenceSession.create(a.rec, o) };
    } else if (op == 'find') { r = await findText(fromRGBA(a.w, a.h, a.px)); move = [...new Set(r.flatMap(v => [v.line.d.buffer, v.again.d.buffer]))] }
    else if (op == 'read') r = await readLines(a);
    else if (op == 'match') r = readPages(a.map(p => ({ img: fromRGBA(p.w, p.h, p.px), boxes: p.boxes })));
    postMessage({ id, r }, move);
  } catch (x) { postMessage({ id, err: String(x?.message || x) }) }
};
