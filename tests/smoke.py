"""Opens every page, plays Practice and all 13 exercises by tapping. Fails on any JS error."""
import json, os, re
from playwright.sync_api import sync_playwright
from helpers import ROOT, serve

sw = open(os.path.join(ROOT, "sw.js")).read()
for d in ("css", "js", "fonts", "icons"):
    for f in os.listdir(os.path.join(ROOT, d)):
        if not f.endswith((".svg", ".txt")):
            assert f"'{d}/{f}'" in sw, f"sw.js SHELL is missing {d}/{f}"

url = serve()
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h in (("phone", 390, 700), ("small phone", 360, 640), ("iPad", 1180, 820)):
        g = b.new_page(viewport={"width": w, "height": h})
        errs = []
        g.on("pageerror", lambda e: errs.append(str(e)))
        g.route("**/cdn.jsdelivr.net/**", lambda r: r.abort())
        g.on("response", lambda r: errs.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        g.goto(url)
        for v in ("home", "course", "map", "tuner", "opts"):
            g.evaluate(f"show('{v}')")
            assert g.is_visible(f"#{v}"), v
            assert g.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{v} is too wide on {name}"
        g.click("nav [data-v=map]")
        g.click("#mapM [data-v=prog]")

        # Practice: one full round with one mistake
        g.click("nav [data-v=home]")
        g.click("#start")
        for i in range(20):
            q = g.evaluate("[R.q.s, R.q.f]")
            if i == 9:
                g.click(f'#neckR [data-s="{q[0]}"][data-f="{(q[1] + 1) % 12}"]')
            g.click(f'#neckR [data-s="{q[0]}"][data-f="{q[1]}"]')
            g.wait_for_function(f"!R || R.i > {i} && !R.q.lock")
        assert g.is_visible("#done")

        # Course: play every exercise without the clock
        n = g.evaluate("EX.length")
        assert n == 13
        for i in range(n if name == "phone" else 1):
            g.click("nav [data-v=course]")
            g.click(f'#cl [data-i="{i}"]')
            g.click("#exG")
            while g.evaluate("!!C"):
                g.evaluate("""() => { if (C && !C.done) { const x = C.q[C.i];
                  document.querySelector(`#neckR [data-s="${x.s}"][data-f="${x.f}"]`).click(); } }""")
                g.wait_for_timeout(40)
            assert g.inner_text("#cdA") == "100%", g.evaluate(f"EX[{i}].t")

        # a wrong note in Course comes back in Practice, but its colour doesn't change
        g.evaluate("EX[0].g(0).forEach(x => (S.items[key(x.s, x.f % 12)] = { b: 3, due: Date.now() + 9e8, n: 1, ok: 1, at: 1 }))")
        g.evaluate("run(EX[0], 0)")
        g.wait_for_function("!!C && C.i === 0")
        g.click('#neckR [data-s="1"][data-f="4"]')
        assert g.evaluate("(({ b, m, due }) => b === 3 && m === 1 && due <= Date.now())(S.items['0-0'])")
        assert g.evaluate("S.items['0-1'].due > Date.now()")
        g.click("#quit")
        g.evaluate("start(['0-0'])")
        g.wait_for_function("!!R && !!R.q")
        g.click('#neckR [data-s="0"][data-f="0"]')
        assert g.evaluate("(({ b, m, due }) => b === 3 && !m && due > Date.now())(S.items['0-0'])")
        g.click("#quit")

        # progress survives a reload, and moves to another copy
        before = g.evaluate("JSON.stringify([S.items, S.course])")
        g.reload()
        assert g.evaluate("JSON.stringify([S.items, S.course])") == before
        g.evaluate("show('opts')")
        g.click("#moveOut")
        code = g.input_value("#moveT")
        other = b.new_context().new_page()
        other.goto(url)
        other.evaluate("show('opts')")
        other.fill("#moveT", "nonsense")
        other.click("#moveIn")
        assert "doesn't look like" in other.inner_text("#moveM")
        other.fill("#moveT", code)
        other.click("#moveIn")
        assert json.loads(other.evaluate("JSON.stringify([S.items, S.course])")) == json.loads(before)
        assert not errs, errs
        print("ok", name)

    # works with no network after the first visit
    c = b.new_context()
    g = c.new_page()
    g.goto(url)
    g.evaluate("navigator.serviceWorker.ready.then(() => 1)")
    g.wait_for_timeout(800)
    c.set_offline(True)
    g.reload()
    assert g.is_visible("#start")
    print("ok offline")
    b.close()
print("smoke passed")
