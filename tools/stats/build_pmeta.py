# เพิ่มหน้า metagame ของ Palify (pmeta.json) เข้า meta.js เป็น PAL_META.pm
# ใช้: python3 -I build_pmeta.py <pmeta.json> <meta.js>
import json, re, sys
src, mjs = sys.argv[1:3]
d = json.load(open(src, encoding='utf-8'))
num = lambda s: float(re.sub(r'[^\d.]', '', s) or 0)
board = []
for r in d['board']:
    m = re.match(r'(.+?) (\d+)g$', r[0])
    if not m: continue
    t = re.match(r'([▲▼])\s*([\d.]+)', r[2]); f = re.findall(r'(\d+)%', r[5])
    board.append({'name': m.group(1), 'games': int(m.group(2)), 'share': num(r[1]), 'd14': (float(t.group(2)) * (1 if t.group(1) == '▲' else -1)) if t else 0,
                  'wr': num(r[3]), 'len': r[4], 'first': int(f[0]) if f else None, 'second': int(f[1]) if len(f) > 1 else None})
pm = {k: d.get(k) for k in ('stamp', 'games', 'season', 'turns', 'first', 'field', 'mx', 'cards')}
pm['board'] = board
s = open(mjs, encoding='utf-8').read()
s = re.sub(r'\nwindow\.PAL_META\.pm = .*;\n', '\n', s)
if not s.endswith('\n'): s += '\n'
s += 'window.PAL_META.pm = ' + json.dumps(pm, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(mjs, 'w', encoding='utf-8').write(s)
print('pmeta board', len(board), 'mx', len(pm['mx']), 'stamp', pm['stamp'])
