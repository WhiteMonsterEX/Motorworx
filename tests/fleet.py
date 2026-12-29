"""Check the six independent body and hub mappings using disposable saves."""
import json,os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
fixture=subprocess.check_output(['node','--input-type=module','-e',"""
import * as E from './src/engine.ts'
import {parts,models} from './src/data.ts'
const list=models.map((m,i)=>{
 let s=E.fresh(Date.now(),340+i,'UTC'),c=E.current(s)
 c.m=i
 s.cash=500000
 for(const slot of ['wheels','suspension','paint']){
  let k=parts.findIndex((p,j)=>p.slot===slot&&!E.fit(c,j));E.install(s,k)
 }
 return s
})
console.log(JSON.stringify(list))
"""],text=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 a=b.new_page(viewport={'width':390,'height':844})
 a.goto(Path('Motorworks-v1.1-Staging.html').resolve().as_uri(),wait_until='networkidle')
 for m,s in enumerate(json.loads(fixture)):
  a.evaluate("(s)=>localStorage.setItem('motorworks.rc1',JSON.stringify(s))",s)
  a.reload(wait_until='domcontentloaded')
  a.locator('.car').wait_for(timeout=3000)
  a.wait_for_timeout(200)
  assert a.locator('.car image[clip-path]').count()==2 and a.locator('.car path').count()==2
  a.locator('.hero').screenshot(path=f'screens/fleet-{m}.png')
 print('All six models rendered with persisted wrap, suspension and wheel layers.')
 b.close()
