"""Independent comparison of the offline catalog against a USDA SR Legacy zip."""
import csv
import hashlib
import io
import json
from pathlib import Path
import sys
from zipfile import ZipFile

if not __debug__:
    raise RuntimeError("Run audit with assertions enabled")
digest = hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest()
if digest != "b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0":
    raise ValueError("Archive differs from pinned SR Legacy release")
print("Verified SR Legacy SHA256", digest)
archive = ZipFile(sys.argv[1])

def read(name):
    file = next(f for f in archive.namelist() if Path(f).name == name + '.csv')
    return csv.DictReader(io.TextIOWrapper(archive.open(file), encoding='utf-8-sig'))

base = json.loads(Path('src/foods.json').read_text())
records = base['foods'] + json.loads(Path('src/catalog.json').read_text())
by_id = {str(f['id']): f for f in records}
assert len(by_id) == len(records)
fields = {str(v): k for k, v in base['keys'].items()}
expected = {i: {} for i in by_id}
for r in read('food_nutrient'):
    if r['fdc_id'] in expected and r['nutrient_id'] in fields:
        expected[r['fdc_id']][fields[r['nutrient_id']]] = float(r['amount'])
portions = {int(p['id']): p for p in read('food_portion')}
names = {f['fdc_id']: f['description'] for f in read('food')}
for i, f in by_id.items():
    assert f['description'] == names[i]
    assert f['per100'] == expected[i], f['name']
    for m in f['units']:
        if not m['pid']:
            assert (i, m['label'], m['count'], m['grams']) == ('170554','tbsp',2,28)
            continue
        src = portions[m['pid']]
        assert src['fdc_id'] == i and float(src['gram_weight']) == m['grams']
        if m['count'] != float(src['amount']):
            if m['label'] == 'tbsp':
                assert src['modifier'] == 'cup' and m['count'] == 16
            elif m['label'] == 'whole kernel':
                assert '14 halves' in src['modifier'] and m['count'] == 7
            else:
                assert str(int(m['count'])) in src['modifier']
print(len(by_id), 'foods,', sum(map(len,expected.values())), 'reported values,',
      sum(len(f['units']) for f in records), 'portions checked')
