"""Run alongside browser_regressions.py using the same two local servers."""
from pathlib import Path
import os,json
from playwright.sync_api import sync_playwright
SOURCE=os.environ.get("TS_SOURCE","http://127.0.0.1:18750")
APP=os.environ.get("TS_APP","http://127.0.0.1:18751")
E=Path(os.environ.get("TS_SCREENSHOTS","/tmp/ts14-screens"));E.mkdir(parents=True,exist_ok=True)
def check(name,x):
    assert x,name
    print("PASS",name,flush=True)
def confirm(page,label):
    d=page.locator("dialog[open]")
    d.wait_for()
    if d.locator("input[type=checkbox]").count():d.locator("input[type=checkbox]").check()
    d.get_by_role("button",name=label,exact=True).click()
def snapshot(p):
    return p.evaluate("""async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('titan-steel-dice',1);r.onsuccess=()=>ok(r.result);r.onerror=no;});const s=await new Promise((ok,no)=>{const r=db.transaction('battle').objectStore('battle').get('current');r.onsuccess=()=>ok(r.result);r.onerror=no;});db.close();return s??null;}""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/tmp/chromium"),args=["--no-sandbox"])
    ctx=browser.new_context(viewport={"width":390,"height":844});source=ctx.new_page();source.goto(SOURCE)
    lessons=source.evaluate("async()=>JSON.parse(JSON.stringify((await import('/src/game/learn.js')).LESSONS))")
    p=ctx.new_page();errors=[];external=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("request",lambda r:external.append(r.url) if not r.url.startswith(APP) else None)
    p.goto(APP);p.screenshot(path=str(E/"01-mode-choice.png"),full_page=True)
    p.get_by_role("button",name="Learn mode",exact=False).click()
    p.locator(".ts-coach").wait_for()
    check("L01 first visit shows modes, only level 1 unlocked",p.locator(".ts-level:disabled").count()==3)
    p.screenshot(path=str(E/"02-learn-start.png"),full_page=True)
    p.locator(".ts-coach").get_by_role("button",name=lessons[0]["steps"][0]["options"][1],exact=True).click()
    check("L02 incorrect quiz cannot advance",p.locator(".ts-coach").get_by_text("Not quite.",exact=False).count()==1 and p.get_by_role("button",name="Continue",exact=True).count()==0)
    for i,lesson in enumerate(lessons):
        for step in lesson["steps"]:
            coach=p.locator(".ts-coach")
            coach.get_by_text(step["prompt"],exact=True).wait_for(timeout=7000)
            if step["kind"]=="quiz":
                coach.get_by_role("button",name=step["options"][step["correct"]],exact=True).click()
                coach.get_by_role("button",name="Continue",exact=True).click()
                continue
            t=step["type"]
            if t=="ROLL":
                die=p.locator(".ts-die-"+step["die"])
                die.click();p.locator(".ts-die-"+step["die"]+".is-rolling").wait_for()
                duration=die.locator(".ts-cube").evaluate("(el)=>el.getAnimations()[0]?.effect.getTiming().duration")
                assert duration==2000
                p.locator(".ts-die-"+step["die"]+":not(.is-rolling)").wait_for(timeout=5000)
                if i==1:p.screenshot(path=str(E/"03-basic-attack-result.png"),full_page=True)
            elif t=="SETUP":p.get_by_role("button",name="Confirm setup",exact=True).click()
            elif t=="RESOLVED":p.get_by_role("button",name="Resolved on the board",exact=True).click()
            elif t=="COUNTER":p.get_by_role("button",name="Free counter: roll Attack / Fire",exact=True).click()
            elif t=="REPAIR":p.get_by_role("button",name="Repair 1 HP (damaged robot)",exact=True).click()
            elif t=="COLLECT":p.get_by_role("button",name="Collect power (free)",exact=True).click()
            elif t=="NEXT_TURN":
                p.get_by_role("button",name="End turn",exact=True).click();confirm(p,"End turn")
            elif t=="GROUP":
                p.locator(".ts-field select").nth(1).select_option("2:R1");p.locator(".ts-field select").nth(2).select_option("2:R1" if step.get("members") else "2:R2")
                p.locator(".ts-check input").check();p.get_by_role("button",name="Declare shared attack",exact=True).click()
            elif t=="PICK":p.get_by_role("button",name="R1 (attacked by R1, R2)",exact=True).click()
            elif t=="CHARGE":p.get_by_role("button",name="Free counter Charge at R1 (no die)",exact=True).click()
            elif t=="GROUP_CHARGE":p.get_by_role("button",name="Group Charge (no dice)",exact=True).click()
            elif t=="ACTIVATE":
                p.get_by_role("button",name="Use",exact=True).click();confirm(p,"Spend 1 token + 1 AP")
            elif t=="UPGRADE":
                p.get_by_role("button",name="Upgrade to Advanced (2 tokens + 1 AP)",exact=True).click();confirm(p,"Commit upgrade")
            elif t=="UPGRADE_FIRE":p.get_by_role("button",name="No: Captain survives, complete Advanced",exact=True).click()
            elif t=="PINS":
                p.get_by_role("button",name="Pins drain",exact=False).click();p.locator("dialog").get_by_role("button",name="EMP Blackout",exact=True).click();confirm(p,"Remove 1 token")
            elif t=="CAPTAIN_LOST":
                p.get_by_role("button",name="Captain destroyed",exact=True).nth(1).click();confirm(p,"Confirm")
            elif t=="ELIMINATE":
                p.get_by_role("button",name="Eliminated",exact=True).nth(1).click();confirm(p,"Confirm")
            else:raise Exception(t)
        p.get_by_text("Lesson complete!",exact=True).wait_for()
        check("L lesson "+lesson["title"],p.locator(".ts-lesson-list").get_by_text(str(i+1)+" of 12 completed",exact=True).count()==1)
        if i==3:
            check("L03 level 2 unlocks after level 1",p.locator(".ts-level:disabled").count()==2)
            p.screenshot(path=str(E/"04-level-two-unlocked.png"),full_page=True)
        if i==6:check("L04 level 3 unlocks after level 2",p.locator(".ts-level:disabled").count()==1)
        if i==9:check("L05 level 4 unlocks after level 3",p.locator(".ts-level:disabled").count()==0)
        p.get_by_role("button",name="Finish training" if i==len(lessons)-1 else "Next lesson",exact=True).click()
    check("L06 all levels completed and no real battle created",p.get_by_text("Training complete",exact=True).count()==1 and snapshot(p) is None)
    p.screenshot(path=str(E/"05-training-complete.png"),full_page=True)
    p.get_by_role("button",name="Play in Expert mode",exact=True).click()
    p.locator(".ts-stack:not([inert])").first.wait_for()
    p.screenshot(path=str(E/"06-expert-mobile.png"),full_page=True)
    check("L07 all three dice available visually in Expert",p.locator(".ts-die").count()==3)
    p.locator(".ts-die-attack").click();p.locator(".ts-die-attack.is-rolling").wait_for();p.locator(".ts-die-attack:not(.is-rolling)").wait_for(timeout=5000)
    live=snapshot(p);p.get_by_role("button",name="Learn",exact=True).click()
    check("L08 progress retained after switching modes",p.locator(".ts-level:disabled").count()==0)
    p.locator(".ts-level").first.click();p.get_by_role("button",name="✓ Close combat",exact=True).click()
    p.locator(".ts-die-attack").click();p.locator(".ts-die-attack.is-rolling").wait_for();p.locator(".ts-die-attack:not(.is-rolling)").wait_for(timeout=5000)
    check("L09 practice never changes saved live battle",snapshot(p)==live)
    p.get_by_role("button",name="Play",exact=True).click()
    check("L10 return to Expert preserves saved battle",snapshot(p)==live)
    p.get_by_role("button",name="Rules",exact=True).click();p.get_by_role("searchbox").fill("turbo")
    check("L11 search finds matching Special Power",p.get_by_text("Turbo Drive (p. 33)",exact=True).count()==1)
    p.screenshot(path=str(E/"07-rules-search.png"),full_page=True)
    p.reload();check("L12 mode and progress survive reload",p.get_by_role("searchbox").count()==1)
    p.get_by_role("button",name="Learn",exact=True).click()
    check("L13 all lessons unlocked after reload",p.locator(".ts-level:disabled").count()==0)
    for w,h in [(360,800),(390,844),(844,390),(1440,900)]:
        p.set_viewport_size({"width":w,"height":h})
        check(f"L-layout learn {w}x{h}",p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"))
    p.set_viewport_size({"width":1440,"height":900});p.screenshot(path=str(E/"08-learn-desktop.png"),full_page=True)
    check("L14 no external calls or errors",not errors and not external)
    ctx.close();browser.close()