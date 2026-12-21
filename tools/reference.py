"""Rebuild reviewed-layout DRI extracts from saved Health Canada tables.
Requires beautifulsoup4. Inspect changes in headings, units and footnotes before publishing.
Usage: python tools/reference.py /path/to/snapshots
Save the three HTML pages under the names vitamins, elements and macronutrients.
"""
from pathlib import Path
import hashlib, json, sys, re
from bs4 import BeautifulSoup
# One-based columns, counting the nutrient values only. Asterisk means AI.
layout = {
 'vitamins': [
 'a:2:µg_RAE d:8:µg e:14:mg k:16:µg*',
 'vitc:2:mg b1:5:mg b2:8:mg b3:11:mg_NE b6:14:mg',
 'b9:2:µg_DFE b12:5:µg b5:7:mg* b7:9:µg* choline:11:mg*'],
 'elements': [
 'calcium:6:mg chromium:8:µg* copper:11:µg fluoride:13:mg* iodine:16:µg',
 'iron:2:mg magnesium:5:mg manganese:7:mg* molybdenum:10:µg phosphorus:15:mg',
 'selenium:2:µg zinc:9:mg potassium:11:mg* sodium:14:mg* chloride:17:mg*'],
 'macronutrients':['protein:5:g/kg carbs:2:g omega6:10:g* omega3:12:g* fiber:14:g* water:16:L*']
}
out={}
for source,items in layout.items():
 raw=(Path(sys.argv[1])/source).read_bytes()
 page=BeautifulSoup(raw,'html.parser')
 for n,fields in enumerate(items):
  table=page.select('table')[n+int(source=='macronutrients')]
  for x in table.select('sup'): x.decompose()
  group=''
  rows=[]
  for tr in table.select('tbody tr'):
   cells=[x.get_text(strip=True).replace(',','') for x in tr.select('th,td')]
   if len(cells)==1: group=cells[0]
   elif group in ('Males','Females') and re.match('19|31|51|>70',cells[0]):
    rows.append(cells)
  assert len(rows)==8,(source,group,len(rows))
  for spec in fields.split():
   key,col,unit=spec.split(':')
   out[key]=dict(source=source,table=n+1,column=int(col),sha256=hashlib.sha256(raw).hexdigest(),
    type='AI' if '*' in unit else 'RDA',unit=unit.rstrip('*').replace('_',' '),
    daily=[float(r[int(col)]) for r in rows])
Path('src/reference.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
