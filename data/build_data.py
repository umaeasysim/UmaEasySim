"""시뮬레이터 화면에 넣을 자료 묶음. 사용: python build_data.py <앱 폴더> <출력 json> [공용 폴더]
GameTora 자료 위치: 앱의 config.ini [SHARED_DB] ROOT (앱과 같은 설정). 비어 있으면 앱의 json/uma_data.
[공용 폴더]는 시험용으로 설정 대신 쓴다 ("" 를 주면 앱 폴더)
자료 위치: data/course (코스), data/skill (스킬 표). 출처는 data/SOURCES.txt"""
import base64, configparser, glob, gzip, hashlib, json, os, re, sqlite3, sys, time
import numpy as np
APP, OUT = sys.argv[1:3]; HERE = os.path.dirname(os.path.abspath(__file__)); RES = HERE + '/../..'
sys.path.insert(0, APP); os.chdir(APP)
import dummy_matcher as dm, race_schedule as rs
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
db = dm.UmaDB(); DATA = HERE + '/course/'; SK = HERE + '/skill/'
J = lambda p: json.load(open(p, encoding='utf-8'))
def gz(s): return base64.b64encode(gzip.compress((s if isinstance(s, str) else json.dumps(s, ensure_ascii=False, separators=(',', ':'))).encode(), 9, mtime=0)).decode()
def f32(o):   # 값은 그대로 두고 글자 수만 줄인다 (엔진은 f32 로 읽는다)
    if isinstance(o, float):
        s = float(str(np.float32(o))); assert np.float32(s) == np.float32(o); return int(s) if s == int(s) else s
    return [f32(x) for x in o] if isinstance(o, list) else {k: f32(v) for k, v in o.items()} if isinstance(o, dict) else o
conv = J(SK + 'engine_skills_kr.json'); D = {}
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
tm = {(k, e['id']): e['race'].get('time') or 2 for k in ('cm', 'loh') for l in ('jp', 'ko') for e in J(UD + f'/events_{k}_{l}.json')}
ER = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'event_rules.json'), encoding='utf-8')); D['ban'] = [i for k in ('notice_skills', 'extra_skills') for i in ER['rules']['no_debuff'][k]]
D['events'] = [[e.title(TRACK.get(e.track_id, '')), e.course_id, e.season, e.weather, e.ground_cond, rs.STATUS_KO[e.status], e.kr_period() or '일섭 ' + e.jp_period(), tm[e.kind, e.round], ER['events'].get(f'{e.kind}{e.round}', {}).get('basis', '')] for e in rs.sort_for_display(rs.load_events(UD)) if e.course_id in ids]
cov = {x[0]: [0 if 'none' in k else 1, x[2]] for k, v in J(SK + 'coverage.json').items() for x in v}
raw = {str(s['id']): s for s in J(UD + '/skills.json')}; gene = {str(s['gene_version']['id']): s for s in raw.values() if s.get('gene_version')}
D['skills'] = {}; D['sk2'] = {}   # sk2: 스킬 도감용 [일본어 이름, 영어 이름, 분류 태그, [[기본 지속(1/10000초), [[효과 종류, 값]…], 조건, 미리 조건]…]]
for i in conv:
    s = raw.get(i) or gene.get(i) or {}; g = (s.get('gene_version') or {}) if i not in raw else s
    n = db.skill_name(i); D['skills'][i] = [n, g.get('desc_ko') or s.get('desc_ko') or s.get('jpdesc') or '', g.get('iconid') or s.get('iconid') or 0, conv[i]['rarity'], int(db.kr_released(i)), conv[i]['group_id'], *(cov.get(int(i), []))]
    D['sk2'][i] = [s.get('jpname') or '', s.get('enname') or s.get('name_en') or '', ' '.join(s.get('type') or []), [[c.get('base_time', 0), [[e.get('type'), e.get('value')] for e in c.get('effects', [])], c.get('condition') or '', c.get('precondition') or ''] for c in (g.get('condition_groups') or s.get('condition_groups') or [])]]
