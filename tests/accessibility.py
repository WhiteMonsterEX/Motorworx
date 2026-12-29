"""Set AXE_JS to the path of axe-core's axe.min.js file."""
import os,pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 a=b.new_page(viewport={'width':390,'height':844},has_touch=True)
 a.goto(pathlib.Path('Motorworks-v1.1-Staging.html').resolve().as_uri(),wait_until='networkidle')
 a.add_script_tag(path=os.environ['AXE_JS'])
 critical=0
 for dest in ['','Repair orders','Technicians','Shop management','Market','Parts','Workshop','Dyno','Jobs','Misfire','Accept order']:
  if dest:
   a.wait_for_timeout(220)
   a.locator('nav button' if dest in ['Market','Workshop','Jobs'] else 'main button',has_text=dest).first.tap(timeout=3000)
  a.wait_for_timeout(100)
  violations=a.evaluate('''async()=> (await axe.run(document)).violations.map(v=>[v.impact,v.id,v.nodes.length,v.nodes[0].target[0]])''')
  print(dest or 'Garage',violations,flush=True)
  critical+=sum(1 for v in violations if v[0]=='critical')
 assert critical==0
 b.close()
