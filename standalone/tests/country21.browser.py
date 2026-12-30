"""Isolated browser /views country attribution + cache/security, against fresh staging-like local runtime."""
import os
from playwright.sync_api import sync_playwright,expect
ROOT=os.environ.get("TS_APP","http://127.0.0.1:18751")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or "/usr/bin/chromium",args=["--no-sandbox"])
    player=browser.new_context(extra_http_headers={"X-Real-IP":"8.8.8.8"},viewport={"width":390,"height":844})
    p=player.new_page(); p.goto(ROOT+"/")
    # Explicit synthetic event avoids interacting with browser automation exclusion.
    result=p.evaluate("""async()=>{const v=crypto.randomUUID().replaceAll('-',''),s=crypto.randomUUID().replaceAll('-','');const post=async x=>(await fetch('/api/public-routes/views',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)})).json();const t=await post({action:'token',visitor:v,session:s});return await post({action:'ingest',token:t.token,batch:{visitor:v,session:s,batch:crypto.randomUUID().replaceAll('-',''),country:'FR',events:[{id:crypto.randomUUID().replaceAll('-',''),type:'presence',at:Date.now()}]}})}""")
    assert result.get("ok"),result
    ctx=browser.new_context(viewport={"width":390,"height":844},accept_downloads=True)
    view=ctx.new_page(); errors=[];view.on("pageerror",lambda e:errors.append(str(e)))
    view.goto(ROOT+"/views");expect(view.get_by_role("heading",name="Private analytics")).to_be_visible(timeout=20000)
    view.get_by_label("Four-digit PIN").fill("1976");view.get_by_role("button",name="Open dashboard").click()
    expect(view.get_by_role("heading",name="Visitors by country")).to_be_visible(timeout=20000)
    expect(view.get_by_role("row").filter(has_text="United States (US)")).to_be_visible()
    assert view.get_by_role("row").filter(has_text="France (FR)").count()==0
    assert view.evaluate("document.documentElement.scrollWidth <= innerWidth")
    view.set_viewport_size({"width":360,"height":800});assert view.evaluate("document.documentElement.scrollWidth <= innerWidth")
    with view.expect_download() as downloaded:view.get_by_role("button",name="Export country CSV").click()
    assert downloaded.value.suggested_filename=="titan-countries.csv"
    assert not errors,errors
    print("PASS country UI, correct server-side attribution, client country ignored, 360/390px and CSV",flush=True)
    browser.close()
