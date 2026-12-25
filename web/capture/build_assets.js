// 글자 읽기 묶음 만들기: assets/ → ../../capture_ocr.js (약 22MB). 사용: node web/capture/build_assets.js
// 모델이나 onnxruntime-web 을 바꿨을 때만 다시 만든다. 페이지는 '캡처 읽기'를 처음 쓸 때 이 파일을 불러온다 (file:// 에서도 된다)
// assets: PP-OCRv5 모델 2개(앱의 bin/models/rapid 와 같음), chars.json(모델 안의 글자표), shapes.b64(dummy_matcher.py 의 기준 그림), onnxruntime-web 1.31.1
const fs = require('fs'), path = require('path'), zlib = require('zlib'), A = path.join(__dirname, 'assets');
const z = f => zlib.gzipSync(fs.readFileSync(path.join(A, f)), { level: 9 }).toString('base64');
const o = { ort: z('ort.wasm.min.js'), mjs: z('ort-wasm-simd-threaded.mjs'), wasm: z('ort-wasm-simd-threaded.wasm'), det: z('ch_PP-OCRv5_det_mobile.onnx'), rec: z('korean_PP-OCRv5_rec_mobile.onnx'), chars: z('chars.json'), shapes: fs.readFileSync(path.join(A, 'shapes.b64'), 'utf8').trim() };
const out = path.join(__dirname, '..', '..', 'capture_ocr.js');
fs.writeFileSync(out, '/* PP-OCRv5 (PaddleOCR, Apache-2.0), onnxruntime-web (Microsoft, MIT) */window.UMA_OCR=' + JSON.stringify(o)); console.log(out, fs.statSync(out).size);