D['inh'] = {i: int(g) for g, s in gene.items() if (i := str(s['id'])) in conv and g in conv}   # 고유기 → 계승기 번호. 앞자리만 9로 바꾼 번호가 아닌 것도 있다 (111091 → 92111091)
B64 = lambda p: 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
SCN = {24: '해외 적성 Lv 합계', 26: 'U.A.F. 결승 우승 수', 27: '요리 Pt', 28: '연구 Lv', 30: '팬에게 받은 러브', 31: '발전 Pt'}
D['est'] = {i: f'{SCN[u]}에 따라 커지는 효과를 최대치로 계산합니다' for i, c in conv.items() for d in c['details'] for a in d['abilities'] if (u := a['ability_value_usage']) in SCN and a['ability_type']}
# 같은 계열 안의 단계. 원본 DB에 없는 새 스킬은 모두 1로 들어 있어서 등급(일반<금색)과 ○◎× 로 다시 매긴다
D['rate'] = {i: conv[i]['group_rate'] for i in conv}; grp = {}
for i, c in conv.items():
    if i[0] != '9' and c['rarity'] < 3: grp.setdefault(c['group_id'], []).append(i)
for g in grp.values():
    jp = {i: (raw.get(i) or {}).get('jpname') or '' for i in g}; up = sorted((i for i in g if D['rate'][i] > 0 and not jp[i].endswith('×')), key=lambda i: (conv[i]['rarity'], jp[i].endswith('◎'), -int(i)))
    for i in g:
        if jp[i].endswith('×'): D['rate'][i] = -1
    for k, i in enumerate(up, 1): D['rate'][i] = k
fam = {}
for i, c in conv.items():
    if i[0] != '9' and c['rarity'] < 3 and D['rate'][i] > 0: fam.setdefault(c['group_id'], []).append((D['rate'][i], int(i)))
D['low'] = {i: [x for r, x in sorted(fam[g], reverse=True) if r < rr] for g in fam for rr, i in fam[g] if len(fam[g]) > 1}   # 먼저 사야 하는 아래 단계
D['cost'] = {i: raw[i]['cost'] for i in conv if i in raw and raw[i].get('cost') and raw[i]['rarity'] < 3}
D['evo'], D['evoS'], D['evoC'] = {}, {}, {}   # 의상별, 시나리오별 [진화, 원본], 진화 조건
EVO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'evo_rules.json'), encoding='utf-8'))
for i, s in raw.items():
    p = s.get('pre_evo')
    if s['rarity'] == 6 and p and p.get('card_id') and i in conv and str(p['old']) in conv and db.kr_released(i): D['evo'].setdefault(p['card_id'], []).append([int(i), p['old']])
    if s['rarity'] == 6 and p and p.get('scenario_id') and i in conv and str(p['old']) in conv and cov.get(int(i), [1])[0]: D['evoS'].setdefault(p['scenario_id'], []).append([int(i), p['old']])
for L2 in [*D['evo'].values(), *D['evoS'].values()]:
    for n, o in L2:
        D['evoC'][n] = EVO.get(str(n), {}).get('cond', []); ic = D['skills'][str(n)][2]
        # 그림이 없거나 물음표 그림(앱이 받을 때 아직 없던 시나리오 아이콘)이면 원본 스킬과 같은 종류의 진화 아이콘으로
        if not os.path.exists(icon_png(ic)) or ic in (20311, 20312, 20316): D['skills'][str(n)][2] = D['skills'][str(o)][2] // 10 * 10 + 6
# 진화 조건의 '○○ 스킬 n개'를 세기 위한 분류
KIND = {'run': 's1', 'ldr': 's2', 'btw': 's3', 'cha': 's4', 'sho': 'd0', 'mil': 'd1', 'med': 'd2', 'lng': 'd3', 'tur': 't1', 'dir': 't2'}; D['kind'] = {}
for i, c in conv.items():
    if i in raw and (raw[i]['rarity'] < 3 or raw[i]['rarity'] == 6):
        k = {KIND[t] for t in raw[i]['type'] if t in KIND}
        for d in c['details']:
            for a in d['abilities']:
                if a['ability_type'] and a['float_ability_value'] > 0: k.add({27: 'speed', 22: 'speed', 31: 'accel', 9: 'reco', 28: 'lane'}.get(a['ability_type'], 'green' if a['ability_type'] < 6 else ''))
        if k - {''}: D['kind'][i] = sorted(k - {''})
