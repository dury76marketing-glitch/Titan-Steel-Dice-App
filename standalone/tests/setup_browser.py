"""V1.9.3 end-to-end startup journey against the built shared UI.
Run standalone build, start its server, then python standalone/tests/setup_browser.py.
"""
import os
from playwright.sync_api import sync_playwright, expect
APP = os.environ.get("TS_APP","http://127.0.0.1:18771")
def check(name, condition):
    assert condition, name
    print("PASS",name,flush=True)
def expert(page):
    page.goto(APP)
    page.get_by_role("button",name="Expert mode",exact=False).click()
    expect(page.locator(".ts-start")).to_be_visible()
def digital(page, mode, factions, editions):
    page.locator(".ts-start select").nth(1).select_option(mode)
    page.get_by_role("button",name="Digital robot tracker",exact=True).click()
    expect(page.locator(".ts-faction-card")).to_have_count(len(factions)*4)
    for i, (f,e) in enumerate(zip(factions,editions)):
        seat=page.locator(".ts-player-setup").nth(i)
        seat.get_by_role("radio",name=f,exact=True).click()
        seat.get_by_role("button",name=e,exact=True).click()
    expect(page.get_by_role("button",name="Start battle",exact=True)).to_be_enabled()
    page.get_by_role("button",name="Start battle",exact=True).click()
    expect(page.locator(".ts-army")).to_be_visible()
def state(page):
    return page.evaluate("""async()=>{const r=indexedDB.open('titan-steel-dice',1);const db=await new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=no});const get=db.transaction('battle').objectStore('battle').get('current');const s=await new Promise((ok,no)=>{get.onsuccess=()=>ok(get.result);get.onerror=no});db.close();return s;}""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),args=["--no-sandbox"])
    for width,mode,factions,editions in [
        (360,"1v1",["SCORPION","INFERNUS"],["Advanced","Elite"]),
        (390,"2v2",["TITAN","COLOSSUS","SCORPION","INFERNUS"],["Standard","Advanced","Elite","Standard"]),
        (1440,"ffa",["INFERNUS","SCORPION","COLOSSUS","TITAN"],["Elite","Advanced","Standard","Standard"])]:
        ctx=browser.new_context(viewport={"width":width,"height":900},locale="en-US")
        p=ctx.new_page();errors=[];p.on("pageerror",lambda e: errors.append(str(e)))
        expert(p)
        check(f"{width} fresh shows setup, not dice",p.locator(".ts-die-attack").count()==0)
        p.get_by_role("button",name="Digital robot tracker",exact=True).click()
        check(f"{width} missing factions block start",p.get_by_role("button",name="Start battle",exact=True).is_disabled())
        check(f"{width} setup no horizontal page overflow",p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"))
        digital(p,mode,factions,editions)
        s=state(p)
        check(f"{width} all factions and editions persisted",[x["army"]["factionId"] for x in s["players"]]==[x.lower() for x in factions] and [x["edition"] for x in s["players"]]==[x.lower() for x in editions])
        expect(p.locator(".ts-unit")).to_have_count(5)
        check(f"{width} all five card images loaded",p.locator(".ts-unit img").evaluate_all("(imgs)=>imgs.every(i=>i.complete&&i.naturalWidth>0)"))
        check(f"{width} battle no horizontal overflow",p.evaluate("document.documentElement.scrollWidth <= innerWidth+1"))
        p.locator(".ts-army-player-switch button").nth(1).click()
        expect(p.locator(".ts-army-name")).to_have_text(factions[1],ignore_case=True)
        p.locator(".ts-unit").first.click()
        p.get_by_role("button",name="Damage 1",exact=True).click()
        p.wait_for_function("document.querySelector('.ts-unit .ts-unit-hp').textContent.startsWith('"+str((6 if editions[1]=="Elite" else 5 if editions[1]=="Advanced" else 4)-1)+"/')")
        s=state(p)
        check(f"{width} opponent damage recorded on correct team",s["players"][1]["army"]["units"][0]["hp"]<s["players"][1]["army"]["units"][0]["maxHP"] and s["players"][0]["army"]["units"][0]["hp"]==s["players"][0]["army"]["units"][0]["maxHP"])
        p.reload(); expect(p.get_by_role("button",name="Resume battle",exact=True)).to_be_visible()
        p.get_by_role("button",name="Resume battle",exact=True).click()
        expect(p.locator(".ts-army")).to_be_visible()
        check(f"{width} resume preserves prior battle",state(p)==s)
        check(f"{width} no page errors",not errors)
        ctx.close()
    ctx=browser.new_context(viewport={"width":390,"height":844},locale="en-US")
    p=ctx.new_page();expert(p)
    p.get_by_role("button",name="Start battle",exact=True).click()
    expect(p.locator(".ts-die-attack")).to_be_visible()
    check("Physical mode still has no army cards",p.locator(".ts-army").count()==0)
    old=state(p)
    p.reload();expect(p.get_by_role("button",name="Resume battle",exact=True)).to_be_visible()
    p.get_by_role("button",name="New Game",exact=True).click()
    expect(p.locator(".ts-start")).to_be_visible()
    p.get_by_role("button",name="Digital robot tracker",exact=True).click()
    p.get_by_role("button",name="Cancel",exact=True).click()
    expect(p.get_by_role("button",name="Resume battle",exact=True)).to_be_visible()
    check("Cancel replacement retains old battle",state(p)==old)
    p.get_by_role("button",name="New Game",exact=True).click()
    digital(p,"1v1",["COLOSSUS","TITAN"],["Elite","Standard"])
    check("Existing physical save can start a digital battle",state(p)["tracker"]=="digital")
    ctx.close();browser.close()
