"""진화 스킬의 원본과 조건을 evo_rules.json 으로 정리한다. 자료: GameTora evolutions / static/evo_strings (사실 정보만 사용)
쓰는 법: python make_evo_rules.py <evolutions.json> <evo_strings.json> <화면 문구가 든 js>"""
import json, re, sys
evo, txt = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:3]); js = open(sys.argv[3], encoding='utf-8').read()
ko = {int(k): v['ko'] for c in txt for k, v in c['skills'].items() if v.get('ko')}
scen = {k: v for k, v in re.findall(r'(scen_\w+):"([^"]*[가-힣][^"]*)"', js)}
SN = ['', '스피드', '스태미나', '파워', '근성', '지능']; AP = {'dist': ['단거리', '마일', '중거리', '장거리'], 'strat': ['', '도주', '선행', '선입', '추입'], 'trn': ['', '잔디', '더트']}
EF = {'speed': '속도가 상승하는 스킬', 'accel': '가속력이 상승하는 스킬', 'reco': '지구력을 회복하는 스킬', 'green': '능력을 끌어내는 스킬', 'lane': '코스를 능숙하게 잡는 스킬'}


def text(c):
    if c[0] == 'stat': return f'{SN[c[1]]} {c[2]} 이상'
    if c[0] == 'a_skill': return f'{AP[c[1]][c[2]]} 스킬 {c[3]}개 이상'
    if c[0] == 'e_skill': return f'{EF[c[1]]} {c[2]}개 이상'
    if c[0] == 'fan': return f'팬 {c[1] // 10000}만 명 이상'
    if c[0] in scen: return scen[c[0]].replace('{{count}}', str(c[1]) if len(c) > 1 else '')


out, miss = {}, []
for x in evo:
    for e in x['evolutions']:
        g = []
        for i, grp in enumerate(e['conditions']):
            t = ko.get(e['new']); t = t[i] if t and i < len(t) else [None] * len(grp)
            if len(t) != len(grp): grp, t = [[0]], [' / '.join(t)]
            g.append([[c if c[0] in ('stat', 'a_skill', 'e_skill', 'skill') or c == ['cond_e', 7] else 0, text(c) or k or ''] for c, k in zip(grp, t)])
            if 'ko' in e['servers'] and any(not a[1] for a in g[-1]): miss.append(e['new'])
        out[e['new']] = dict(old=e['old'], scn=x.get('scenario_id', 0), cond=g)
json.dump(out, open('evo_rules.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
print(len(out), '한국어 문구 없음', miss, scen)
