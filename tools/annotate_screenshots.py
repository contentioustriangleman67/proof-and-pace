"""Draw numbered callouts, arrows and captions onto the 5 raw screenshots.

Reads  screenshots/annotation-boxes.json   (written by capture_screenshots.py)
Writes screenshots/0X-...-annotated.png    (same size as the raw shots)

Coordinates in CALLOUTS are CSS pixels of the 1440x900 viewport; they are
multiplied by the screenshot's pixel density, so the same config works at 1x or 2x.
Requires: pip install cairocffi
"""
import json, math, pathlib
import cairocffi as cairo

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / "screenshots"

YELLOW = (1.0, 0.808, 0.227)
INK = (0.082, 0.078, 0.059)
PAPER = (0.93, 0.91, 0.86)
SANS = "DM Sans"

# name -> (annotated filename, title, [callouts])
# callout: box key, title, text, caption x/y/width (CSS px), optional arrow "to" point,
# optional "rect" (x, y, w, h) to highlight only part of a measured element
CALLOUTS = {
    "01-katex-rendering": ("01-katex-annotated.png", "01 · Track & Honors selector + KaTeX rendering", [
        dict(box="filters", title="Course & Honors filter bar",
             text="Click listeners on each chip read data-track / data-level and rebuild the problem pool.",
             x=22, y=612, w=268),
        dict(box="katex", title="KaTeX math container",
             text="katex.render(latex, problemBox, { displayMode: true }) draws one multi-line aligned system.",
             x=1094, y=120, w=322),
        dict(box="escape", title="JS escaping note",
             text="Source string \"\\\\cos t\" vs. what KaTeX receives: \\cos t. One backslash would turn \\t into a tab.",
             x=1094, y=650, w=322),
    ]),
    "02-event-feedback": ("02-event-feedback-annotated.png", "02 · Form submission & instant feedback", [
        dict(box="form", title="<form> submit handler",
             text="addEventListener(\"submit\", handleSubmit) catches the Enter key AND the Check Answer click.",
             x=22, y=596, w=270),
        dict(box="feedback", title="Instant feedback state",
             text="Green Correct! / red Try again banner plus the input border change on every submit.",
             x=430, y=772, w=400),
        dict(box="score", title="Real-time score & streak",
             text="Score, streak, accuracy and solved count update (with a bump animation) after each answer.",
             x=1094, y=652, w=322),
    ]),
    "03-strategy-coach": ("03-strategy-coach-annotated.png", "03 · Multi-Approach Strategy Coach", [
        dict(box="alternatives", title="Alternative approaches",
             text="Area = r·s and a coordinate bash: both valid, with time bars showing the cost of each.",
             x=1094, y=640, w=322),
        dict(box="optimal", title="Most Optimal Strategy",
             text="Flagged with isOptimal: r = (a + b - c) / 2 solves it in about 10 seconds.",
             x=20, y=440, w=280),
        dict(box="why", title="Why it wins",
             text="Reasoning from whyOptimal plus metrics: time saved vs. the slowest method and step count.",
             x=20, y=718, w=280),
    ]),
    "04-timer-lock": ("04-timer-lock-annotated.png", "04 · Timed Competition Mode & timeout lock", [
        dict(box="timer", title="setInterval countdown",
             text="Timer.start() calls clearInterval(intervalId) before every setInterval, so timers never stack.",
             x=1094, y=364, w=322),
        dict(box="locked", title="Input locked at 0:00",
             text="input.disabled = true and a Locked banner: no late answers can count.",
             x=20, y=620, w=272),
        dict(box="summary", title="Final score summary",
             text="Score, accuracy, best streak, missed problems with answers, and Try to beat it.",
             x=20, y=212, w=272),
    ]),
    "05-under-the-hood": ("05-under-the-hood-annotated.png", "05 · JS Under the Hood", [
        dict(box="toggle", title="Drawer toggle",
             text="A click listener (or the U key) opens the drawer from any view.",
             x=560, y=84, w=320, to=(1207, 34), flip=-1),
        dict(box="tabs", title="Feature tabs",
             text="KaTeX, timer guard, submit listener and filters. The tab follows what you just did.",
             x=560, y=224, w=320),
        dict(box="code", title="Live Vanilla JS source",
             text="fn.toString() prints the real Timer.start and Timer.stop running on the page, including the clearInterval guard.",
             x=560, y=420, w=320),
    ]),
}