D['sup'] = [[s['support_id'], s['name_ko'], s.get('title_ko') or s['title_ja'], s['rarity'], [x for x in s['hints']['hint_skills'] if str(x) in conv and db.kr_released(x)], [x for x in s['event_skills'] if str(x) in conv and db.kr_released(x)], s['type']] for s in sorted(J(UD + '/support-cards.json'), key=lambda s: (s['rarity'], s.get('release_ko') or ''), reverse=True) if s.get('release_ko')]
# 서포트 카드 이벤트의 상위(금) 스킬 힌트 레벨: [최소, 최대]. 선택지와 성공·실패에 따라 다르고, 여러 이벤트에서 얻으면 더해진다 (최대 5)
def gold_hints():
    import re
    ev = {}
    def walk(k, x, only=None):
        if not isinstance(x, list): return
        if len(x) >= 2 and isinstance(x[0], (str, int)) and isinstance(x[1], list) and x[1] and all(isinstance(c, list) and len(c) == 2 and isinstance(c[0], str) for c in x[1]): ev.setdefault(k, []).append((x[0] if isinstance(x[0], int) and x[0] >= 10000 else only, x[1])); x = x[2:]
        if len(x) == 2 and isinstance(x[0], int) and x[0] >= 10000 and isinstance(x[1], list): only = x[0]
        for y in x: walk(k, y, only)
    for n in ('ssr', 'sr', 'friend', 'group'):
        for r in J(UD + f'/te_{n}.json'): walk(r[0], r[1:])
    out, miss = {}, []
    for s in D['sup']:
        for g in s[5]:
            if D['skills'][str(g)][3] != 2: continue
            lo, hi, one = 0, 0, []
            for only, ch in ev.get(s[0], []) + ev.get(charof[s[0]], []):
                if only and only != s[0]: continue
                per = [[int(v) for r in c[1] for v in ([r[1]] if r[0] == 'sk' and len(r) > 2 and r[2] == g else [p for q in r[2] if q.get('d') == g for p in [q['v']]] if r[0] == 'sr' and len(r) > 2 and isinstance(r[2], list) and all(isinstance(q, dict) for q in r[2]) else []) for v in re.findall(r'\d+', str(v))] for c in ch]
                al = [v for p in per for v in p]
                if not al: continue
                one += al; hi += max(al); lo += min(al) if all(per) else 0
            if one: out.setdefault(s[0], {})[g] = [min(5, max(lo, min(one))), min(5, hi)]
            else: miss.append((s[1], s[2], D['skills'][str(g)][0]))
    print('카드 금색 힌트', sum(map(len, out.values())), '자료 없음', miss); return out
charof = {s['support_id']: s['char_id'] for s in J(UD + '/support-cards.json')}
D['gh'] = gold_hints()
D['loh'] = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'loh_npc.json'), encoding='utf-8')); D['loh']['pool'] = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../loh_mob/loh_mob.json'), encoding='utf-8'))['pool']  # make_loh.py, loh_mob/make_pool.py
D['sr'] = [B64(f'images/rank/simple/{n:02d}.png') for n in range(149)]  # 스탯 랭크 그림: 0=G ... 17=SS+, 1200부터 10마다 한 단계
def B64S(p, px):   # 종합 랭크 배지: 128 → px 로 줄여 넣는다 (인게임 보기 이미지용)
    from PIL import Image; import io; b = io.BytesIO(); Image.open(p).convert('RGBA').resize((px, px), Image.LANCZOS).save(b, 'WEBP', quality=88); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
