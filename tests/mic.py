"""Plays computer-made guitar notes into a pretend microphone: Tuner, and one exercise with and without the clock."""
import math, os, random, struct, tempfile, wave
from playwright.sync_api import sync_playwright
from helpers import serve

SR = 48000
tmp = tempfile.mkdtemp()


def guitar(path, notes, lead, gap, amp):
    out = [random.gauss(0, 0.0003) for _ in range(int((lead + gap * len(notes) + 3) * SR))]
    for i, m in enumerate(notes):
        a, f = int((lead + i * gap) * SR), 440 * 2 ** ((m - 69) / 12)
        for j in range(int(gap * SR)):
            t = j / SR
            out[a + j] += amp * sum(
                math.exp(-t * (1 + 0.5 * k)) * math.sin(2 * math.pi * f * k * t) * (0.4 if k == 1 else 1 / k)
                for k in range(1, 6)
            )
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32000)) for v in out))


def page(p, wav):
    b = p.chromium.launch(
        args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", f"--use-file-for-fake-audio-capture={wav}"]
    )
    g = b.new_page(viewport={"width": 390, "height": 700})
    g.goto(url)
    return b, g


url = serve()
with sync_playwright() as p:
    for label, m, amp, want in (("loud A", 45, 0.25, "A string"), ("quiet low E", 40, 0.012, "low E string")):
        f = os.path.join(tmp, "t.wav")
        guitar(f, [m, m], 0, 2, amp)
        b, g = page(p, f)
        g.click("nav [data-v=tuner]")
        g.click("#tb")
        g.wait_for_timeout(2500)
        assert g.inner_text("#tm") == f"{want}: in tune", (label, g.inner_text("#tm"))
        b.close()
        print("ok tuner,", label)

    b = p.chromium.launch()
    g = b.new_page()
    g.goto(url)
    # any octave is right; a ringing note misheard an octave off must not answer again, but a new pluck must
    got = g.evaluate("""() => {
      const t = new NoteGate(), f = m => 440 * 2 ** ((m - 69) / 12), out = [];
      const play = (m, rms) => { let hit = 0; for (let i = 0; i < 10; i++) if (t.feed(rms, f(m), .002)) hit++; return hit > 0; };
      out.push(play(45, .1)); t.hold(45);
      out.push(play(57, .09), play(57, .125));
      const real = [answer, good, bad], log = [];
      answer = ok => log.push(ok); good = () => log.push(true); bad = () => log.push(false);
      R = { how: 'mic', q: { s: 1, f: 3, p: 0 } };
      for (const m of [36, 48, 60, 50]) heard({ midi: m, firm: true });
      R = null; C = { i: 0, l: 0, q: [{ s: 1, f: 3, p: 0 }] };
      for (const m of [36, 48, 60, 50]) heard({ midi: m, firm: true });
      C = null; [answer, good, bad] = real;
      return [out, log];
    }""")
    assert got == [[True, False, True], [True, True, True, False] * 2], got
    print("ok any octave")
    notes = g.evaluate("EX[5].g(1).map(x => BASE[x.s] + x.f)")  # 'One note, every string', as a first run plays it
    b.close()
    for speed, lead, gap in ((0, 1, 0.9), (3, 3.35, 0.75)):
        f = os.path.join(tmp, "e.wav")
        guitar(f, notes, lead, gap, 0.06)
        b, g = page(p, f)
        g.click("nav [data-v=course]")
        g.click('#cl [data-i="5"]')
        g.click("#exH [data-v=mic]")
        g.click(f'#exL [data-v="{speed}"]')
        g.click("#exG")
        g.wait_for_selector("#cdone:not([hidden])", timeout=60000)
        score = int(g.inner_text("#cdA").strip("%"))
        assert score >= 90, (speed, score)
        b.close()
        print("ok exercise, speed", speed, f"{score}%")
print("mic passed")
