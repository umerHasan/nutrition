"""Regenerate the offline catalog with Python 3 and the pinned USDA CSV zip."""
import csv, hashlib, io, json, sys, zipfile
from pathlib import Path
from urllib.request import urlretrieve

url = 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip'
file = Path(sys.argv[1] if len(sys.argv)>1 else urlretrieve(url)[0])
assert hashlib.sha256(file.read_bytes()).hexdigest() == 'b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0'
archive = zipfile.ZipFile(file)

def rows(name):
    path = next(p for p in archive.namelist() if Path(p).name == name+'.csv')
    return csv.DictReader(io.TextIOWrapper(archive.open(path), encoding='utf-8-sig'))

# Portion ID order defines the default. Preserve the original portion denominator.
spec = {
171688: ('Apple','seb سیب', {89193:'medium apple',89194:'small apple',89192:'large apple'}),
170187: ('Walnut','akhrot اخروٹ',{86206:'walnut half'}),
171320: ('Ground cinnamon','dalchini دار چینی',{88429:'tsp',88430:'tbsp'}),
169097: ('Orange','malta مالٹا',{84230:'orange',84229:'small orange',84228:'large orange'}),
173944: ('Banana','kela کیلا',{93515:'medium banana',93514:'small banana',93516:'large banana'}),
173424: ('Hard-boiled egg','anda انڈا',{92500:'large egg'}),
172421: ('Boiled lentils','dal daal دال',{90596:'cup',90597:'tbsp'}),
168878: ('Cooked white rice','chawal چاول enriched',{83928:'cup'}),
171265: ('Whole milk','doodh دودھ',{88314:'cup',88316:'tbsp'}),
171284: ('Plain whole yogurt','dahi دہی',{88365:'cup',88362:'6 oz container'}),
168462: ('Raw spinach','palak پالک',{83132:'cup',83134:'leaf'}),
168463: ('Boiled spinach','palak cooked پالک',{83136:'cup'})}
foods = {int(r['fdc_id']):r['description'] for r in rows('food')}
portions = {int(r['id']):r for r in rows('food_portion')}
keys = dict(zip(['protein','carbs','fat','vitc','iron','magnesium'],[1003,1005,1004,1162,1089,1090]))
keys.update(energy=1008,water=1051,fiber=1079,sugar=2000,saturated=1258,mono=1292,poly=1293,
            epa=1278,dha=1272,a=1106,d=1114,e=1109,k=1185,b1=1165,b2=1166,b3=1167,b5=1170,
            b6=1175,b9=1190,b12=1178,choline=1180,calcium=1087,phosphorus=1091,potassium=1092,
            sodium=1093,zinc=1095,copper=1098,selenium=1103,manganese=1101,cholesterol=1253,
            carotene=1107,caffeine=1057,alcohol=1018)
nutrient_units = {int(r['id']):r['unit_name'].lower().replace('ug','µg') for r in rows('nutrient')}
extra = {}
for line in Path('tools/catalog.txt').read_text().splitlines():
    raw,group,name,aliases,measures=line.split('|')
    fid=int(raw)
    assert fid not in spec and fid not in extra
    units=[]
    for measure in measures.split():
        pid,label,*derived=measure.split(':')
        row=portions[int(pid)]
        assert int(row['fdc_id'])==fid
        if derived:
            assert derived[0] in row['modifier'] and row['amount']=='1'
        count=float(derived[0] if derived else row['amount'])
        grams=float(row['gram_weight'])
        assert count>0 and grams>0
        units.append(dict(pid=int(pid),label=label.replace('_',' '),grams=grams,count=count))
    # Non-USDA household conversions retain a link to the original record.
    if fid==170554:
        units.insert(0,dict(pid=0,label='tbsp',grams=28,count=2))
    if fid in (170556,170562):
        cup=units[0]
        assert cup['label']=='cup' and cup['count']==1
        units.insert(0,dict(pid=cup['pid'],label='tbsp',grams=cup['grams'],count=16))
    extra[fid]=dict(id=fid,group=group,name=name,aliases=aliases,description=foods[fid],units=units)
included=set(extra)|set(spec)
values = {(int(r['fdc_id']),int(r['nutrient_id'])):float(r['amount']) for r in rows('food_nutrient') if int(r['fdc_id']) in included}
data = []
for food,(name,aliases,units) in spec.items():
    measures=[]
    for pid,label in units.items():
        row=portions[pid]
        assert int(row['fdc_id'])==food and float(row['amount'])==1
        measures.append(dict(pid=pid,label=label,grams=float(row['gram_weight']),count=14 if pid==86206 else 1))
        if pid==86206:
            assert '14 halves' in row['modifier']
            measures.append(dict(pid=pid,label='whole kernel',grams=28.35,count=7))
    data.append(dict(id=food,name=name,aliases=aliases,description=foods[food],units=measures,
                     per100={key:values[food,n] for key,n in keys.items()}))
Path('src/foods.json').write_text(json.dumps(dict(keys=keys,units={k:nutrient_units[v] for k,v in keys.items()},foods=data),ensure_ascii=False,indent=2)+'\n')

for fid,record in extra.items():
    record['per100']={k:values[fid,n] for k,n in keys.items() if (fid,n) in values}
    assert all(k in record['per100'] for k in ('energy','protein','fat','carbs'))
    assert len({m['label'] for m in record['units']})==len(record['units'])
# Compact JSON, one food per line. Omission denotes unknown, never zero.
Path('src/catalog.json').write_text('[\n'+',\n'.join(json.dumps(f,ensure_ascii=False,separators=(',',':')) for f in extra.values())+'\n]\n')
