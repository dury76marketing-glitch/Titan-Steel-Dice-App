"""Optional Chromium end-to-end verification. Requires Python playwright and system Chromium.
Run after npm run build, with source and built app HTTP servers:
  python -m http.server 18750 --bind 127.0.0.1  # repository root
  cd standalone && PORT=18751 node server.js
  python standalone/tests/browser_regressions.py  # from repository root
"""
from pathlib import Path
import os,json,time
from playwright.sync_api import sync_playwright

SOURCE=os.environ.get("TS_SOURCE","http://127.0.0.1:18750")
APP=os.environ.get("TS_APP","http://127.0.0.1:18751")
EVIDENCE=Path(os.environ.get("TS_SCREENSHOTS","/tmp/ts-screens"))
EVIDENCE.mkdir(parents=True,exist_ok=True)
def check(name,condition):
    assert condition,name
    print("PASS",name,flush=True)

def enter_battle(p):
    for name in ("Resume battle","Start battle"):
        b=p.get_by_role("button",name=name,exact=True)
        try:
            b.wait_for(timeout=2500);b.click();break
        except Exception: pass
    p.locator(".ts-stack:not([inert])").first.wait_for()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),args=["--no-sandbox"])
    ctx=browser.new_context()
    a=ctx.new_page(); b=ctx.new_page()
    for p in (a,b):
        p.goto(SOURCE)
        p.evaluate("""async()=>{ window.storage=await import('/src/game/storage.js');window.rules=await import('/src/game/state.js');window.reducer=(await import('/src/game/reducer.js')).reducer;window.store=await storage.createStore(); }""")
    # Two real independent IDB connections on same origin, launched concurrently via one page.
    result=a.evaluate("""async()=>{const other=await storage.createStore();const s=rules.newGame();const results=await Promise.all([store.write({...s,rev:1}),other.write({...rules.newGame({mode:'ffa'}),rev:1})]);const back=await other.load();other.close();return {results,rev:back.rev};}""")
    check("B01 atomic IndexedDB concurrent writes: one commit, one conflict",sum(x["ok"] for x in result["results"])==1 and result["rev"]==1 and any(x.get("reason")=="conflict" for x in result["results"]))
    # Persist a roll, reload through the second tab, settle, and ensure the old tab cannot overwrite.
    a.evaluate("""async()=>{const {state}=await store.load();const next=reducer(state,{type:'ROLL',die:'attack',face:2,id:'restore',now:1000});return store.write({...next,rev:state.rev+1});}""")
    result=b.evaluate("""async()=>{const {state}=await store.load();const next=reducer(state,{type:'SETTLE',rollId:'restore'});const res=await store.write({...next,rev:state.rev+1});const back=await store.load();return {res,roll:back.state.roll,face:back.state.faces.attack,rev:back.rev,same:reducer(back.state,{type:'SETTLE',rollId:'restore'})===back.state};}""")
    check("B02 pending roll survives another tab and settles exactly once",result=={"res":{"ok":True},"roll":None,"face":2,"rev":3,"same":True})
    check("B03 stale cross-tab overwrite rejected",a.evaluate("""async()=> (await store.write({...rules.newGame(),rev:3})).reason""")=="conflict")
    ctx.close()
    ctx=browser.new_context(); a=ctx.new_page(); a.goto(SOURCE)
    result=a.evaluate("""async()=>{const m=await import('/src/game/storage.js'),r=await import('/src/game/state.js');localStorage.setItem(m.KEY,JSON.stringify({...r.newGame(),battleId:'legacy'}));const s1=await m.createStore(),s2=await m.createStore();const both=await Promise.all([s1.load(),s2.load()]);s1.close();s2.close();return both.map(x=>[x.state?.battleId,x.rev,x.problem]);}""")
    check("B04 simultaneous legacy migration returns same authoritative save",result==[["legacy",1,None],["legacy",1,None]])
    ctx.close()
    ctx=browser.new_context(); a=ctx.new_page(); a.goto(SOURCE)
    result=a.evaluate("""async()=>{const m=await import('/src/game/storage.js');localStorage.setItem(m.KEY,'{bad json');const s=await m.createStore();const x=await s.load();s.close();return [x.problem,localStorage.getItem(m.KEY)];}""")
    check("B05 malformed legacy data warned, never deleted",result==["corrupt","{bad json"])
    ctx.close()
    ctx=browser.new_context(viewport={"width":390,"height":844}); a=ctx.new_page();errors=[];external=[]
    a.on("pageerror",lambda e: errors.append(str(e)))
    a.on("request",lambda r: external.append(r.url) if not r.url.startswith(APP) else None)
    a.goto(APP); a.get_by_role("button",name="Expert mode",exact=False).click(); enter_battle(a)
    a.screenshot(path=str(EVIDENCE/"390x844.png"),full_page=True)
    check("B-layout 390x844 no horizontal page overflow",a.evaluate("document.documentElement.scrollWidth <= innerWidth+1"))
    die=a.locator(".ts-die-attack")
    start=time.monotonic(); die.click(); a.locator(".ts-die-attack.is-rolling").wait_for()
    duration=a.locator(".ts-die-attack .ts-cube").evaluate("(el)=>el.getAnimations()[0]?.effect.getTiming().duration")
    check("B06 production cube uses 2000 ms animation",duration==2000)
    a.wait_for_timeout(450)
    check("B07 roll remains animated during first second",die.get_attribute("class").find("is-rolling")>=0)
    a.screenshot(path=str(EVIDENCE/"390x844-rolling.png"),full_page=True)
    a.locator(".ts-die-attack:not(.is-rolling)").wait_for(timeout=5000)
    elapsed=time.monotonic()-start
    check("B08 production roll settles near two seconds",1.85<=elapsed<=3.5)
    result=a.evaluate("""async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('titan-steel-dice',1);r.onsuccess=()=>ok(r.result);r.onerror=no;});const s=await new Promise((ok,no)=>{const r=db.transaction('battle').objectStore('battle').get('current');r.onsuccess=()=>ok(r.result);r.onerror=no;});db.close();return [s.rev,s.roll,s.faces.attack];}""")
    check("B09 production roll persisted exactly two revisions",result[0]==3 and result[1] is None)
    a.reload(); enter_battle(a)
    check("B10 reload restores resolved battle",a.locator(".ts-die-attack:not(.is-rolling)").count()==1)
    for w,h in [(360,800),(844,390),(1440,900)]:
        a.set_viewport_size({"width":w,"height":h})
        a.screenshot(path=str(EVIDENCE/f"{w}x{h}.png"),full_page=True)
        check(f"B-layout {w}x{h} no horizontal page overflow",a.evaluate("document.documentElement.scrollWidth <= innerWidth+1"))
    check("B11 no page errors or external requests",not errors and not external)
    ctx.close()
    ctx=browser.new_context(); a=ctx.new_page()
    a.add_init_script("Object.defineProperty(window,'indexedDB',{value:undefined});")
    a.goto(APP);a.get_by_role("button",name="Expert mode",exact=False).click();a.get_by_text("Play isolated in this tab",exact=True).click()
    enter_battle(a)
    a.evaluate("""()=>{const c=new BroadcastChannel('titan-steel-dice-battle');c.postMessage({rev:999});window.c=c;}""")
    a.wait_for_timeout(100)
    check("B12 isolated gameplay ignores external revision notification",a.get_by_text("Isolated play:",exact=False).count()==1)
    a.locator(".ts-die-attack").click();a.locator(".ts-die-attack.is-rolling").wait_for();a.locator(".ts-die-attack:not(.is-rolling)").wait_for(timeout=5000)
    check("B13 isolated roll finishes without shared storage",a.get_by_text("Isolated play:",exact=False).count()==1 and a.evaluate("localStorage.length")==0)
    ctx.close()
    ctx=browser.new_context(); a=ctx.new_page(); b=ctx.new_page()
    for p in (a,b):
        p.goto(APP);
        p.get_by_role("button",name="Expert mode",exact=False).click()
        enter_battle(p)
    a.locator(".ts-die-attack").click()
    b.get_by_text("Another tab changed this battle",exact=False).wait_for(timeout=5000)
    check("B14 live second tab becomes conflict/read-only",b.locator(".ts-stack[inert]").count()==2)
    b.get_by_text("Play isolated in this tab",exact=True).click()
    a.locator(".ts-die-attack:not(.is-rolling)").wait_for(timeout=5000)
    check("B15 isolated second tab survives an actual external commit",b.get_by_text("Isolated play:",exact=False).count()==1)
    ctx.close();browser.close()