SUP_IMG = app_path('sup_icons')   # 서포트 카드 그림: 원본 크기 128 그대로 webp 로 (한국 출시 카드만, 고르기 창에서 최대 160px 로 보인다)
D['supi'] = {s[0]: B64S(p, 128) for s in D['sup'] if os.path.exists(p := os.path.join(SUP_IMG, f'{s[0]}.png'))}; need('서포트 카드', len(D['supi']), 460)
D['rb'] = [B64S(f'images/rank/badge/{n:02d}.png', 112) for n in range(141)]  # 종합 랭크 배지 0~140 (평가점 ~10만까지), rank_table.json 의 min 과 같은 번호
D['rmin'] = json.load(open('json/rank_table.json', encoding='utf-8'))['min'][:141]
# 인게임 보기 이미지 글꼴: 재배포 가능한 OFL 글꼴의 부분 글꼴 (sim_proto/fonts, 바꾸려면 파일만 바꾸면 된다)
GF = lambda n: 'data:font/woff2;base64,' + base64.b64encode(open(os.path.join(HERE, '..', 'fonts', n), 'rb').read()).decode()
# [굵기 범위, 파일]: 보통 글자 = 나눔스퀘어라운드 B, 굵은 글자 = EB (둘 다 OFL). 다른 글꼴로 바꾸려면 이 줄의 파일 이름만 바꾸면 된다
D['gfont'] = [['100 599', GF('nsr_b_sub.woff2')], ['600 900', GF('nsr_eb_sub.woff2')]]
D['gr'] = {g: B64(f'images/rank/simple/{n:02d}.png') for g, n in zip('GFEDCBAS', range(0, 16, 2))}
# 그림이 없거나 GameTora 가 물음표 그림을 주는 스킬(본능의 가교 등)은 기본 속도 아이콘으로. 번호가 아니라 md5 로 가리므로 진짜 그림을 받으면 저절로 그것을 쓴다
QMARK = '35a1235502055c127d8d3fc1ff9f0b00'; no_icon = lambda i: not os.path.exists(icon_png(i)) or hashlib.md5(open(icon_png(i), 'rb').read()).hexdigest() == QMARK
for i, v in D['skills'].items():
    if not no_icon(v[2]): continue
    new = {1: 20011, 2: 20012}.get(v[3]) if any(a['ability_type'] in (27, 22) for d in conv[i]['details'] for a in d['abilities']) else None
    print('아이콘 바꿈' if new else '아이콘 없음(그대로 둠)', i, v[0], '등급', v[3], v[2], '→ ' + str(new) if new else '')
    if new: v[2] = new
D['icons'] = {i: B64(icon_png(i)) for i in {v[2] for v in D['skills'].values()} if os.path.exists(icon_png(i))}; need('스킬 아이콘', len(D['icons']), 113)
rawc = {int(c['card_id']): c for c in J(UD + '/character-cards.json')}
own = lambda c: [s for k in ('skills_innate', 'skills_awakening', 'skills_event') for s in (rawc[c['id']].get(k + '_ko') or rawc[c['id']].get(k) or []) if str(s) in conv and db.kr_released(s)]
D['cards'] = [[c['id'], c['n'], c['t'], ''.join(c['a']), c['u'], c['ko'], own(c)] for c in db.cards]
D['cev'] = {c['id']: v for c in db.cards if (v := [s for s in (rawc[c['id']].get('skills_event_ko') or rawc[c['id']].get('skills_event') or []) if str(s) in conv and db.kr_released(s)])}   # 그중 캐릭터 이벤트로 얻는 것 (마신표 팝업)
D['faces'] = {c['id']: B64(face_png(c['id'])) for c in db.cards if os.path.exists(face_png(c['id']))}; need('캐릭터 얼굴', len(D['faces']), 262)
PRE = HERE + '/presets/'; D['setver'] = {}; D['sets'] = []
for s in J(PRE + 'index.json')['sets']: D['sets'].append(J(PRE + s['file'])); D['setver'][s['id']] = s['version']
for p in sorted(glob.glob(PRE + 'measured/*.json')): D['sets'].append(J(p)); D['setver'][J(p)['id']] = J(p).get('version', 1)
def lim(c):   # 스킬이 요구하는 거리·각질·바닥. 조건의 모든 갈래에 들어 있을 때만 제한으로 본다
    br = [b + '&' + (d.get('precondition') or '') for d in c['details'] if d['condition'] for b in d['condition'].split('@')]
    out = []
    for k in ('distance_type', 'running_style', 'ground_type'):
        v = [set(re.findall(k + r'==(\d)', b)) for b in br]
        out.append(sorted(int(x) for x in set().union(*v)) if v and all(v) else 0)
    return out
D['lim'] = {i: l for i in conv if any(l := lim(conv[i]))}
FIX = ('distance_type', 'course_distance', 'ground_type', 'ground_condition', 'rotation', 'weather', 'season', 'track_id', 'time', 'running_style', 'motivation', 'is_basis_distance', 'corner_count', 'is_exist_skill_id', 'is_exist_chara_id', 'up_slope_random', 'up_slope_random_later_half', 'down_slope_random', 'is_dirtgrade')
def fixed(c):   # 레이스 전에 정해지는 조건만: [발동조건 묶음][사전조건, 조건][갈래][항목]
    f = lambda s: [[[FIX.index(m[1]), m[2], int(m[3])] for x in b.split('&') if (m := re.match(r'([a-z_0-9]+)(==|!=|>=|<=|>|<)(-?\d+)$', x)) and m[1] in FIX] for b in s.split('@')]
    return [[f(d.get('precondition') or ''), f(d['condition'])] for d in c['details'] if d['condition']]
