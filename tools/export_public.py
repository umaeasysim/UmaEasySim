"""공개용 폴더 만들기. 올리지는 않는다.

  python tools/export_public.py [받을 폴더]     기본: ../sim_public

  code/  공개 소스 저장소에 올릴 것 (코드만. DB·그림·글꼴·모델·엔진은 넣지 않는다)
  site/  웹페이지 저장소에 올릴 것 (dist_web 그대로. 먼저 python build.py --web)

넣을 것만 적어 두는 방식이라, 새 파일은 아래 목록에 걸리지 않으면 나가지 않는다.
마지막에 비밀값과 이 PC 의 폴더 이름이 있는지 검사하고, 있으면 멈춘다.
"""
import base64, gzip, os, re, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE.parent / 'sim_public'
CODE = ['build.py', 'LICENSE', 'ENGINE_IO.md', 'licenses/*.txt', 'characters/characters.js', 'data/build_data.py', 'data/make_evo_rules.py',
        'tests/*.js', 'tools/*.py', 'web/index.html', 'web/*.js', 'web/capture/*.js', 'web/core/*.js', 'web/css/*.css', 'web/html/*.html',
        'web/race_view/*.js', 'web/screens/*.js', 'web/screens/deck/*.js']
DATA = lambda p: p.name.endswith('_data.js') or p.name == 'wm.js'   # 게임 자료에서 정리한 표, 더미 그림의 숨은 표시(무늬와 코드)
BAD = [re.compile(p) for p in (rb'gh[pousr]_[A-Za-z0-9]{20,}', rb'github_pat_\w{20,}', rb'-----BEGIN [A-Z ]*PRIVATE KEY', rb'[A-Za-z]:(?:\\{1,2}|/)Users(?:\\{1,2}|/)\w',
                               rb'/(?:home|Users)/\w+/', rb'[\w.+-]+@(?:gmail|naver|daum|kakao|hanmail)\.\w+')]


def fresh(d):
    # .git 은 남기고 비운다 (이 폴더에서 바로 올릴 수 있게)
    d.mkdir(parents=True, exist_ok=True)
    for p in d.iterdir():
        if p.name != '.git':
            shutil.rmtree(p) if p.is_dir() else p.unlink()


def scan(d):
    hits = []
    for p in d.rglob('*'):
        if not p.is_file() or '.git' in p.relative_to(d).parts:
            continue
        b = [p.read_bytes()]
        if m := re.search(rb'"wasm2":"([^"]+)"', b[0]):   # 페이지 안에 묶인 엔진도 풀어서 본다
            b.append(gzip.decompress(base64.b64decode(m[1])))
        name = os.path.basename(os.path.expanduser('~')).encode()
        for x in b:
            hits += [f'{p.relative_to(d)}: {m[0][:60]!r}' for r in BAD if (m := r.search(x))]
            if len(name) > 3 and re.search(rb'[\\/]' + re.escape(name) + rb'[\\/]', x):
                hits.append(f'{p.relative_to(d)}: 이 PC 의 사용자 이름')
    return hits


def main():
    code, site, src = OUT / 'code', OUT / 'site', HERE / 'dist_web'
    if not (src / 'index.html').exists():
        sys.exit('dist_web 이 없습니다. python build.py --web 을 먼저 하세요.')
    fresh(code); fresh(site)
    for g in CODE:
        for p in HERE.glob(g):
            if p.is_file() and not DATA(p):
                t = code / p.relative_to(HERE); t.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(p, t)
    shutil.copyfile(HERE / 'public/README.md', code / 'README.md')
    shutil.copyfile(HERE / 'public/gitignore.txt', code / '.gitignore')
    shutil.copytree(src, site, dirs_exist_ok=True)
    for d in (code, site):
        f = [p for p in d.rglob('*') if p.is_file() and '.git' not in p.relative_to(d).parts]
        print(d, len(f), '개', round(sum(p.stat().st_size for p in f) / 1e6, 1), 'MB')
    if h := scan(code) + scan(site):
        sys.exit('공개하면 안 되는 내용이 있습니다:\n' + '\n'.join(h))
    print('비밀값·개인 경로 검사 통과')


if __name__ == '__main__':
    main()
