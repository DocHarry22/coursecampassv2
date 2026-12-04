from pathlib import Path
import zipfile,json
root=Path(__file__).resolve().parents[1]
source=root/'extensions/coursecompass-companion'
for browser in ['chromium','firefox']:
 dest=root/'public/companion'/('coursecompass-companion.zip' if browser=='chromium' else 'coursecompass-companion-firefox.zip')
 with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
  for p in sorted(source.iterdir()):
   if p.name=='manifest.json':
    m=json.loads(p.read_text())
    if browser=='firefox': m['background']={'scripts':['background.js']}
    else: m.pop('browser_specific_settings',None)
    z.writestr(p.name,json.dumps(m,indent=2))
   else: z.write(p,p.name)