# 육성 시나리오 상한: 1200 + 시나리오가 더해 주는 값(scenarios.json stats). GameTora 시나리오 페이지의 기본 상한과 같다
day = lambda v: time.strftime('%Y-%m-%d', time.localtime(v)) if v else ''
D['scn'] = [[s['id'], s.get('name_ko') or s['name_ja'], [1200 + v for v in s['stats']], s['hard_caps'][:5], day(s.get('start_ko')), day(s.get('start_ja'))] for s in sorted(J(UD + '/scenarios.json'), key=lambda s: s.get('start_ja') or 0)]
# 다른 스킬이 몇 개 발동해야 켜지는 스킬: {스킬: [종류, 개수]}. 갈래가 여럿이면 가장 쉬운 것
CK = {'start': '초반', 'middle': '중반', 'end_after': '종반', 'later_half': '후반', 'all': '', 'heal': '회복'}
def needs(c):
    o = []
    for d in c['details']:
        if d['condition']:
            for b in d['condition'].split('@'):
                m = re.search(r'activate_count_(start|middle|end_after|later_half|all|heal)(>=|>)(\d+)', b); o.append((m[1], int(m[3]) + (m[2] == '>')) if m else None)
    return None if not o or None in o else list(min(o, key=lambda x: x[1]))
D['dep'] = {i: v for i, c in conv.items() if (v := needs(c))}
# 초반(0구간)에 발동을 세는 스킬: 레이스 내내 도는 패시브와 초반 조건 스킬
D['heal'] = [int(i) for i, c in conv.items() if any(a['ability_type'] == 9 and a['float_ability_value'] > 0 and a['target_type'] == 1 for d in c['details'] for a in d['abilities'])]
# 짝지은 비교에서 빈자리를 채울 스킬: 거리가 안 맞아 절대 안 켜지고 난수 구간도 없는 일반 스킬. 스킬 수가 같아야 같은 시드의 판이 덜 흔들린다
D['nul'] = [int(i) for i, c in conv.items() if c['rarity'] == 1 and D['skills'].get(i, [0] * 5)[4] and i[0] != '9' and all('distance_type==' in d['condition'] and 'random' not in d['condition'] and '@' not in d['condition'] and d['float_ability_time'] > 0 and 'activate' not in d['condition'] for d in c['details'] if d['condition'])]
D['early'] = [int(i) for i, c in conv.items() if any(d['float_ability_time'] == -1 and d['condition'] or re.search(r'(^|[&@])(phase|phase_random|phase_firsthalf|phase_firsthalf_random|phase_laterhalf_random|phase_laterhalf|phase_firstquarter_random)==0(?!\d)', d['condition']) for d in c['details'])]
# 발동 구간을 나눌 때 보는 조건만 추린다: [조건, 앞 조건, 레이스 전에 정해지는 효과인지] (상세마다 하나)
PH = re.compile(r'^(phase|distance_rate|remain_distance|accumulatetime|is_finalcorner|is_last_straight|last_straight|is_lastspurt|lastspurt|corner|activate_count_(start|middle|end_after|later_half)|change_order_up|compete_fight_count|is_badstart)')
def cut(c): return '@'.join('&'.join(x for x in b.split('&') if PH.match(x) and not x.startswith(('corner_count', 'remain_distance_viewer'))) for b in (c or '').split('@'))
D['ph'] = {i: [[cut(d['condition']), cut(d.get('precondition')), int(d['float_ability_time'] == -1 or any(a['ability_type'] == 10 for a in d['abilities']))] for d in c['details'] if d['condition']] for i, c in conv.items() if D['skills'][i][4]}
D['fixk'] = FIX; D['fix'] = {i: v for i, c in conv.items() for v in [fixed(c)] if any(b for d in v for p in d for b in p)}
D['sample'] = J(HERE + '/sample_race.json'); D['terms'] = J(RES + '/terms_ko.json')
D['built'] = time.strftime('%Y-%m-%d')
if SHARED: D['db_ver'] = SHARED.version   # 어느 공용 버전으로 만들었는지 적어 두기만 한다 (저장된 결과의 키에는 넣지 않는다)
json.dump(D, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('코스', len(D['courses']), '엔진에 자료가 없는 코스', len(D['missing_courses']), 'skip', skip, '대회', len(D['events']), '스킬', len(D['skills']), '카드', len(D['cards']), {k: len(json.dumps(v)) // 1000 for k, v in D.items()})
