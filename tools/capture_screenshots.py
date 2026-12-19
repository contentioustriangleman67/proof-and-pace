"""Capture the 5 feature screenshots at a 1440x900 viewport (2x pixel density)
and record the on-screen boxes of the elements each annotation points at."""
import sys, json, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from harness import serve, add_routes, PORT, SITE
from playwright.sync_api import sync_playwright

OUT = SITE / "screenshots"; OUT.mkdir(exist_ok=True)
URL = f"http://127.0.0.1:{PORT}/index.html"
DSF = 2   # 1440x900 viewport saved at 2x = 2880x1800 px
LAUNCH = {"executable_path": "/usr/bin/google-chrome"} if pathlib.Path("/usr/bin/google-chrome").exists() else {}
boxes = {}

def box(page, selector):
    return page.locator(selector).first.bounding_box()

def union(*bs):
    x0 = min(b["x"] for b in bs); y0 = min(b["y"] for b in bs)
    x1 = max(b["x"] + b["width"] for b in bs); y1 = max(b["y"] + b["height"] for b in bs)
    return {"x": x0, "y": y0, "width": x1 - x0, "height": y1 - y0}

def settle(page, ms=500):
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(ms)

def shoot(page, name, regions):
    settle(page)
    page.screenshot(path=str(OUT / f"{name}.png"))
    boxes[name] = regions
    print("saved", name)

def correct_answer(page):
    return page.evaluate("""() => { const p = state.current;
        if (p.aliases && p.aliases.length && typeof p.value !== 'number') return p.aliases[0];
        return String(+p.value.toFixed(4)); }""")

serve()
with sync_playwright() as pw:
    browser = pw.chromium.launch(**LAUNCH)

    def new_page(clock=False):
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=DSF)
        add_routes(ctx)
        page = ctx.new_page()
        if clock:
            page.clock.install()
        page.goto(URL); settle(page, 300)
        return page

    # 1 — Track & Honors selector + KaTeX rendering
    page = new_page()
    page.click('[data-track="precalc"]')
    page.click('[data-level="honors"]')
    page.click("#escape-note summary")
    page.mouse.move(5, 895)
    shoot(page, "01-katex-rendering", {
        "filters": union(box(page, "#track-list"), box(page, "#level-toggle")),
        "katex": box(page, "#problem-box"),
        "escape": box(page, "#escape-note"),
    })

    # 2 — Form submission & instant feedback
    page = new_page()
    page.click('[data-track="alg1"]')
    page.fill("#answer-input", "14"); page.press("#answer-input", "Enter")       # Enter key
    page.click("#next-btn")
    page.fill("#answer-input", "2"); page.press("#answer-input", "Enter")        # wrong first try
    page.fill("#answer-input", "3"); page.click("#check-btn")                    # button click
    page.click("#next-btn")
    page.fill("#answer-input", "7"); page.click("#check-btn")
    page.focus("#answer-input")
    page.mouse.move(5, 895)
    shoot(page, "02-event-feedback", {
        "form": box(page, ".answer-row"),
        "feedback": box(page, "#feedback"),
        "score": box(page, "#scoreboard"),
    })

    # 3 — Multi-Approach Strategy Coach (incircle problem, 3 methods)
    page = new_page()
    page.click('[data-track="comp"]')
    for _ in range(4):
        page.click("#next-btn")
    assert page.evaluate("state.current.id") == "c-05"
    page.fill("#answer-input", "2"); page.press("#answer-input", "Enter")
    page.click("#compare-btn")
    page.wait_for_timeout(700)
    page.evaluate("""() => { const r = document.querySelector('#approaches').getBoundingClientRect();
        window.scrollBy({top: r.bottom - window.innerHeight + 24, behavior: 'instant'}); }""")
    page.mouse.move(5, 895)
    others = page.locator(".approach:not(.is-optimal)")
    shoot(page, "03-strategy-coach", {
        "alternatives": union(*[others.nth(i).bounding_box() for i in range(others.count())]),
        "optimal": box(page, ".approach.is-optimal"),
        "why": box(page, "#why-optimal"),
    })

    # 4 — Timed Competition Mode & timeout lock (fake clock: 1-minute session)
    page = new_page(clock=True)
    page.click('[data-mode="competition"]')
    page.select_option("#duration-select", "60")
    page.click("#start-btn")
    plan = [True, True, False, True, True, False, True]
    for ok in plan:
        page.clock.run_for(5500)                       # "thinking time"
        page.fill("#answer-input", correct_answer(page) if ok else "999")
        page.press("#answer-input", "Enter")
        page.clock.run_for(1000)                       # let the 900 ms auto-advance fire
    page.clock.run_for(60_000)                         # run out the clock
    assert page.evaluate("state.sessionOver")
    page.mouse.move(5, 895)
    shoot(page, "04-timer-lock", {
        "timer": box(page, "#timer-panel"),
        "locked": box(page, "#answer-form"),
        "summary": box(page, "#summary"),
    })

    # 5 — JS Under the Hood drawer (live source of the timer guard)
    page = new_page()
    page.click('button[data-mode="competition"]')
    page.click("#start-btn")
    page.click("#hood-toggle")
    page.click('#hood-tabs [data-feature="timer"]')
    page.wait_for_timeout(400)
    page.mouse.move(5, 895)
    shoot(page, "05-under-the-hood", {
        "toggle": box(page, "#hood-toggle"),
        "tabs": box(page, "#hood-tabs"),
        "code": box(page, ".hood-code"),
    })

    browser.close()

(OUT / "annotation-boxes.json").write_text(json.dumps({"scale": DSF, "shots": boxes}, indent=2))
print("done")
