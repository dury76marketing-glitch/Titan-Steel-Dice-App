"""Optional actual-browser gate. Requires Playwright/Chromium and a locally served standalone build.
Run CHROMIUM=/path/to/chromium TS_APP=http://127.0.0.1:18751 python standalone/tests/learn_visual_browser.py
No external endpoints, deployment, or Base44 credits.
"""
import os
from playwright.sync_api import sync_playwright

APP = os.environ.get("TS_APP", "http://127.0.0.1:18751")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--no-sandbox"])
    for width in (360, 390):
        for lang in ("en", "ar"):
            ctx = browser.new_context(viewport={"width": width, "height": 844}, locale=lang)
            ctx.add_init_script(f"""localStorage.setItem('titan-steel-lang','{lang}');
            sessionStorage.setItem('titan-steel-view','learn');""")
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(APP)
            refs = page.locator(".ts-learn-references")
            refs.wait_for()
            page.wait_for_function(f"document.documentElement.lang === '{lang}'")
            if lang == "ar":
                assert page.locator("html").get_attribute("dir") == "rtl"
            first = refs.locator(".ts-learn-image-button").first
            first.scroll_into_view_if_needed()
            first.locator("img").evaluate("(im) => im.decode()")
            before = page.evaluate("localStorage.getItem('titan-steel-learn-v1')")
            first.click()
            modal = page.locator("dialog[open]")
            modal.wait_for()
            modal.locator("img").evaluate("(im) => im.decode()")
            toggle = modal.locator("button[aria-pressed]")
            toggle.click()
            assert toggle.get_attribute("aria-pressed") == "true"
            assert modal.locator(".ts-learn-dialog-scroll").evaluate("(e)=>e.scrollWidth>e.clientWidth")
            toggle.click()
            assert toggle.get_attribute("aria-pressed") == "false"
            page.keyboard.press("Escape")
            modal.wait_for(state="hidden")
            assert first.evaluate("(e)=>document.activeElement===e")
            assert page.evaluate("localStorage.getItem('titan-steel-learn-v1')") == before
            refs.locator("summary").click()
            refs.locator("[data-reference=learn03_arena] button").click()
            modal.wait_for()
            modal.locator(".ts-learn-dialog-tools .is-primary").click()
            modal.wait_for(state="hidden")
            # Quiz and progression still operate exactly as before.
            page.locator(".ts-choices button").first.click()
            page.locator(".ts-coach > .ts-btn.is-primary").click()
            refs.locator("[data-rulebook-page='5']").wait_for()
            refs.locator("summary").click()
            refs.locator("[data-rulebook-page='6'] button").click()
            modal.wait_for()
            modal.locator("img").evaluate("(im)=>im.decode()")
            modal.locator(".ts-learn-dialog-tools .is-primary").click()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            assert not errors, errors
            print(f"PASS {lang} {width}px: reference, zoom, focus, Escape, setup images, no horizontal overflow")
            ctx.close()
    browser.close()
