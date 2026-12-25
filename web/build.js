// 화면 만들기. 사용: node web/build.js sim_data.json [--web]
// 앱용(기본): race_simulator.html 한 파일에 데이터까지 넣는다 (file:// 로 열어도 된다)
// 웹용(--web): dist_web/ 에 index.html + data/*.json + 그림 파일로 나눈다. 코스 경로는 고른 코스 것만 받는다 (http 서버 필요)
const fs = require('fs'), path = require('path');
const W = __dirname, r = f => fs.readFileSync(path.join(W, f), 'utf8');
const [dataFile, ...flags] = process.argv.slice(2), web = flags.includes('--web');

// 화면 파일 (이 순서로 한 스크립트에 이어 붙인다. 위에서 정의한 것을 아래에서 쓴다)
const CSS = ['css/base.css', 'css/setup.css', 'css/deck.css', 'css/plague.css', 'css/race.css', 'css/analyze.css', 'css/analyze_plague.css', 'css/mashin.css', 'css/rank.css', 'css/library.css', 'css/capture.css', 'css/lib.css', 'css/deckplan.css', 'css/inherit.css', 'css/theme.css'];
const HTML = ['html/setup.html', 'html/analyze.html', 'html/mashin.html', 'html/rank.html', 'html/library.html', 'html/deck.html', 'html/race.html', 'html/capture.html', 'html/deckplan.html', 'html/inherit.html', 'html/lib.html'];
const JS = [
  'core/base.js', 'core/store.js', 'core/ui.js', 'core/find.js', 'core/state.js', 'core/game.js', 'core/engine.js', 'core/pool.js', 'core/router.js',
  'race_view/model.js', 'race_view/render2d.js', 'race_view/render25.js', 'race_view/panel.js', 'race_view/detail.js', 'race_view/view.js',
  'screens/course.js', 'screens/team.js', 'screens/list.js', 'screens/editor.js', 'screens/import.js', 'capture/reader.js', 'screens/capture.js', 'screens/results.js',
  'screens/presets.js', 'screens/loh.js', 'screens/dummy.js',
  'screens/deck/skills.js', 'screens/deck/eval.js', 'screens/deck/phase.js', 'screens/deck/pick.js', 'screens/deck/view.js', 'screens/deck/disp_data.js', 'screens/deck/rating_data.js', 'screens/deck/wm_data.js', 'screens/deck/wm.js', 'screens/deck/game_extra.js', 'screens/deck/game.js', 'screens/deck/fill.js', 'screens/deck/recommend.js', 'screens/deck/plague.js',
  'core/plan.js', 'core/lib.js', 'screens/krcmp_data.js', 'screens/analyze.js', 'screens/analyze_plague.js', 'screens/mashin_calc.js', 'screens/mashin.js', 'screens/rank_calc.js', 'screens/rank.js', 'screens/library.js', 'screens/deckplan.js', 'screens/inherit_data.js', 'screens/inherit.js', 'screens/lib.js',
  'app.js'];

const D = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
D.worker = r('core/worker.js');
D.capWorker = ['capture/img.js', 'capture/ocr.js', 'capture/match.js', 'capture/worker.js'].map(r).join('\n');   // 캡처 읽기. 모델은 따로 capture_ocr.js (capture/build_assets.js 로 만든다)
const js = JS.filter(f => fs.existsSync(path.join(W, f))).map(f => `// ━━ ${f} ━━\n` + r(f)).join('');
function page(data) {
  let t = r('index.html');
  for (const [k, v] of [['/*CSS*/', CSS.map(r).join('')], ['<!--SCREENS-->', HTML.map(r).join('')], ['<!--NOTICES-->', r('../licenses/THIRD_PARTY.txt').replace(/&/g, '&amp;').replace(/</g, '&lt;')], ['/*JS*/', js], ['/*DATA*/null', data]]) {
    if (t.split(k).length != 2) throw Error('자리 표시가 하나가 아님: ' + k);
    t = t.replace(k, () => v);
  }
  return t;
}

if (!web) {
  const o = path.join(W, '..', 'race_simulator.html');
  fs.writeFileSync(o, page(JSON.stringify(D).replace(/</g, '\\u003c')));
  console.log(o, fs.statSync(o).size);
} else {
  // 그림(data: 주소)은 파일로, 코스 경로는 코스마다 파일로. 페이지 안의 D 는 가벼운 것만 남는다
  const out = path.join(W, '..', 'dist_web'), mk = d => fs.mkdirSync(path.join(out, d), { recursive: true });
  fs.rmSync(out, { recursive: true, force: true }); mk('img'); mk('paths');
  let n = 0;
  const img = v => { const m = /^data:image\/(\w+);base64,(.*)$/.exec(v); if (!m) return v; const f = `img/${(n++).toString(36)}.${m[1]}`; fs.writeFileSync(path.join(out, f), Buffer.from(m[2], 'base64')); return f; };
  for (const k of ['faces', 'icons', 'supi', 'gr']) D[k] = Object.fromEntries(Object.entries(D[k] || {}).map(([a, v]) => [a, img(v)]));
  D.sr = (D.sr || []).map(img);
  for (const [k, v] of Object.entries(D.paths)) fs.writeFileSync(path.join(out, 'paths', k + '.gz.b64'), v);
  D.paths = 'paths/';   // core/engine.js 가 필요할 때 받는다
  fs.writeFileSync(path.join(out, 'index.html'), page(JSON.stringify(D).replace(/</g, '\\u003c')));
  fs.copyFileSync(path.join(W, '..', 'capture_ocr.js'), path.join(out, 'capture_ocr.js'));
  mk('characters'); fs.copyFileSync(path.join(W, '..', 'characters', 'characters.js'), path.join(out, 'characters', 'characters.js'));
  fs.writeFileSync(path.join(out, '.nojekyll'), '');   // GitHub Pages 가 파일을 그대로 내보내게
  console.log(out, fs.statSync(path.join(out, 'index.html')).size, 'images', n, 'paths', fs.readdirSync(path.join(out, 'paths')).length);
}
