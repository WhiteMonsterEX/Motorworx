import os,pathlib,subprocess
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 a=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 errors=[]
 a.on('pageerror',lambda e:errors.append(str(e)))
 a.set_default_timeout(5500)
 a.goto(pathlib.Path('Motorworks-v1.1-Staging.html').resolve().as_uri())
 fixture=subprocess.check_output(['node','--input-type=module','-e',"import * as E from './src/engine.ts';console.log(JSON.stringify(E.fresh(Date.now(),3)))"],text=True)
 a.evaluate("s=>localStorage.setItem('motorworks.rc1',s)",fixture)
 a.reload(wait_until='networkidle')
 def snap(name):
  a.wait_for_timeout(495)
  a.screenshot(path='screens/'+name+'.png',style='output{display:none!important}')
 def hit(*items):
  for n in items:
   a.wait_for_timeout(155)
   try:
    if isinstance(n,int):a.locator('#load').evaluate("(e,i)=>{e.value=i;e.dispatchEvent(new Event('input',{bubbles:true}))}",n)
    else:a.get_by_role('button',name=n).first.tap()
   except:
    a.screenshot(path='../pilot-error.png');print(n,a.locator('body').inner_text());raise
 def car():return a.evaluate("JSON.parse(localStorage['motorworks.rc1']).jobs.find(j=>j.bay>=0).car")
 hit('Jobs','Oil & filter','Accept order','Drain plug');snap('Oil-tools')
 hit('Ratchet');snap('Oil-drain')
 a.reload(wait_until='networkidle');hit('Jobs','Oil & filter','Drain plug')
 hit(28,'Seat plug','Filter','Filter strap','F16','Oil cap','5W-30',37);snap('Oil-fill')
 hit('Pour oil','Dipstick','Lamp');snap('Oil-level')
 hit('Inspect seals','Plug seal','Filter seal','Start engine','Close invoice','Misfire','Accept order','OBD-II');snap('Engine-scan')
 hit('Coil','Grip tool');snap('Engine-coil')
 a.set_viewport_size({'width':1366,'height':768});snap('Engine-desktop');a.set_viewport_size({'width':390,'height':844})
 f=car()['fault']
 if f==4:hit('Plug','Plug socket');snap('Engine-plug')
 hit('Replace',10 if f==3 else 22,'Install part','Start & retest','Close invoice','Brakes','Accept order','Wheel','Impact','Pads','Pad gauge');snap('Brakes-pads')
 hit('Rotor','Dial gauge');snap('Brakes-rotor')
 hit('Explore Lateral');a.locator('#probe').evaluate("e=>{e.value=50;e.dispatchEvent(new Event('input'))}");snap('Brakes-dial');hit('Close')
 hit('Caliper','Grip tool');snap('Brakes-slide')
 f=car()['fault']
 assert f==13
 hit('Rotor','Resurface',56);snap('Brakes-refinish')
 hit('Cut & refit','Refit & road test','Close invoice')
 a.wait_for_timeout(360)
 assert a.evaluate("JSON.parse(localStorage['motorworks.rc1']).done")==3
 hit('Settings and level')
 a.evaluate("Promise.all(document.querySelector('main').getAnimations().map(a=>a.finished))")
 hit('Mute all')
 a.wait_for_timeout(200)
 assert a.evaluate("JSON.parse(localStorage['motorworks.sound.1']).mute")
 a.locator('.mix').nth(1).evaluate("e=>{e.value=21;e.dispatchEvent(new Event('input',{bubbles:true}))}")
 a.reload(wait_until='networkidle');hit('Settings and level')
 assert a.locator('.mix').nth(1).input_value()=='21' and a.get_by_role('button',name='Unmute').count()
 assert not errors,errors
 print('Three complete orders via touch, resume after draining, runout probe, lathe, mix and mute persistence passed.')
 b.close()
