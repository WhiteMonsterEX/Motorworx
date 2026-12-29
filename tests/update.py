"""Check update lifecycle against a disposable copy of the PWA."""
import functools, http.server, os, shutil, threading, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
 def end_headers(self):
  self.send_header('Cache-Control','no-cache')
  super().end_headers()
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as p:
 root=Path(tmp)/'dist'
 shutil.copytree('dist',root)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%s/'%server.server_port
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 ctx=b.new_context()
 a=ctx.new_page()
 a.set_default_timeout(9000)
 a.goto(url,wait_until='networkidle')
 a.evaluate('navigator.serviceWorker.ready.then(r=>!!r.active)')
 cdp=ctx.new_cdp_session(a)
 cdp.send('Page.enable')
 app=cdp.send('Page.getAppManifest')
 assert not app['errors'],app['errors']
 print('manifest parsed, installability',cdp.send('Page.getInstallabilityErrors'),flush=True)
 original=a.evaluate("JSON.parse(localStorage['motorworks.rc1']).seed")
 worker=root/'sw.js'
 worker.write_text(worker.read_text().replace("key='mw-","key='mw-next-"))
 a.evaluate('navigator.serviceWorker.ready.then(r=>r.update()).then(()=>true)')
 a.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.waiting)')
 a.close()
 a=ctx.new_page()
 a.goto(url,wait_until='networkidle')
 a.wait_for_function("caches.keys().then(keys=>keys.length===1&&keys[0].startsWith('mw-next-'))")
 ctx.set_offline(True)
 a.reload(wait_until='networkidle')
 assert a.evaluate("JSON.parse(localStorage['motorworks.rc1']).seed")==original
 assert a.locator('.identity').is_visible()
 print('New cache activated, old cache removed, local save preserved offline')
 b.close()
