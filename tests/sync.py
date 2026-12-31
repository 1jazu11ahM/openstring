"""Two pretend devices share one pretend Supabase: progress must meet in the middle, survive offline use, and reset everywhere."""
import json
from playwright.sync_api import sync_playwright
from helpers import serve

STUB = """window.supabase = { createClient() {
  let cb; const u = { id: 'u1', email: 'test@example.com' };
  return { auth: {
      onAuthStateChange(f) { cb = f; setTimeout(() => f('INITIAL_SESSION', null)); },
      async signInWithPassword(x) { if (x.password !== 'right') return { error: { message: 'Invalid login credentials' } }; cb('SIGNED_IN', { user: u }); return {}; },
      async signOut() { cb('SIGNED_OUT', null); return {}; } },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: await (await fetch('/fakedb')).json() }) }) }),
      upsert: async row => { await fetch('/fakedb', { method: 'POST', body: JSON.stringify(row) }); return {}; } }) };
} };"""
db = {"row": None, "writes": 0}


def fake(route):
    if route.request.method == "POST":
        db["row"] = json.loads(route.request.post_data)
        db["writes"] += 1
        return route.fulfill(body="{}")
    route.fulfill(body=json.dumps(db["row"]), content_type="application/json")


def note(g, k, b, at):
    g.evaluate(f"S.items['{k}'] = {{ b: {b}, due: 0, n: 1, ok: 1, at: {at} }}; save()")


level = lambda g, k: g.evaluate(f"box('{k}')")
url = serve()
with sync_playwright() as p:
    b = p.chromium.launch()

    def device():
        c = b.new_context(viewport={"width": 390, "height": 700}, service_workers="block")
        c.route("**/fakedb", fake)
        c.route("**/cdn.jsdelivr.net/**", lambda r: r.fulfill(body=STUB, content_type="application/javascript", headers={"access-control-allow-origin": "*"}))
        g = c.new_page()
        g.on("pageerror", lambda e: errs.append(str(e)))
        g.goto(url)
        # the stub fails the library's fingerprint check, so start sync by hand
        g.evaluate(STUB + "initSync()")
        return c, g

    def sign_in(g, pw="right"):
        g.click("nav [data-v=opts]")
        g.fill("#syMail", "test@example.com")
        g.fill("#syPass", pw)
        g.click("#syForm .go")
        g.wait_for_timeout(500)

    errs = []
    c1, a = device()
    c2, z = device()
    assert a.is_visible("#homeSync")
    note(a, "0-1", 2, 100)
    note(z, "0-1", 1, 50)
    note(z, "1-3", 3, 60)
    sign_in(a, "wrong")
    assert "Invalid" in a.inner_text("#syE")
    sign_in(a)
    sign_in(z)
    a.evaluate("sync()")
    a.wait_for_timeout(400)
    for g in (a, z):
        assert (level(g, "0-1"), level(g, "1-3")) == (2, 3)
    print("ok both devices joined; newer record won")

    w = db["writes"]
    a.evaluate("sync()")
    a.wait_for_timeout(400)
    assert db["writes"] == w, "uploaded with nothing new"

    c2.set_offline(True)
    note(z, "2-2", 2, 200)
    z.wait_for_timeout(1800)
    assert "offline" in z.inner_text("#syM")
    c2.set_offline(False)
    z.wait_for_timeout(800)
    a.evaluate("sync()")
    a.wait_for_timeout(400)
    assert level(a, "2-2") == 2
    print("ok offline practice caught up")

    a.click("#wipe")
    a.click("#wipe")
    a.wait_for_timeout(2200)
    z.evaluate("sync()")
    z.wait_for_timeout(400)
    assert z.evaluate("Object.keys(S.items).length") == 0 and db["row"]["data"]["items"] == {}
    print("ok reset reached the other device")
    a.click("#syOut")
    a.wait_for_timeout(300)
    assert a.is_visible("#syForm")
    a.screenshot(path="/tmp/sync.png", full_page=True)
    assert not errs, errs
    b.close()
print("sync passed")
