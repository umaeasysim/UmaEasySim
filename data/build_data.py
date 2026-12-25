"""시뮬레이터 자료 묶음. 코스·랭크 그림·편성처럼 게임 DB 에 없는 것을 여기서 모으고, 게임 DB 에서 나오는 것은 dbgen.py 로 만든다. 사용: python build_data.py <앱 폴더> <출력 json> [공용 폴더]
GameTora 자료 위치: 앱의 config.ini [SHARED_DB] ROOT (앱과 같은 설정). 비어 있으면 앱의 json/uma_data.
[공용 폴더]는 시험용으로 설정 대신 쓴다 ("" 를 주면 앱 폴더)
자료 위치: data/course (코스). 출처는 data/SOURCES.txt"""
import base64, configparser, glob, gzip, json, os, sys
import numpy as np
APP, OUT = sys.argv[1:3]; HERE = os.path.dirname(os.path.abspath(__file__)); RES = HERE + '/../..'
sys.path[:0] = [os.path.abspath(HERE), APP]; os.chdir(APP)
import dbgen, pack
from global_utils import app_path, resource_path
def shared_root():
    if len(sys.argv) > 3: return sys.argv[3].strip()
    c = configparser.ConfigParser(); c.optionxform = str; c.read(resource_path('config.ini', is_external=True), encoding='utf-8')
    return c.get('SHARED_DB', 'ROOT', fallback='').strip()
SHARED = None
if root := shared_root():   # 쓸 수 없으면 앱 폴더로 바꾸지 않고 멈춘다
    import global_utils
    global_utils.set_shared_db_root(root); SHARED = global_utils.shared_db().resolve()
    if SHARED is None: sys.exit(f'오류: 공용 DB 를 쓸 수 없습니다. {global_utils.shared_db().error}')
    for x in SHARED.problems: print('주의: 건너뛴 공용 버전', x)
UD = app_path('uma_data'); print('GameTora 자료', UD)
SKILL_IMG, CHARA_IMG = app_path('skill_icons'), app_path('char_icons')
icon_png = lambda i: os.path.join(SKILL_IMG, f'{i}.png')
face_png = lambda c: os.path.join(CHARA_IMG, f'{c // 100}_{c}.png')
def need(what, n, least):   # 그림이 없으면 조용히 빠지므로 여기서 멈춘다 (2026-12-20 기준 얼굴 276, 아이콘 119)
    if n < least: sys.exit(f'오류: {what} 그림이 {n}개뿐입니다 (최소 {least}개). 우마이지플레이 앱을 한 번 실행해 그림을 새 위치로 옮긴 뒤 다시 하세요.')
for what, d, least in (('스킬 아이콘', SKILL_IMG, 113), ('캐릭터 얼굴', CHARA_IMG, 262)): need(what, len(glob.glob(os.path.join(glob.escape(d), '*.png'))), least)
DATA = HERE + '/course/'
J = lambda p: json.load(open(p, encoding='utf-8'))
def gz(s): return base64.b64encode(gzip.compress((s if isinstance(s, str) else json.dumps(s, ensure_ascii=False, separators=(',', ':'))).encode(), 9, mtime=0)).decode()
def f32(o):   # 값은 그대로 두고 글자 수만 줄인다 (엔진은 f32 로 읽는다)
    if isinstance(o, float):
        s = float(str(np.float32(o))); assert np.float32(s) == np.float32(o); return int(s) if s == int(s) else s
    return [f32(x) for x in o] if isinstance(o, list) else {k: f32(v) for k, v in o.items()} if isinstance(o, dict) else o
D = {}
CL = J(DATA + 'course_list.json')
TRACK = {10001: '삿포로', 10002: '하코다테', 10003: '니가타', 10004: '후쿠시마', 10005: '나카야마', 10006: '도쿄', 10007: '주쿄', 10008: '교토', 10009: '한신', 10010: '코쿠라', 10101: '오이', 10103: '가와사키', 10104: '후나바시', 10105: '모리오카', 10201: '롱샹', 10202: '산타 아니타', 10203: '도빌'}
app = {int(c['id']): (int(t['id']), c) for t in J(UD + '/racetracks.json') for c in t['courses']}
D['courses'], D['ev'], D['paths'], skip = [], {}, {}, []
for cid, tid, dist, ground, inout, turn in CL['rows']:
    st = [f'an_pos_race{tid:04}_00_{dist:04}_{ground-1:02}_{inout-1}_0', f'an_pos_race{tid:04}_01_0000_{ground-1:02}_0_0']
    if cid not in app or not os.path.exists(DATA + f'courseeventparam/{cid}.json') or not os.path.exists(DATA + f'coursepath/{st[0]}.json'): skip.append(cid); continue
    for s in st:
        p = DATA + f'coursepath/{s}.json'
        if s not in D['paths'] and os.path.exists(p): D['paths'][s] = gz(f32(J(p)))
    D['ev'][cid] = J(DATA + f'courseeventparam/{cid}.json'); D['courses'].append([cid, tid, dist, ground, inout, turn, [s for s in st if s in D['paths']]])
