"""Exercise a native slider with a Chromium touch sequence on a disposable fresh save."""
import os,pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 a=b.new_page(viewport={'width':360,'height':640},has_touch=True,is_mobile=True)
 a.set_default_timeout(5000)
 a.goto(pathlib.Path('Motorworks-v1.1-Staging.html').resolve().as_uri())
 for n in ['Jobs','Oil & filter','Accept order','Drain plug','Ratchet']:
  a.wait_for_timeout(330)
  a.get_by_role('button',name=n).first.tap()
 a.wait_for_timeout(430)
 el=a.locator('#load')
 el.scroll_into_view_if_needed()
 rect=el.bounding_box()
 cdp=a.context.new_cdp_session(a)
 def touch(kind,x):
  pt={'x':rect['x']+x,'y':rect['y']+rect['height']/2}
  cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if kind=='touchEnd' else [pt]})
 touch('touchStart',9)
 for k in range(1,11):
  touch('touchMove',9+(rect['width']/2-9)*k/10);a.wait_for_timeout(25)
 touch('touchEnd',0)
 a.wait_for_timeout(150)
 val=int(el.input_value())
 assert 26<=val<=34,val
 while int(el.input_value())!=28:
  a.get_by_role('button',name='Decrease' if int(el.input_value())>28 else 'Increase').tap()
  a.wait_for_timeout(240)
 a.get_by_role('button',name='Seat plug').tap()
 a.wait_for_timeout(360)
 assert a.evaluate("JSON.parse(localStorage['motorworks.rc1']).jobs[0].car.bench.plug")==28
 print(f'360x640 portrait · native touch drag to {val} Nm, fine adjustment and persisted 28 Nm passed.')
 b.close()
