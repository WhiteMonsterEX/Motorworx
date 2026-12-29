"""Run after npm run build. CHROME may point to an existing executable."""
import os, json, threading, pathlib, functools, http.server, re
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def handle(self):
  try:super().handle()
  except (BrokenPipeError,ConnectionResetError):pass
 def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory='dist'))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
pathlib.Path('screens').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',timezone_id='America/Chicago')
 a=ctx.new_page()
 errors=[]
 def hook(page):
  page.set_default_timeout(4500)
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
 hook(a)
 def click(label,sel='button',n=0):
  a.wait_for_timeout(155)
  el=a.locator(sel,has_text=label).nth(n)
  try:el.tap(timeout=3100);a.wait_for_timeout(155)
  except:
   print(a.locator('body').inner_text(),errors,flush=True);raise
 def adjust(n):
  a.locator('#load').evaluate("(e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))}",n)
 def oil():
  click('Drain plug');click('Ratchet');adjust(28);click('Seat plug')
  click('Filter','.pin button');click('Filter strap');click('F16')
  click('Oil cap');click('5W-30');adjust(37);click('Pour oil')
  click('Dipstick');click('Lamp');click('Inspect seals');click('Plug seal');click('Filter seal');click('Start engine')
 def repair(fault):
  name,tool,torque={3:('Coil','Grip tool',10),4:('Plug','Plug socket',22),13:('Rotor','Dial gauge',56),14:('Pads','Pad gauge',32),15:('Caliper','Grip tool',24),1:('Airbox','Lamp',6)}[fault]
  click(name,'.pin button');click(tool,'.tray button');click('Replace');adjust(torque);click('Install part');click('Check operation' if fault==1 else 'Refit & road' if fault>=13 else 'Start & retest')
 def state():return a.evaluate("JSON.parse(localStorage['motorworks.rc1'])")
 def snap(name,full=False):
  a.wait_for_timeout(155)
  a.screenshot(path='screens/'+name+'.png',full_page=full,style='output{display:none!important}'+('nav{position:static!important}header{position:static!important}' if full else ''))
 def check():
  a.evaluate('window.scrollTo(0,0)')
  assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'),a.locator('body').inner_text()[:100]
  assert a.evaluate('[...document.images].every(i=>!i.complete||i.naturalWidth>0)')
  assert a.evaluate('[...document.querySelectorAll("nav button")].every(e=>e.getBoundingClientRect().bottom<=innerHeight+1)')
  assert a.evaluate('[...document.querySelectorAll("button,select,input:not([hidden])")].every(e=>e.scrollWidth<=e.clientWidth+2)'),a.evaluate('[...document.querySelectorAll("button,select")].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.innerText)')
 def matrix(name):
  for w,h in [(320,568),(360,640),(390,844),(430,932),(390,610),(844,390),(667,375),(1366,768)]:
   a.set_viewport_size(dict(width=w,height=h))
   check()
   if (w,h)==(390,844):snap(name);snap(name+'-full',True)
   if (w,h)==(1366,768):snap(name+'-desktop')
  a.set_viewport_size(dict(width=390,height=844))
 a.goto(url,wait_until='networkidle')
 a.evaluate('navigator.serviceWorker.ready.then(r=>!!r.active)')
 print('timing',a.evaluate('({paint:performance.getEntriesByType("paint").map(e=>[e.name,e.startTime]),transfer:performance.getEntriesByType("resource").reduce((a,e)=>a+e.transferSize,0)})'))
 matrix('01-garage')
 click('Workshop','nav button');matrix('02-workshop')
 click('Forged wheels');snap('preview')
 assert not state()['cars'][0]['mods']
 click('Install ·', 'main button');click('Chassis','.pose button');a.wait_for_timeout(180)
 assert state()['cars'][0]['mods']['wheels']==0
 a.reload(wait_until='networkidle');snap('installed')
 click('Workshop','nav button');click('Forged wheels');click('Remove to')
 assert state()['stock'][0]==1
 click('Exterior');click('Lagoon blue');click('Install ·', 'main button');click('Body','.pose button');a.wait_for_timeout(155)
 a.reload(wait_until='networkidle');assert state()['cars'][0]['mods']['paint']==11
 snap('wrap')
 click('Workshop','nav button');click('Dyno');click('Run dyno');click('Rename selected')
 a.locator('#rename').fill('Baseline');click('Save name')
 click('Workshop','nav button');click('Engine','.cats button');click('Cold air intake');click('Install ·', 'main button');click('Engine','.pose button');click('Dyno');click('Run dyno')
 matrix('06-dyno');assert state()['cars'][0]['runs'][1]['name']=='Baseline'
 click('Market','nav button');matrix('04-market')
 click('Parts','.tabs button');matrix('05-parts')
 a.locator('#search').fill('tires');click('Sport tires');click('Buy for inventory')
 assert state()['stock'][7]==1
 click('Jobs','nav button');matrix('jobs')
 click('Oil & filter');click('Accept order');oil();click('Close invoice')
 assert state()['done']==1
 click('Misfire');click('Accept order');click('OBD-II')
 matrix('03-diagnostics')
 fault=state()['jobs'][0]['car']['fault']
 repair(7-fault)
 assert not state()['jobs'][0]['car']['verified']
 repair(fault);click('Close invoice')
 click('Brakes');click('Accept order');click('Wheel');click('Impact')
 repair(state()['jobs'][0]['car']['fault']);click('Close invoice')
 assert state()['done']==3
 click('End service day');click('Start day');click('Air filter');click('Accept order');repair(1);click('Close invoice')
 click('Technicians');click('Hire technician');click('Lube technician');click('Hire technician','dialog button')
 assert len(state()['staff'])==1
 matrix('08-technicians');click('Alex Morgan');snap('staff',True)
 click('Jobs','nav button');click('Shop');matrix('07-shop')
 print('matrix and playthrough passed',flush=True)
 click('Lv.','header button')
 with a.expect_download() as d:click('Export save')
 save=d.value.path()
 old=state()
 click('Reset garage');click('Erase and restart');a.wait_for_timeout(180);assert state()['done']==0
 click('Lv.','header button');a.locator('#restore').set_input_files(save);click('Restore','dialog button')
 a.wait_for_timeout(180);assert state()['done']==4
 a.evaluate("localStorage['motorworks.rc1']='damaged'");a.reload(wait_until='networkidle')
 assert state()['v']==1 and 'Recovered' in a.locator('output').inner_text()
 ctx.set_offline(True);a.reload(wait_until='networkidle');click('Market','nav button');check()
 assert a.locator('.listing img').first.evaluate('i=>i.naturalWidth>0')
 ctx.set_offline(False)
 print('offline, recovery, export & restore passed',flush=True)
 a.evaluate('localStorage.clear()');a.reload(wait_until='networkidle')
 click('Jobs','nav button');click('Oil & filter');click('Accept order');oil()
 other=ctx.new_page();hook(other);other.goto(url,wait_until='networkidle')
 other.locator('nav button',has_text='Jobs').tap();other.wait_for_timeout(250);other.locator('button',has_text='Oil & filter').tap();other.wait_for_timeout(250)
 for tab in [a,other]:tab.evaluate('''()=>{const el=document.querySelector("main .primary");setTimeout(()=>{el.click();el.click()},110)}''')
 a.wait_for_timeout(500)
 assert state()['done']==1 and state()['xp']==23
 other.close()
 a.evaluate('localStorage.clear()');a.reload(wait_until='networkidle')
 click('Market','nav button');click('View vehicle','button',2);click('Inspect ·');click('Buy vehicle');click('Confirm purchase')
 assert len(state()['cars'])==2
 click('Inspect vehicle');click('Diagnose complaint')
 case=state()['cars'][1]['fault']
 if case>=13:click('Wheel');click('Impact')
 repair(case);click('Back to garage')
 click('Inspect vehicle');click('Sell vehicle');click('Confirm sale')
 assert len(state()['cars'])==1 and len(state()['market'])==2
 print('market-to-sale via touch passed')
 a.goto(pathlib.Path('Motorworks-v1.1-Staging.html').resolve().as_uri(),wait_until='networkidle')
 click('Workshop','nav button');click('Street coilovers');click('Install ·', 'main button');click('Chassis','.pose button');a.wait_for_timeout(200)
 a.reload(wait_until='networkidle');assert state()['cars'][0]['mods']['suspension']==1
 snap('standalone')
 print('two tabs, double click and standalone passed',flush=True)
 assert not errors,errors
 b.close()
