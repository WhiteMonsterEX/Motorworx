"""Short portrait touch, incorrect oil selections, correction, scroll and save."""
import os, pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 a=b.new_page(viewport={'width':320,'height':568},has_touch=True,is_mobile=True,reduced_motion='reduce')
 errors=[]
 a.on('pageerror',lambda e:errors.append(str(e)))
 a.set_default_timeout(5000)
 a.goto(pathlib.Path('Motorworks-v1.1-Staging.html').resolve().as_uri())
 def hit(*items):
  for label in items:
   a.wait_for_timeout(175)
   assert a.evaluate('document.documentElement.scrollWidth<=innerWidth'),label
   if isinstance(label,int):
    el=a.locator('#load')
    el.scroll_into_view_if_needed()
    el.evaluate("(e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))}",label)
   else:a.get_by_role('button',name=label).first.tap()
 hit('Jobs','Oil & filter','Accept order','Drain plug','Ratchet',50,'Seat plug','Filter','Filter strap','R88','Oil cap','5W-30',37,'Pour oil','Dipstick','Lamp','Inspect seals','Plug seal','Filter seal')
 a.wait_for_timeout(300)
 assert a.locator('.leak').count()==2 and not a.get_by_role('button',name='Start engine').count()
 hit('Service seals','Drain plug',28,'Seat plug','Service seals','Filter','Filter strap','F16','Plug seal','Filter seal','Start engine')
 a.wait_for_timeout(300)
 assert a.evaluate("JSON.parse(localStorage['motorworks.rc1']).jobs[0].car.spent")==2900
 hit('Close invoice');a.wait_for_timeout(300)
 assert a.evaluate("JSON.parse(localStorage['motorworks.rc1']).done")==1
 assert not errors,errors
 print('320x568 touch · two leaks detected, start blocked, seal and filter exchanged, $29 total outlay, one invoice.')
 b.close()
