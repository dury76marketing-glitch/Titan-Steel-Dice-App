"""LEARN-04 browser acceptance. Requires source Vite and standalone production servers.
No external calls. Use CHROMIUM=/path/to/chromium, TS_SOURCE and TS_APP."""
import os
from playwright.sync_api import sync_playwright
SOURCE=os.environ.get("TS_SOURCE","http://127.0.0.1:18750")
APP=os.environ.get("TS_APP","http://127.0.0.1:18751")
def snapshot(p):
    return p.evaluate("""async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('titan-steel-dice',1);r.onsuccess=()=>ok(r.result);r.onerror=no;});const s=await new Promise((ok,no)=>{const r=db.transaction('battle').objectStore('battle').get('current');r.onsuccess=()=>ok(r.result);r.onerror=no;});db.close();return s??null;}""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,args=["--no-sandbox"])
    ctx=browser.new_context(viewport={"width":390,"height":844},locale="en")
    source=ctx.new_page();source.goto(SOURCE)
    lessons=source.evaluate("async()=> (await import('/src/game/learn04.js')).curriculumFor('en')")
    p=ctx.new_page();errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(APP)
    p.get_by_role("button",name="Game basics",exact=False).first.click()
    p.locator('[data-learn04="basics"]').wait_for()
    assert p.locator("[data-basic]").count()==10
    assert p.locator(".ts-die").count()==0
    before=snapshot(p)
    p.locator('[data-learn04="basics"]').get_by_role("button",name="Learn to play",exact=True).click()
    p.locator('[data-learn04="list"]').wait_for()
    assert p.locator('[data-learn04="list"] button:disabled').count()==11
    p.get_by_role("button",name=lessons[0]["title"],exact=True).click()
    for i,lesson in enumerate(lessons):
        read=p.locator('[data-learn04="reading"]');read.wait_for()
        assert read.locator("[data-topic]").count()==len(lesson["reading"])
        read.get_by_role("button",name="Start questions",exact=True).click()
        for j,q in enumerate(lesson["questions"]):
            view=p.locator('[data-learn04="question"]');view.wait_for()
            assert view.get_by_role("heading",name=q["prompt"],exact=True).count()==1
            assert view.locator("[data-reference]").count()==int(bool(q["visual"]))
            assert p.locator(".ts-die").count()==0
            choices=view.locator(".ts-choices button")
            if i==0 and j==0:
                choices.nth((q["correct"]+1)%len(q["options"])).click()
                assert view.get_by_role("status").count()==1
                assert view.get_by_role("button",name="Continue",exact=True).count()==0
            choices.nth(q["correct"]).click()
            assert view.get_by_role("status").count()==1
            view.get_by_role("button",name="Continue",exact=True).click()
        p.locator('[data-learn04="complete"]').wait_for()
        assert p.get_by_text(f"{i+1} of 12 completed",exact=True).count()==1
        assert snapshot(p)==before
        if i<11:p.get_by_role("button",name="Next lesson",exact=True).click()
    assert p.get_by_text("Training complete",exact=True).count()==1
    assert p.evaluate("JSON.parse(localStorage.getItem('titan-steel-learn-v2')).length")==12
    p.get_by_role("button",name="Review lessons",exact=True).click()
    assert p.locator('[data-learn04="list"] button:disabled').count()==0
    p.reload();p.locator('[data-learn04="home"]').wait_for()
    p.locator('[data-learn04="home"]').get_by_role("button",name="Learn to play",exact=True).click()
    assert p.get_by_text("12 of 12 completed",exact=True).count()==1
    p.get_by_role("button",name="Play",exact=True).click()
    p.locator(".ts-main").wait_for()
    assert snapshot(p)==before
    assert not errors,errors
    print("PASS 12 reading lessons, 36 questions, unlocks, immediate feedback, reload and battle isolation")
    ctx.close();browser.close()