D['ev'] = gz(D['ev']); D['tracks'] = {t: TRACK.get(t, str(t)) for t in {c[1] for c in D['courses']}}
ids = {c[0] for c in D['courses']}; D['missing_courses'] = [f"{TRACK.get(app[i][0], app[i][0])} {app[i][1]['length']}m" for i in app if i not in ids]
ER = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'event_rules.json'), encoding='utf-8')); D['ban'] = [i for k in ('notice_skills', 'extra_skills') for i in ER['rules']['no_debuff'][k]]
B64 = lambda p: 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
D['loh'] = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'loh_npc.json'), encoding='utf-8')); D['loh']['pool'] = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../loh_mob/loh_mob.json'), encoding='utf-8'))['pool']  # make_loh.py, loh_mob/make_pool.py
D['sr'] = [B64(f'images/rank/simple/{n:02d}.png') for n in range(149)]  # 스탯 랭크 그림: 0=G ... 17=SS+, 1200부터 10마다 한 단계
def B64S(p, px):   # 종합 랭크 배지: 128 → px 로 줄여 넣는다 (인게임 보기 이미지용)
    from PIL import Image; import io; b = io.BytesIO(); Image.open(p).convert('RGBA').resize((px, px), Image.LANCZOS).save(b, 'WEBP', quality=88); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
D['rb'] = [B64S(f'images/rank/badge/{n:02d}.png', 112) for n in range(141)]  # 종합 랭크 배지 0~140 (평가점 ~10만까지), rank_table.json 의 min 과 같은 번호
D['rmin'] = json.load(open('json/rank_table.json', encoding='utf-8'))['min'][:141]
# 인게임 보기 이미지 글꼴: 재배포 가능한 OFL 글꼴의 부분 글꼴 (sim_proto/fonts, 바꾸려면 파일만 바꾸면 된다)
GF = lambda n: 'data:font/woff2;base64,' + base64.b64encode(open(os.path.join(HERE, '..', 'fonts', n), 'rb').read()).decode()
# [굵기 범위, 파일]: 보통 글자 = 나눔스퀘어라운드 B, 굵은 글자 = EB (둘 다 OFL). 다른 글꼴로 바꾸려면 이 줄의 파일 이름만 바꾸면 된다
D['gfont'] = [['100 599', GF('nsr_b_sub.woff2')], ['600 900', GF('nsr_eb_sub.woff2')]]
D['gr'] = {g: B64(f'images/rank/simple/{n:02d}.png') for g, n in zip('GFEDCBAS', range(0, 16, 2))}
PRE = HERE + '/presets/'; D['setver'] = {}; D['sets'] = []
for s in J(PRE + 'index.json')['sets']: D['sets'].append(J(PRE + s['file'])); D['setver'][s['id']] = s['version']
for p in sorted(glob.glob(PRE + 'measured/*.json')): D['sets'].append(J(p)); D['setver'][J(p)['id']] = J(p).get('version', 1)
D['sample'] = J(HERE + '/sample_race.json'); D['terms'] = J(RES + '/terms_ko.json')
# 게임 DB 에서 나오는 것 (스킬, 캐릭터, 카드, 일정, 그림). 웹 자동 업데이트와 앱의 'DB 업데이트' 도 같은 코드를 쓴다
SUP_IMG = app_path('sup_icons')
def pic(kind, i):
    p = {'faces': face_png, 'icons': icon_png, 'supi': lambda n: os.path.join(SUP_IMG, f'{n}.png')}[kind](int(i))
    if not os.path.exists(p) or kind == 'icons' and dbgen.hashlib.md5(open(p, 'rb').read()).hexdigest() == dbgen.QMARK: return None
    return B64S(p, 128) if kind == 'supi' else B64(p)   # 서포트 카드: 원본 크기 128 그대로 webp 로 (고르기 창에서 최대 160px 로 보인다)
gdb, img, note = dbgen.build({n: J(f'{UD}/{n}.json') for n in dbgen.FILES}, pack.rules(), json.loads(json.dumps(D)), pic); print(*note, sep='\n')
for k, what, least in (('supi', '서포트 카드', 460), ('icons', '스킬 아이콘', 113), ('faces', '캐릭터 얼굴', 262)): need(what, len(img[k]), least)
D.update(gdb); D.update(img)
D['built'] = pack.today()
if SHARED: D['db_ver'] = SHARED.version   # 어느 공용 버전으로 만들었는지 적어 두기만 한다 (저장된 결과의 키에는 넣지 않는다)
json.dump(D, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('코스', len(D['courses']), '엔진에 자료가 없는 코스', len(D['missing_courses']), 'skip', skip, '대회', len(D['events']), '스킬', len(D['skills']), '카드', len(D['cards']), {k: len(json.dumps(v)) // 1000 for k, v in D.items()})