def extents(ctx, text):
    """cairocffi returns a plain tuple: (x_bearing, y_bearing, width, height, x_advance, y_advance)."""
    xb, yb, w, h, xa, ya = ctx.text_extents(text)
    return dict(x_bearing=xb, height=h, x_advance=xa)


def rounded_rect(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()


def wrap(ctx, text, width):
    words, lines, line = text.split(), [], ""
    for word in words:
        trial = (line + " " + word).strip()
        if extents(ctx, trial)["x_advance"] > width and line:
            lines.append(line); line = word
        else:
            line = trial
    if line:
        lines.append(line)
    return lines


def badge(ctx, cx, cy, r, number):
    ctx.arc(cx, cy, r + r * 0.18, 0, 2 * math.pi); ctx.set_source_rgb(*INK); ctx.fill()
    ctx.arc(cx, cy, r, 0, 2 * math.pi); ctx.set_source_rgb(*YELLOW); ctx.fill()
    ctx.select_font_face(SANS, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(r * 1.15)
    ext = extents(ctx, str(number))
    ctx.move_to(cx - ext["x_advance"] / 2 - ext["x_bearing"] / 2, cy + ext["height"] / 2)
    ctx.set_source_rgb(*INK); ctx.show_text(str(number))


def nearest_on_rect(px, py, rx, ry, rw, rh):
    """Point on a rectangle's border closest to (px, py)."""
    cx, cy = min(max(px, rx), rx + rw), min(max(py, ry), ry + rh)
    if rx < px < rx + rw and ry < py < ry + rh:          # inside: push to nearest edge
        d = {"l": px - rx, "r": rx + rw - px, "t": py - ry, "b": ry + rh - py}
        side = min(d, key=d.get)
        cx = rx if side == "l" else rx + rw if side == "r" else px
        cy = ry if side == "t" else ry + rh if side == "b" else py
    return cx, cy


def arrow(ctx, x0, y0, x1, y1, s, flip=1):
    dx, dy = x1 - x0, y1 - y0
    length = math.hypot(dx, dy) or 1
    bend = min(60 * s, length * 0.18) * flip
    mx, my = (x0 + x1) / 2 - dy / length * bend, (y0 + y1) / 2 + dx / length * bend
    head = 15 * s
    angle = math.atan2(y1 - my, x1 - mx)
    ex, ey = x1 - math.cos(angle) * head * 0.8, y1 - math.sin(angle) * head * 0.8
    for color, width in ((INK, 7 * s), (YELLOW, 3.2 * s)):
        ctx.move_to(x0, y0)
        ctx.curve_to(x0 + (mx - x0) * 2 / 3, y0 + (my - y0) * 2 / 3, ex + (mx - ex) * 2 / 3, ey + (my - ey) * 2 / 3, ex, ey)
        ctx.set_source_rgb(*color); ctx.set_line_width(width); ctx.set_line_cap(cairo.LINE_CAP_ROUND); ctx.stroke()
    for color, grow in ((INK, 3 * s), (YELLOW, 0)):
        h = head + grow
        ctx.move_to(x1 + math.cos(angle) * grow * 0.6, y1 + math.sin(angle) * grow * 0.6)
        ctx.line_to(x1 - h * math.cos(angle - 0.45), y1 - h * math.sin(angle - 0.45))
        ctx.line_to(x1 - h * math.cos(angle + 0.45), y1 - h * math.sin(angle + 0.45))
        ctx.close_path(); ctx.set_source_rgb(*color); ctx.fill()


def caption_card(ctx, number, title, text, x, y, w, s):
    pad = 14 * s
    ctx.select_font_face(SANS, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(15.5 * s)
    title_lines = wrap(ctx, title, w - pad * 2 - 34 * s)
    ctx.select_font_face(SANS, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL); ctx.set_font_size(13 * s)
    body_lines = wrap(ctx, text, w - pad * 2)
    h = pad * 2 + len(title_lines) * 20 * s + 6 * s + len(body_lines) * 18.5 * s

    ctx.save(); ctx.translate(4 * s, 5 * s)                                   # hard shadow
    rounded_rect(ctx, x, y, w, h, 9 * s); ctx.set_source_rgba(0, 0, 0, 0.45); ctx.fill(); ctx.restore()
    rounded_rect(ctx, x, y, w, h, 9 * s); ctx.set_source_rgb(*INK); ctx.fill_preserve()
    ctx.set_source_rgb(*YELLOW); ctx.set_line_width(2 * s); ctx.stroke()

    badge(ctx, x + pad + 12 * s, y + pad + 11 * s, 12 * s, number)
    ctx.select_font_face(SANS, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(15.5 * s)
    ctx.set_source_rgb(1, 1, 1)
    for i, line in enumerate(title_lines):
        ctx.move_to(x + pad + 34 * s, y + pad + 16 * s + i * 20 * s); ctx.show_text(line)
    ctx.select_font_face(SANS, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL); ctx.set_font_size(13 * s)
    ctx.set_source_rgb(*PAPER)
    top = y + pad + len(title_lines) * 20 * s + 6 * s
    for i, line in enumerate(body_lines):
        ctx.move_to(x + pad, top + 13 * s + i * 18.5 * s); ctx.show_text(line)
    return (x, y, w, h)


def title_chip(ctx, text, s):
    ctx.select_font_face(SANS, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(15 * s)
    w = extents(ctx, text)["x_advance"] + 32 * s
    x, y, h = 22 * s, 13 * s, 42 * s
    rounded_rect(ctx, x, y, w, h, 6 * s); ctx.set_source_rgb(*YELLOW); ctx.fill()
    ctx.move_to(x + 16 * s, y + 27 * s); ctx.set_source_rgb(*INK); ctx.show_text(text)


def annotate(name, data, scale):
    out_name, title, callouts = CALLOUTS[name]
    surface = cairo.ImageSurface.create_from_png(str(SHOTS / f"{name}.png"))
    ctx = cairo.Context(surface)
    s = scale
    pad = 7 * s
    rects = []
    for c in callouts:
        b = data[c["box"]]
        if "rect" in c:   # optional manual box (CSS px) instead of the measured one
            b = dict(zip(("x", "y", "width", "height"), c["rect"]))
        rects.append((b["x"] * s - pad, b["y"] * s - pad, b["width"] * s + 2 * pad, b["height"] * s + 2 * pad))

    # 1. spotlight: dim everything except the highlighted boxes
    ctx.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    ctx.rectangle(0, 0, surface.get_width(), surface.get_height())
    for r in rects:
        rounded_rect(ctx, *r, 8 * s)
    ctx.set_source_rgba(0.05, 0.05, 0.04, 0.5); ctx.fill()
    ctx.set_fill_rule(cairo.FILL_RULE_WINDING)

    # 2. outlines
    for r in rects:
        rounded_rect(ctx, *r, 8 * s)
        ctx.set_source_rgb(*INK); ctx.set_line_width(7 * s); ctx.stroke_preserve()
        ctx.set_source_rgb(*YELLOW); ctx.set_line_width(3.5 * s); ctx.stroke()

    # 3. caption cards + arrows, 4. corner badges on top
    for i, (c, r) in enumerate(zip(callouts, rects), start=1):
        card = caption_card(ctx, i, c["title"], c["text"], c["x"] * s, c["y"] * s, c["w"] * s, s)
        if "to" in c:
            tx, ty = c["to"][0] * s, c["to"][1] * s
        else:
            ccx, ccy = card[0] + card[2] / 2, card[1] + card[3] / 2
            tx, ty = nearest_on_rect(ccx, ccy, *r)
        sx, sy = nearest_on_rect(tx, ty, *card)
        if math.hypot(tx - sx, ty - sy) > 24 * s:
            arrow(ctx, sx, sy, tx, ty, s, c.get("flip", 1))
    for i, r in enumerate(rects, start=1):
        badge(ctx, max(r[0] + 4 * s, 22 * s), max(r[1] + 4 * s, 22 * s), 17 * s, i)   # keep inside the image

    title_chip(ctx, title, s)
    surface.write_to_png(str(SHOTS / out_name))
    print("annotated", out_name)


if __name__ == "__main__":
    meta = json.loads((SHOTS / "annotation-boxes.json").read_text())
    for name, data in meta["shots"].items():
        annotate(name, data, meta["scale"])
