# Update codes.json from the binder's card list (data/cards.js) so new sets (e.g. TD03/TD04) count in STATS.
# Keeps every code already in codes.json. Run from tools/stats.
import json, re
old = json.load(open('codes.json'))
src = open('../../data/cards.js', encoding='utf-8').read()
new = set(re.findall(r"^\s*\['([A-Z]+[0-9]*-[0-9A-Z-]+)'", src, re.M))
allc = sorted(set(old) | new)
if allc != sorted(old):
    json.dump(allc, open('codes.json', 'w'))
print('codes', len(old), '->', len(allc))
