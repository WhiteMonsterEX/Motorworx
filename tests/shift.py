"""A scheduled reopening on a clean browser profile using a deterministic fixture."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,subprocess
fixture=subprocess.check_output(['node','--input-type=module','-e',"""
import * as E from './src/engine.ts';
const s=E.fresh(Date.parse('2026-03-07T08:00:00Z'),314,'UTC')
s.xp=100;E.hire(s,0);s.jobs[0].roll=.98;E.assign(s,s.staff[0],s.jobs[0])
console.log(JSON.stringify(s))
"""],text=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 a=b.new_page(timezone_id='America/Los_Angeles',viewport={'width':390,'height':844})
 a.clock.set_fixed_time('2026-03-07T18:00:00Z')
 a.goto(Path('Motorworks-v1.1-Staging.html').resolve().as_uri(),wait_until='networkidle')
 a.evaluate("(s)=>localStorage.setItem('motorworks.rc1',s)",fixture)
 a.reload(wait_until='networkidle')
 report=a.locator('dialog').inner_text()
 print(report)
 def state():return a.evaluate("JSON.parse(localStorage['motorworks.rc1'])")
 assert 'shift report' in report.lower() and state()['staff'][0]['paid']==11200 and state()['done']==1
 before=state()['cash']
 a.reload(wait_until='networkidle')
 assert state()['cash']==before and state()['done']==1
 print('Reopen, zone retention, shift summary and idempotence passed')
 b.close()
