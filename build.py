"""레이스 시뮬레이터 빌드. 한 곳에서 데이터 → 화면을 만든다.

  python build.py            화면만 (web/ 을 고친 뒤)
  python build.py data       데이터 + 화면 (앱 DB·그림이나 data/ 자료가 바뀐 뒤)
  python build.py ours       엔진 WASM 을 cargo 로 다시 빌드한 뒤 화면까지 (엔진 저장소를 새 버전으로 받은 뒤)
  python build.py all        엔진 + 데이터 + 화면
  python build.py ... --web  웹용: 데이터를 파일로 나눠 dist_web/ 에 (코스 경로·그림은 필요할 때 받음)
  python build.py ... --app  설치판용: 라이트 설치 파일의 RaceSim 폴더에 넣을 것을 dist_app/ 에

엔진: UmaEasyPlay 레이스 엔진(own_engine/engine). ours() 가 WASM 과 코스·스킬 자료(own_engine/engine/data 의 courses.json, skills.json)를 화면 데이터에 더한다.
자료: data/course (코스 경로·구간·목록), data/skill (스킬 표). 출처는 data/SOURCES.txt
"""
import os, sys, shutil, subprocess, glob, json, gzip, base64

HERE = os.path.dirname(os.path.abspath(__file__))
RES = os.path.dirname(HERE)
APP = os.path.join(os.path.dirname(RES), 'UmaEasyPlay_Python')
WORK = os.path.join(HERE, 'build')        # 빌드 자리 (지워도 다시 만들어진다)
PY = sys.executable
HOME = os.path.expanduser('~')
GCC = glob.glob(os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Nuitka/Nuitka/Cache/downloads/gcc/x86_64/*/mingw64/bin'))


def sh(*a, cwd=None, **more):
    env = dict(os.environ, PYTHONUTF8='1', PYTHONDONTWRITEBYTECODE='1', **more,
               PATH=os.pathsep.join([os.path.expanduser('~/.cargo/bin'), *GCC, os.environ['PATH']]))
    exe = shutil.which(str(a[0]), path=env['PATH']) or str(a[0])   # Windows 는 바뀐 PATH 로 프로그램을 찾지 않는다
    subprocess.run([exe, *[str(x) for x in a[1:]]], cwd=cwd, env=env, check=True)


OWN = os.path.join(RES, 'own_engine', 'engine')   # 우리 엔진 저장소 (빌드만 하고 고치지 않는다)


def ours(build):
    w = os.path.join(OWN, 'target', 'wasm32-unknown-unknown', 'release', 'uma_wasm.wasm')
    if build:
        # 공개하는 파일이므로 WASM 에 이 PC 의 폴더 이름(사용자 이름 포함)이 남지 않게 바꿔 적는다
        cargo = os.environ.get('CARGO_HOME') or os.path.join(HOME, '.cargo')
        sh('cargo', 'build', '--release', '--target', 'wasm32-unknown-unknown', '-p', 'uma_wasm', cwd=OWN,
           CARGO_ENCODED_RUSTFLAGS='\x1f'.join(f'--remap-path-prefix={a}={b}' for a, b in ((HOME, 'home'), (OWN, 'engine'), (cargo, 'cargo'))))
    D = json.load(open(os.path.join(WORK, 'sim_data.json'), encoding='utf-8'))
    if os.path.exists(w):
        J = lambda f: json.load(open(os.path.join(OWN, 'data', f), encoding='utf-8'))
        c, s = J('courses.json'), J('skills.json')
        if HOME.encode() in open(w, 'rb').read():
            sys.exit('엔진 WASM 에 이 PC 의 폴더 이름이 들어 있습니다. python build.py ours 로 다시 만드세요.')
        z = lambda b: base64.b64encode(gzip.compress(b, 9, mtime=0)).decode()
        D['wasm2'] = z(open(w, 'rb').read())
        gz = lambda o: z(json.dumps(o, ensure_ascii=False, separators=(',', ':')).encode())
        D['ecourses'] = gz(c['courses'])   # 엔진용 코스는 고정 자료, 스킬 표는 dbgen.py 가 DB 쪽에 넣는다
        if 'eskills' not in D:   # 예전 방식으로 만든 sim_data.json
            D['eskills'], D['ours_skills'] = gz(s['skills']), sorted(int(k) for k in s['skills'])
        mine = json.loads(gzip.decompress(base64.b64decode(D['eskills'])))
        if diff := [k for k in {**mine, **s['skills']} if mine.get(k) != s['skills'].get(k)]:
            print(f'주의: 엔진 저장소의 skills.json 과 다른 스킬 {len(diff)}개. 엔진 쪽 보정이 맞으면 data/db_rules.json 의 skill_fix 에 넣으세요:', *diff[:10])
        D['ours_courses'] = sorted(int(k) for k in c['courses'])
        rev = subprocess.run(['git', '-C', OWN, 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True).stdout.strip()
        D['ours_ver'] = rev
        print('우리 엔진', rev, os.path.getsize(w), 'bytes')
    else:
        sys.exit('엔진 WASM 이 없습니다. python build.py ours 로 먼저 만드세요: ' + w)
    for k in ('wasm', 'master', 'master2', 'license'):   # 예전 자료 묶음에 남은 것
        D.pop(k, None)
    o = os.path.join(WORK, 'sim_data_ours.json')
    json.dump(D, open(o, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    return o


def data():
    os.makedirs(WORK, exist_ok=True)
    sh(PY, os.path.join(HERE, 'data', 'build_data.py'), APP, os.path.join(WORK, 'sim_data.json'))


def page(*kind):
    sh('node', os.path.join(HERE, 'web', 'build.js'), ours(False), *kind, PYTHON=PY)


if __name__ == '__main__':
    a = sys.argv[1:]
    if 'all' in a or 'data' in a:
        data()
    if 'all' in a or 'ours' in a:
        ours(True)
    for k in [x for x in ('--web', '--app') if x in a] or [None]:   # 둘 다 주면 차례로 만든다
        page(*[k] if k else [])
