# Proof & Pace: Math Practice Lab

A static, Vanilla JavaScript site for math tutoring and contest practice. It covers Algebra 1, Geometry, Algebra 2 and Precalculus (each with Honors topics) plus AMC 8/10/12 and Mu Alpha Theta–style Competition Math. It has no backend and no build step, so it runs as-is on GitHub Pages.

## Features

- **Classroom Mode**: untimed practice filtered by course track and Honors level, with retries.
- **Competition Mode**: timed sessions of 1, 3, 5 or 10 minutes. You get one attempt per problem, and faster answers earn a speed bonus. At 0:00 the input locks and a summary appears with the score, accuracy and missed problems, plus buttons to review them or try to beat your score.
- **Compare Approaches**: 2–3 strategies per problem, with the most optimal one highlighted and an explanation of why it wins.
- **39 problems**: 4 Standard and 4 Honors problems for each of the four courses, plus 7 contest problems. Answers can be typed as fractions, decimals, `sqrt()` or `pi`, and checked by a small math parser that never uses `eval`.
- **Saved progress**: per-track and Honors accuracy, high scores, streaks and history are kept in `localStorage`. A Reset Stats button clears them.
- **JS Under the Hood**: a drawer that shows the real source of the active feature, read with `fn.toString()`.
- **Keyboard shortcuts**: `/` focus answer · `Enter` check · `N` next · `C` compare · `S` start/stop · `U` drawer · `Esc` close.

## Files

```
index.html            page structure + KaTeX and font links (CDN)
css/styles.css        all styling (responsive)
js/problems.js        the problem bank (edit this to add problems)
js/timer.js           setInterval / clearInterval countdown
js/app.js             state, answer checking, events, rendering
screenshots/          raw + annotated screenshots and screenshots-gallery.html
tools/                scripts that regenerate the screenshots (optional)
```

## Deploy to GitHub Pages: checklist

1. [ ] Create a repository (for example `math-practice-lab`) and copy in `index.html`, `css/`, `js/` (and `screenshots/` if you want them in the docs).
2. [ ] Keep `index.html` at the repository root, because GitHub Pages serves it as the home page.
3. [ ] Commit and push to `main`.
4. [ ] On GitHub open **Settings → Pages**, set **Source: Deploy from a branch**, then **Branch: `main` / `(root)`**, and save.
5. [ ] Wait about 1 minute, then open `https://<your-username>.github.io/<repo-name>/`.
6. [ ] Check that the math renders (KaTeX loads from jsDelivr) and that the browser console (F12) shows no errors.
7. [ ] Test Enter and the Check Answer button, Start/Stop/Reset (clicking Start twice must not speed up the clock), and that the input locks at 0:00.
8. [ ] Keep the `.nojekyll` file at the root (already included) so GitHub serves every file exactly as committed.

To test locally, run `python3 -m http.server 8000` in the project folder and open `http://localhost:8000`.

## Adding a problem

Add an object to the `PROBLEMS` array in `js/problems.js`. **Double every LaTeX backslash** (`"\\frac{3}{4}"`), and write a LaTeX line break as `"\\\\"`. Give exactly one approach `isOptimal: true` and include a `whyOptimal` sentence.

## Regenerating the screenshots (optional)

```bash
pip install playwright cairocffi && python3 -m playwright install chromium
python3 tools/capture_screenshots.py     # 5 raw PNGs + annotation-boxes.json
python3 tools/annotate_screenshots.py    # 5 annotated PNGs
```

The shots use a 1440×900 viewport at 2× pixel density (2880×1800 px). Set `DSF = 1` in `capture_screenshots.py` for exact 1440×900 files. Caption positions are set in `CALLOUTS` in `annotate_screenshots.py`. Then open `screenshots/screenshots-gallery.html` to see the results.
