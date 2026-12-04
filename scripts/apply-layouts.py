# Writes left-to-right opening orders (JSON {id: {layout, certainty}}) into data/measurements.
import glob, json, sys

layouts = json.load(sys.stdin)
for path in glob.glob('data/measurements/part-*.json'):
    data = json.load(open(path))
    changed = False
    for m in data:
        entry = layouts.get(m['id'])
        if not entry or m.get('layout'):
            continue
        m['layout'] = entry['layout']
        changed = True
    if changed:
        json.dump(data, open(path, 'w'), indent=2, ensure_ascii=False)
        open(path, 'a').write('\n')
print('toegepast:', len(layouts))
