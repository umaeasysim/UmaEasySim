// 화면 만들기. 사용: node web/build.js sim_data.json [--web | --app]
// 기본: 이 폴더에 race_simulator.html 과 db/ 와 version.json (file:// 로 열어도 된다)
// --app: dist_app/ 에 설치판에 넣을 것만 모은다 (RaceSim 폴더 그대로)
// --web: dist_web/ 에 모은다. 그림과 코스 경로를 파일로 나눠 필요할 때만 받는다 (http 서버 필요)
// 게임 자료는 화면에 넣지 않고 db/ 에 따로 둔다. 나누는 방법은 data/pack.py
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const W = __dirname, r = f => fs.readFileSync(path.join(W, f), 'utf8');
const [dataFile, ...flags] = process.argv.slice(2), web = flags.includes('--web'), app = flags.includes('--app');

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

const NEEDS_LITE = '1.1.0';   // 이 화면이 필요로 하는 가장 낮은 라이트 앱 버전. 앱의 새 기능(sim_popup.py, simdb)에 기대게 되거나 pack.py 의 FMT 를 바꾸면 올린다
const D = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const P = { wasm2: D.wasm2, ours_ver: D.ours_ver, gfont: D.gfont };   // 화면에 넣는 것. 나머지는 db/ 로 간다
P.worker = r('core/worker.js');
P.capWorker = ['capture/img.js', 'capture/ocr.js', 'capture/match.js', 'capture/worker.js'].map(r).join('\n');   // 캡처 읽기. 모델은 따로 capture_ocr.js (capture/build_assets.js 로 만든다)
const js = JS.filter(f => fs.existsSync(path.join(W, f))).map(f => `// ━━ ${f} ━━\n` + r(f)).join('');
function page(data) {
  let t = r('index.html');
  for (const [k, v] of [['/*CSS*/', CSS.map(r).join('')], ['<!--SCREENS-->', HTML.map(r).join('')], ['<!--NOTICES-->', r('../licenses/THIRD_PARTY.txt').replace(/&/g, '&amp;').replace(/</g, '&lt;')], ['/*JS*/', js], ['/*PAGE*/null', data]]) {
    if (t.split(k).length != 2) throw Error('자리 표시가 하나가 아님: ' + k);
    t = t.replace(k, () => v);
  }
  return t;
}

const root = path.join(W, '..'), out = web ? path.join(root, 'dist_web') : app ? path.join(root, 'dist_app') : root;
if (web || app) { fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out); }
const html = path.join(out, web ? 'index.html' : 'race_simulator.html');
fs.writeFileSync(html, page(JSON.stringify(P).replace(/</g, '\\u003c')));
execFileSync(process.env.PYTHON || (process.platform == 'win32' ? 'python' : 'python3'), [path.join(root, 'data', 'pack.py'), dataFile, out, ...(web ? ['--web'] : [])], { stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1' } });
if (web || app) {
  fs.copyFileSync(path.join(root, 'capture_ocr.js'), path.join(out, 'capture_ocr.js'));
  fs.mkdirSync(path.join(out, 'characters')); fs.copyFileSync(path.join(root, 'characters', 'characters.js'), path.join(out, 'characters', 'characters.js'));
}
if (app) {
  // app.json: 라이트 앱이 시뮬레이터 프로그램만 따로 업데이트할 때 웹의 app/app.json 과 비교한다 (tools/export_public.py 가 올릴 폴더를 만든다)
  // version.json 에 넣지 않는 까닭: pack.save 가 DB 를 바꿀 때마다 fmt 와 parts 만으로 다시 쓴다. db.js 와 img.js 는 앱이 자기 DB 로 만들므로 여기 없다
  const sha = b => require('crypto').createHash('sha256').update(b).digest('hex');
  const { fmt, parts } = JSON.parse(fs.readFileSync(path.join(out, 'version.json'), 'utf8'));
  // url 은 사이트 맨 위부터. 웹에 똑같은 파일이 있으면 그것을 가리킨다
  const files = [['race_simulator.html', 'app/race_simulator.html'], ['db/fixed.js', 'app/fixed.js'], ['db/rules.json', 'app/rules.json'], ['capture_ocr.js', 'capture_ocr.js'], ['characters/characters.js', 'characters/characters.js']]
    .map(([file, url]) => { const b = fs.readFileSync(path.join(out, file)); return { file, url, size: b.length, sha256: sha(b) }; });
  // fixed.js 에는 만든 날이 들어 있다. 내용이 그대로면 ver 도 그대로이게 내용으로 만든 버전을 쓴다
  const ver = sha(files.map(f => f.file + ':' + (f.file == 'db/fixed.js' ? parts.fixed.ver : f.sha256)).join('\n')).slice(0, 10);
  fs.writeFileSync(path.join(out, 'app.json'), JSON.stringify({ fmt, ver, made: new Date().toISOString().slice(0, 19) + 'Z', needs_lite: NEEDS_LITE, files }, null, 1));
}
if (web) {
  fs.writeFileSync(path.join(out, '.nojekyll'), '');   // GitHub Pages 가 파일을 그대로 내보내게
  // 하루 한 번 자동 업데이트 (site/update.py). config.json 의 auto 가 true 일 때만 움직인다
  const up = (from, to) => { fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true }); fs.copyFileSync(path.join(root, from), path.join(out, to)); };
  for (const f of ['update.py', 'check.mjs', 'config.json']) up('site/' + f, 'update/' + f);
  for (const f of ['dbgen.py', 'pack.py']) up('data/' + f, 'update/' + f);
  up('site/update-db.yml', '.github/workflows/update-db.yml');
}
console.log(html, fs.statSync(html).size);
