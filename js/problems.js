/* =====================================================================
   problems.js — the problem bank
   ---------------------------------------------------------------------
   Every problem is a plain JavaScript object. The app never changes
   this array; it only filters and reads from it.

   JS ESCAPING REMINDER
   KaTeX needs ONE real backslash before each command (\frac, \sqrt …).
   Inside a JavaScript string literal the backslash is an escape
   character, so we type TWO:   "\\frac{3}{4}"  → KaTeX sees \frac{3}{4}
   If you type only one, "\theta" becomes a TAB character + "heta"
   and "\frac" becomes a FORM-FEED + "rac". KaTeX then breaks.
   A LaTeX line break (\\) therefore needs FOUR backslashes: "\\\\".

   FIELDS
   id          unique string
   track       "alg1" | "geo" | "alg2" | "precalc" | "comp"
   isHonors    true for Honors extras (competition problems: false)
   difficulty  1 = warm-up, 2 = standard, 3 = challenge
   topic       short label shown on the card
   prompt      the question in words; $...$ marks inline math
   latex       the display expression rendered with katex.render()
   answer      the official answer, written in LaTeX (shown after)
   value       the numeric value of the answer (null if not numeric)
   tolerance   how close a typed number must be (default 0.000001)
   aliases     other accepted spellings, compared after normalizing
   approaches  2–3 strategies: { name, time, steps[], isOptimal, whyOptimal }
   ===================================================================== */

const PROBLEMS = [
  /* ------------------------------ ALGEBRA 1 ------------------------------ */
  {
    id: "a1-01", track: "alg1", isHonors: false, difficulty: 1,
    topic: "Linear equations",
    prompt: "Solve for $x$.",
    latex: "3(x - 4) + 5 = 2x + 7",
    answer: "14", value: 14, aliases: ["x=14"],
    approaches: [
      { name: "Distribute, then collect like terms", time: "≈ 20 s", isOptimal: true,
        steps: ["Distribute: $3x - 12 + 5 = 2x + 7$", "Simplify: $3x - 7 = 2x + 7$", "Subtract $2x$, add $7$: $x = 14$"],
        whyOptimal: "Two clean moves and no fractions. Every step is an inverse operation, so there is almost nowhere to drop a sign." },
      { name: "Divide by 3 first", time: "≈ 45 s",
        steps: ["Subtract 5: $3(x-4) = 2x + 2$", "Divide by 3: $x - 4 = \\tfrac{2x+2}{3}$", "Clear the fraction and solve: $x = 14$"],
        isOptimal: false }
    ]
  },
  {
    id: "a1-02", track: "alg1", isHonors: false, difficulty: 1,
    topic: "Systems of equations",
    prompt: "Solve the system and give the value of $x$.",
    latex: "\\begin{cases} 2x + 3y = 12 \\\\ x - y = 1 \\end{cases}",
    answer: "3", value: 3, aliases: ["x=3"],
    approaches: [
      { name: "Substitution", time: "≈ 25 s", isOptimal: true,
        steps: ["The 2nd equation already isolates easily: $x = y + 1$", "Substitute: $2(y+1) + 3y = 12 \\Rightarrow 5y = 10$", "$y = 2$, so $x = 3$"],
        whyOptimal: "One variable has coefficient 1, so substitution costs a single line and creates no fractions." },
      { name: "Elimination", time: "≈ 35 s", isOptimal: false,
        steps: ["Multiply the 2nd equation by 3: $3x - 3y = 3$", "Add to the 1st: $5x = 15$", "$x = 3$"] },
      { name: "Graphing", time: "≈ 2 min", isOptimal: false,
        steps: ["Graph $y = 4 - \\tfrac{2}{3}x$ and $y = x - 1$", "Read the intersection $(3, 2)$", "Slow, and only exact if the point is on the grid"] }
    ]
  },
  {
    id: "a1-03", track: "alg1", isHonors: false, difficulty: 2,
    topic: "Quadratics & factoring",
    prompt: "Find the positive solution.",
    latex: "x^2 - 5x - 14 = 0",
    answer: "7", value: 7, aliases: ["x=7"],
    approaches: [
      { name: "Factor", time: "≈ 15 s", isOptimal: true,
        steps: ["Need two numbers with product $-14$ and sum $-5$: $-7$ and $2$", "$(x - 7)(x + 2) = 0$", "Positive root: $x = 7$"],
        whyOptimal: "Small integer coefficients mean the factor pair is quick to spot, and factoring skips all the radical arithmetic." },
      { name: "Quadratic formula", time: "≈ 45 s", isOptimal: false,
        steps: ["$x = \\dfrac{5 \\pm \\sqrt{25 + 56}}{2} = \\dfrac{5 \\pm 9}{2}$", "$x = 7$ or $x = -2$"] },
      { name: "Complete the square", time: "≈ 60 s", isOptimal: false,
        steps: ["$x^2 - 5x = 14$", "$(x - \\tfrac52)^2 = 14 + \\tfrac{25}{4} = \\tfrac{81}{4}$", "$x - \\tfrac52 = \\pm\\tfrac92 \\Rightarrow x = 7$"] }
    ]
  },
  {
    id: "a1-04", track: "alg1", isHonors: false, difficulty: 2,
    topic: "Exponent rules",
    prompt: "The expression simplifies to $x^n$ (for $x \\ne 0$). Find $n$.",
    latex: "\\dfrac{(2x^3)^2 \\cdot x^{-4}}{4x}",
    answer: "1", value: 1, aliases: ["n=1"],
    approaches: [
      { name: "Apply exponent rules in order", time: "≈ 25 s", isOptimal: true,
        steps: ["$(2x^3)^2 = 4x^6$", "$4x^6 \\cdot x^{-4} = 4x^2$", "$\\dfrac{4x^2}{4x} = x^1$, so $n = 1$"],
        whyOptimal: "Each rule is used once and the coefficient 4 cancels at the end." },
      { name: "Plug in $x = 2$", time: "≈ 40 s", isOptimal: false,
        steps: ["Numerator: $(16)^2 \\cdot \\tfrac{1}{16} = 16$", "Denominator: $8$", "Result $2 = 2^n \\Rightarrow n = 1$"] }
    ]
  },
  {
    id: "a1-h1", track: "alg1", isHonors: true, difficulty: 2,
    topic: "Absolute value inequalities",
    prompt: "How many integers $x$ satisfy the inequality?",
    latex: "|2x - 5| < 7",
    answer: "6", value: 6,
    approaches: [
      { name: "Rewrite as a compound inequality", time: "≈ 30 s", isOptimal: true,
        steps: ["$-7 < 2x - 5 < 7$", "$-2 < 2x < 12 \\Rightarrow -1 < x < 6$", "Integers $0,1,2,3,4,5$: six of them"],
        whyOptimal: "One three-part inequality handles both cases at once, so you never split into two separate problems." },
      { name: "Distance on a number line", time: "≈ 30 s", isOptimal: false,
        steps: ["$|x - 2.5| < 3.5$: points within 3.5 of 2.5", "Interval $(-1, 6)$", "Count integers: 6"] }
    ]
  },
  {
    id: "a1-h2", track: "alg1", isHonors: true, difficulty: 2,
    topic: "Literal equations",
    prompt: "Solve for $x$ in terms of $a, b, c, d$, then evaluate when $a = 7,\\ b = -4,\\ c = 3,\\ d = 8$.",
    latex: "ax + b = cx + d",
    answer: "3", value: 3, aliases: ["x=3"],
    approaches: [
      { name: "Solve in general, then substitute", time: "≈ 35 s", isOptimal: true,
        steps: ["$ax - cx = d - b$", "$x(a - c) = d - b \\Rightarrow x = \\dfrac{d - b}{a - c}$", "$x = \\dfrac{8 - (-4)}{7 - 3} = \\dfrac{12}{4} = 3$"],
        whyOptimal: "The formula $x = \\frac{d-b}{a-c}$ is reusable for any values and makes the restriction $a \\ne c$ visible." },
      { name: "Substitute first", time: "≈ 25 s", isOptimal: false,
        steps: ["$7x - 4 = 3x + 8$", "$4x = 12 \\Rightarrow x = 3$", "Faster here, but you lose the general result the question asked for"] }
    ]
  },
  {
    id: "a1-h3", track: "alg1", isHonors: true, difficulty: 1,
    topic: "Piecewise functions",
    prompt: "Find $f(1) + f(4)$.",
    latex: "f(x) = \\begin{cases} x^2, & x < 2 \\\\ 3x - 1, & x \\ge 2 \\end{cases}",
    answer: "12", value: 12,
    approaches: [
      { name: "Check the domain condition first", time: "≈ 20 s", isOptimal: true,
        steps: ["$1 < 2$, use $x^2$: $f(1) = 1$", "$4 \\ge 2$, use $3x - 1$: $f(4) = 11$", "Sum: $12$"],
        whyOptimal: "Deciding which piece applies before computing is the whole trap in piecewise problems." },
      { name: "Sketch the graph", time: "≈ 90 s", isOptimal: false,
        steps: ["Draw the parabola left of $x = 2$ and the line from $x = 2$ on", "Read off heights 1 and 11", "Works, but much slower"] }
    ]
  },
  {
    id: "a1-h4", track: "alg1", isHonors: true, difficulty: 2,
    topic: "Modeling word problems",
    prompt: "Plan A costs \\$20 per month plus \\$0.15 per minute. Plan B costs a flat \\$35. For how many minutes do the plans cost the same?",
    latex: "20 + 0.15m = 35",
    answer: "100", value: 100, aliases: ["100minutes", "m=100"],
    approaches: [
      { name: "Set the cost models equal", time: "≈ 20 s", isOptimal: true,
        steps: ["$0.15m = 15$", "$m = 100$"],
        whyOptimal: "Writing both plans as functions of $m$ turns the story into one linear equation." },
      { name: "Table of values", time: "≈ 60 s", isOptimal: false,
        steps: ["$m = 50$: \\$27.50", "$m = 100$: \\$35.00 ✓", "Fine for checking, slow for finding"] }
    ]
  },

  /* ------------------------------ GEOMETRY ------------------------------- */
  {
    id: "g-01", track: "geo", isHonors: false, difficulty: 1,
    topic: "Pythagorean triples",
    prompt: "A right triangle has legs 9 and 12. Find the hypotenuse $c$.",
    latex: "9^2 + 12^2 = c^2",
    answer: "15", value: 15, aliases: ["c=15"],
    approaches: [
      { name: "Spot the scaled 3-4-5 triple", time: "≈ 5 s", isOptimal: true,
        steps: ["$9 = 3 \\cdot 3$ and $12 = 3 \\cdot 4$", "So the hypotenuse is $3 \\cdot 5 = 15$"],
        whyOptimal: "No squaring or square roots at all. Recognizing triples (3-4-5, 5-12-13, 8-15-17) is a huge time saver on contests." },
      { name: "Pythagorean theorem", time: "≈ 25 s", isOptimal: false,
        steps: ["$81 + 144 = 225$", "$c = \\sqrt{225} = 15$"] }
    ]
  },
  {
    id: "g-02", track: "geo", isHonors: false, difficulty: 1,
    topic: "Circles",
    prompt: "A circle has circumference $10\\pi$. Find its area. (Answer like 25pi or a decimal.)",
    latex: "C = 2\\pi r = 10\\pi",
    answer: "25\\pi", value: 25 * Math.PI, tolerance: 0.01,
    approaches: [
      { name: "Find $r$, then the area", time: "≈ 15 s", isOptimal: true,
        steps: ["$2\\pi r = 10\\pi \\Rightarrow r = 5$", "$A = \\pi r^2 = 25\\pi$"],
        whyOptimal: "Keeping $\\pi$ symbolic means no rounding until the very end." },
      { name: "Use $A = \\dfrac{C^2}{4\\pi}$", time: "≈ 20 s", isOptimal: false,
        steps: ["$A = \\dfrac{100\\pi^2}{4\\pi} = 25\\pi$", "Quick if you have memorized it, risky if you have not"] }
    ]
  },
  {
    id: "g-03", track: "geo", isHonors: false, difficulty: 2,
    topic: "Special right triangles",
    prompt: "In a 30-60-90 triangle the hypotenuse is 10. Find the longer leg. (Answer like 5sqrt(3) or a decimal.)",
    latex: "\\text{hyp} = 10,\\quad \\theta = 60^\\circ",
    answer: "5\\sqrt{3}", value: 5 * Math.sqrt(3), tolerance: 0.01,
    approaches: [
      { name: "Special right triangle ratios", time: "≈ 10 s", isOptimal: true,
        steps: ["Sides are in ratio $1 : \\sqrt3 : 2$", "Hypotenuse $2k = 10 \\Rightarrow k = 5$", "Longer leg $= 5\\sqrt3$"],
        whyOptimal: "The ratio gives the exact answer in one step, with no calculator and no trig table." },
      { name: "Trigonometry", time: "≈ 25 s", isOptimal: false,
        steps: ["Longer leg is opposite $60^\\circ$", "$10 \\sin 60^\\circ = 10 \\cdot \\tfrac{\\sqrt3}{2} = 5\\sqrt3$"] },
      { name: "Coordinate bash", time: "≈ 90 s", isOptimal: false,
        steps: ["Place the triangle on axes and use the distance formula", "Correct, but far too slow for a known triangle"] }
    ]
  },
  {
    id: "g-04", track: "geo", isHonors: false, difficulty: 2,
    topic: "Similarity",
    prompt: "A triangle has sides 4, 6, 8. A similar triangle has longest side 20. Find its shortest side.",
    latex: "\\dfrac{x}{4} = \\dfrac{20}{8}",
    answer: "10", value: 10,
    approaches: [
      { name: "Scale factor", time: "≈ 10 s", isOptimal: true,
        steps: ["$k = 20 / 8 = 2.5$", "Shortest side $= 4 \\cdot 2.5 = 10$"],
        whyOptimal: "One scale factor applies to every side, so you compute it once." },
      { name: "Cross-multiply a proportion", time: "≈ 20 s", isOptimal: false,
        steps: ["$8x = 80$", "$x = 10$"] }
    ]
  },
  {
    id: "g-h1", track: "geo", isHonors: true, difficulty: 2,
    topic: "Circle power / chord theorem",
    prompt: "Chords $\\overline{AB}$ and $\\overline{CD}$ meet at $E$ inside a circle. $AE = 4$, $EB = 6$, $CE = 3$. Find $ED$.",
    latex: "AE \\cdot EB = CE \\cdot ED",
    answer: "8", value: 8,
    approaches: [
      { name: "Power of a point", time: "≈ 10 s", isOptimal: true,
        steps: ["$4 \\cdot 6 = 3 \\cdot ED$", "$ED = 8$"],
        whyOptimal: "The intersecting-chords theorem turns a circle picture into one multiplication." },
      { name: "Similar triangles", time: "≈ 60 s", isOptimal: false,
        steps: ["$\\triangle AEC \\sim \\triangle DEB$ (inscribed angles)", "$\\frac{AE}{DE} = \\frac{CE}{BE} \\Rightarrow \\frac{4}{ED} = \\frac{3}{6}$", "$ED = 8$, which is the proof of power of a point"] }
    ]
  },
  {
    id: "g-h2", track: "geo", isHonors: true, difficulty: 2,
    topic: "Triangle centers",
    prompt: "Find the centroid $(x, y)$ of the triangle with the vertices below. Give $x + y$.",
    latex: "(0,0),\\ (6,0),\\ (0,9)",
    answer: "5", value: 5,
    approaches: [
      { name: "Average the vertices", time: "≈ 10 s", isOptimal: true,
        steps: ["$x = \\frac{0+6+0}{3} = 2$", "$y = \\frac{0+0+9}{3} = 3$", "$x + y = 5$"],
        whyOptimal: "The centroid formula is just an average, so there are no lines to intersect." },
      { name: "Intersect two medians", time: "≈ 90 s", isOptimal: false,
        steps: ["Midpoints $(3, 4.5)$ and $(0, 4.5)$", "Write the two median equations and solve the system", "Gets $(2, 3)$ after much more algebra"] }
    ]
  },
  {
    id: "g-h3", track: "geo", isHonors: true, difficulty: 2,
    topic: "Proof logic: triangle inequality",
    prompt: "A triangle has sides 7 and 10. How many integer lengths are possible for the third side?",
    latex: "|10 - 7| < s < 10 + 7",
    answer: "13", value: 13,
    approaches: [
      { name: "Triangle inequality bounds", time: "≈ 15 s", isOptimal: true,
        steps: ["$3 < s < 17$", "Integers $4$ through $16$: $16 - 4 + 1 = 13$"],
        whyOptimal: "Both bounds come from one theorem; the only trap is counting endpoints." },
      { name: "Indirect reasoning", time: "≈ 45 s", isOptimal: false,
        steps: ["Assume $s = 3$: $7 + 3 = 10$ makes a flat, degenerate triangle. Contradiction", "Assume $s = 17$: same contradiction", "So $4 \\le s \\le 16$: 13 values"] }
    ]
  },
  {
    id: "g-h4", track: "geo", isHonors: true, difficulty: 3,
    topic: "3D cross-sections",
    prompt: "A plane cuts a cube of side 6 through the three vertices adjacent to one corner. Find the area of the cross-section. (Answer like 18sqrt(3) or a decimal.)",
    latex: "s = 6\\sqrt{2},\\qquad A = \\tfrac{\\sqrt{3}}{4}s^2",
    answer: "18\\sqrt{3}", value: 18 * Math.sqrt(3), tolerance: 0.01,
    approaches: [
      { name: "Recognize the equilateral triangle", time: "≈ 30 s", isOptimal: true,
        steps: ["Each side is a face diagonal: $6\\sqrt2$", "$A = \\frac{\\sqrt3}{4}(6\\sqrt2)^2 = \\frac{\\sqrt3}{4} \\cdot 72 = 18\\sqrt3$"],
        whyOptimal: "Symmetry tells you all three sides are equal before you compute anything." },
      { name: "Coordinates and the cross product", time: "≈ 2 min", isOptimal: false,
        steps: ["Vertices $(6,0,0), (0,6,0), (0,0,6)$", "$\\tfrac12|\\vec u \\times \\vec v| = \\tfrac12|(36, 36, 36)| = 18\\sqrt3$"] }
    ]
  },

  /* ------------------------------ ALGEBRA 2 ------------------------------ */
  {
    id: "a2-01", track: "alg2", isHonors: false, difficulty: 2,
    topic: "Logarithms",
    prompt: "Solve for $x$.",
    latex: "\\log_2 x + \\log_2 (x - 2) = 3",
    answer: "4", value: 4, aliases: ["x=4"],
    approaches: [
      { name: "Combine logs, then check the domain", time: "≈ 40 s", isOptimal: true,
        steps: ["$\\log_2[x(x-2)] = 3 \\Rightarrow x^2 - 2x = 8$", "$(x - 4)(x + 2) = 0$", "Reject $x = -2$ because logs need positive inputs, so $x = 4$"],
        whyOptimal: "The product rule gives one quadratic; checking the domain catches the extraneous root." },
      { name: "Guess powers of 2", time: "≈ 20 s", isOptimal: false,
        steps: ["Try $x = 4$: $2 + 1 = 3$ ✓", "Fast here, but it does not prove there is no other solution"] }
    ]
  },
  {
    id: "a2-02", track: "alg2", isHonors: false, difficulty: 1,
    topic: "Complex numbers",
    prompt: "Write the product in the form $a + bi$.",
    latex: "(3 + 2i)(1 - i)",
    answer: "5 - i", value: null, aliases: ["5-i", "5-1i", "-i+5", "5+(-1)i", "5+-1i"],
    approaches: [
      { name: "FOIL and replace $i^2$", time: "≈ 20 s", isOptimal: true,
        steps: ["$3 - 3i + 2i - 2i^2$", "$i^2 = -1$: $3 - i + 2 = 5 - i$"],
        whyOptimal: "Treat $i$ like a variable, then use $i^2 = -1$ once at the end." },
      { name: "Polar form", time: "≈ 90 s", isOptimal: false,
        steps: ["Convert both factors to $r(\\cos\\theta + i\\sin\\theta)$", "Multiply moduli, add angles, convert back", "Overkill for small integers"] }
    ]
  },
  {
    id: "a2-03", track: "alg2", isHonors: false, difficulty: 2,
    topic: "Sequences & series",
    prompt: "Find the sum of the finite geometric series.",
    latex: "3 + 6 + 12 + \\cdots + 384",
    answer: "765", value: 765,
    approaches: [
      { name: "Geometric sum formula", time: "≈ 30 s", isOptimal: true,
        steps: ["$r = 2$, $384 = 3 \\cdot 2^7$, so there are 8 terms", "$S = 3 \\cdot \\dfrac{2^8 - 1}{2 - 1} = 765$"],
        whyOptimal: "Counting terms by powers of $r$ avoids adding eight numbers by hand." },
      { name: "Doubling trick", time: "≈ 20 s", isOptimal: false,
        steps: ["For $r = 2$: sum $= 2 \\cdot (\\text{last}) - (\\text{first})$", "$768 - 3 = 765$", "Beautiful, but it only works when $r = 2$"] }
    ]
  },
  {
    id: "a2-04", track: "alg2", isHonors: false, difficulty: 2,
    topic: "Radical equations",
    prompt: "Solve for $x$.",
    latex: "\\sqrt{x + 7} = x - 5",
    answer: "9", value: 9, aliases: ["x=9"],
    approaches: [
      { name: "Square, solve, check", time: "≈ 45 s", isOptimal: true,
        steps: ["$x + 7 = x^2 - 10x + 25$", "$x^2 - 11x + 18 = 0 \\Rightarrow x = 9$ or $x = 2$", "Check: $x = 2$ gives $3 = -3$ ✗, so $x = 9$"],
        whyOptimal: "Squaring is the only algebraic way in, and the check step is required, not optional." },
      { name: "Use the domain first", time: "≈ 40 s", isOptimal: false,
        steps: ["The right side must be $\\ge 0$, so $x \\ge 5$", "Then solve; $x = 2$ is ruled out immediately"] }
    ]
  },
  {
    id: "a2-h1", track: "alg2", isHonors: true, difficulty: 2,
    topic: "Remainder theorem",
    prompt: "Find the remainder when $p(x)$ is divided by $x - 2$.",
    latex: "p(x) = x^4 - 3x^3 + 2x - 5",
    answer: "-9", value: -9,
    approaches: [
      { name: "Remainder theorem: evaluate $p(2)$", time: "≈ 20 s", isOptimal: true,
        steps: ["$p(2) = 16 - 24 + 4 - 5$", "$= -9$"],
        whyOptimal: "The remainder from dividing by $x - c$ is just $p(c)$, so no division is needed." },
      { name: "Synthetic division", time: "≈ 50 s", isOptimal: false,
        steps: ["Coefficients $1, -3, 0, 2, -5$ (do not skip the 0)", "Bring down and multiply by 2: $1, -1, -2, -2, -9$", "Remainder $-9$"] }
    ]
  },
  {
    id: "a2-h2", track: "alg2", isHonors: true, difficulty: 2,
    topic: "Binomial theorem",
    prompt: "Find the coefficient of $x^3$ in the expansion.",
    latex: "(2x - 1)^5",
    answer: "80", value: 80,
    approaches: [
      { name: "General term", time: "≈ 25 s", isOptimal: true,
        steps: ["Term: $\\binom{5}{k}(2x)^k(-1)^{5-k}$ with $k = 3$", "$10 \\cdot 8 \\cdot (+1) = 80$"],
        whyOptimal: "Jump straight to the one term you need instead of expanding all six." },
      { name: "Pascal's triangle row 5", time: "≈ 60 s", isOptimal: false,
        steps: ["Row: $1, 5, 10, 10, 5, 1$", "Expand fully and read off the $x^3$ term", "Many more chances for a sign error"] }
    ]
  },
  {
    id: "a2-h3", track: "alg2", isHonors: true, difficulty: 3,
    topic: "Matrices & determinants",
    prompt: "Compute the determinant.",
    latex: "\\begin{vmatrix} 2 & -1 & 0 \\\\ 1 & 3 & 4 \\\\ 0 & 5 & 1 \\end{vmatrix}",
    answer: "-33", value: -33,
    approaches: [
      { name: "Cofactor expansion along row 1", time: "≈ 50 s", isOptimal: true,
        steps: ["$2(3 \\cdot 1 - 4 \\cdot 5) - (-1)(1 \\cdot 1 - 4 \\cdot 0) + 0$", "$= 2(-17) + 1 = -33$"],
        whyOptimal: "Row 1 contains a 0, so one of the three minors disappears." },
      { name: "Rule of Sarrus", time: "≈ 60 s", isOptimal: false,
        steps: ["Down-diagonals: $6 + 0 + 0 = 6$", "Up-diagonals: $0 + 40 + (-1) = 39$", "$6 - 39 = -33$"] }
    ]
  },
  {
    id: "a2-h4", track: "alg2", isHonors: true, difficulty: 1,
    topic: "Asymptotic behavior",
    prompt: "Find the horizontal asymptote $y = L$. Give $L$.",
    latex: "f(x) = \\dfrac{6x^2 - x}{3x^2 + 4}",
    answer: "2", value: 2, aliases: ["y=2"],
    approaches: [
      { name: "Compare leading terms", time: "≈ 5 s", isOptimal: true,
        steps: ["Degrees are equal (2 and 2)", "$L = \\frac{6}{3} = 2$"],
        whyOptimal: "For large $|x|$ only the leading terms matter." },
      { name: "Divide by $x^2$", time: "≈ 30 s", isOptimal: false,
        steps: ["$\\dfrac{6 - 1/x}{3 + 4/x^2} \\to \\dfrac{6}{3}$", "This is why the shortcut works"] }
    ]
  },

  /* ----------------------------- PRECALCULUS ----------------------------- */
  {
    id: "p-01", track: "precalc", isHonors: false, difficulty: 1,
    topic: "Trigonometry",
    prompt: "If $\\sin\\theta = \\frac{3}{5}$ and $\\theta$ is in Quadrant II, find $\\cos\\theta$.",
    latex: "\\sin^2\\theta + \\cos^2\\theta = 1",
    answer: "-\\tfrac{4}{5}", value: -0.8,
    approaches: [
      { name: "3-4-5 reference triangle", time: "≈ 10 s", isOptimal: true,
        steps: ["Opposite 3, hypotenuse 5, so adjacent is 4", "Quadrant II: cosine is negative, so $-\\frac45$"],
        whyOptimal: "The triple gives the magnitude instantly; the quadrant only decides the sign." },
      { name: "Pythagorean identity", time: "≈ 25 s", isOptimal: false,
        steps: ["$\\cos^2\\theta = 1 - \\frac{9}{25} = \\frac{16}{25}$", "$\\cos\\theta = \\pm\\frac45$; Quadrant II gives $-\\frac45$"] }
    ]
  },
  {
    id: "p-02", track: "precalc", isHonors: false, difficulty: 2,
    topic: "Unit circle",
    prompt: "Evaluate exactly.",
    latex: "\\sin\\dfrac{7\\pi}{6} + \\cos\\dfrac{5\\pi}{3}",
    answer: "0", value: 0,
    approaches: [
      { name: "Unit-circle symmetry", time: "≈ 15 s", isOptimal: true,
        steps: ["$\\frac{7\\pi}{6}$ has reference angle $\\frac{\\pi}{6}$ in QIII: $\\sin = -\\frac12$", "$\\frac{5\\pi}{3}$ has reference angle $\\frac{\\pi}{3}$ in QIV: $\\cos = +\\frac12$", "Sum $= 0$"],
        whyOptimal: "Reference angle plus quadrant sign is faster than any identity." },
      { name: "Angle-sum identities", time: "≈ 60 s", isOptimal: false,
        steps: ["$\\sin(\\pi + \\frac{\\pi}{6}) = -\\sin\\frac{\\pi}{6}$", "$\\cos(2\\pi - \\frac{\\pi}{3}) = \\cos\\frac{\\pi}{3}$", "Same result, more writing"] }
    ]
  },
  {
    id: "p-03", track: "precalc", isHonors: false, difficulty: 1,
    topic: "Vectors",
    prompt: "Find the magnitude of the sum.",
    latex: "\\left\\| \\langle 3, 4 \\rangle + \\langle 1, -7 \\rangle \\right\\|",
    answer: "5", value: 5,
    approaches: [
      { name: "Add components, then take the length", time: "≈ 15 s", isOptimal: true,
        steps: ["$\\langle 4, -3 \\rangle$", "$\\sqrt{16 + 9} = 5$"],
        whyOptimal: "Component form turns vector addition into ordinary addition." },
      { name: "Tip-to-tail drawing", time: "≈ 60 s", isOptimal: false,
        steps: ["Draw both arrows and measure the resultant", "Good intuition, but not exact"] }
    ]
  },
  {
    id: "p-04", track: "precalc", isHonors: false, difficulty: 2,
    topic: "Limits",
    prompt: "Evaluate the limit.",
    latex: "\\lim_{x \\to 3} \\dfrac{x^2 - 9}{x - 3}",
    answer: "6", value: 6,
    approaches: [
      { name: "Factor and cancel", time: "≈ 15 s", isOptimal: true,
        steps: ["$\\dfrac{(x-3)(x+3)}{x-3} = x + 3$ for $x \\ne 3$", "Substitute: $6$"],
        whyOptimal: "Removes the $\\frac00$ hole algebraically and needs no calculus." },
      { name: "Table of values", time: "≈ 60 s", isOptimal: false,
        steps: ["$x = 2.9 \\to 5.9$, $x = 3.1 \\to 6.1$", "Suggests 6, but does not prove it"] },
      { name: "L'Hôpital's rule (calculus preview)", time: "≈ 15 s", isOptimal: false,
        steps: ["$\\lim \\frac{2x}{1} = 6$", "Valid, but it uses a tool from beyond this course"] }
    ]
  },
  {
    id: "p-h1", track: "precalc", isHonors: true, difficulty: 3,
    topic: "Parametric equations",
    prompt: "The curve below is traced exactly once. Find the area it encloses. (Answer like 6pi or a decimal.)",
    latex: "\\begin{aligned} x(t) &= 3\\cos t \\\\ y(t) &= 2\\sin t \\\\ t &\\in [\\,0,\\ 2\\pi\\,) \\end{aligned}",
    answer: "6\\pi", value: 6 * Math.PI, tolerance: 0.01,
    approaches: [
      { name: "Eliminate the parameter", time: "≈ 30 s", isOptimal: true,
        steps: ["$\\cos t = \\frac{x}{3}$, $\\sin t = \\frac{y}{2}$", "$\\cos^2 t + \\sin^2 t = 1 \\Rightarrow \\frac{x^2}{9} + \\frac{y^2}{4} = 1$", "Ellipse with $a = 3$, $b = 2$: area $\\pi ab = 6\\pi$"],
        whyOptimal: "The identity $\\sin^2 + \\cos^2 = 1$ removes $t$ in one line and turns the problem into a known shape." },
      { name: "Plot points", time: "≈ 2 min", isOptimal: false,
        steps: ["$t = 0, \\frac{\\pi}{2}, \\pi, \\frac{3\\pi}{2}$ give $(3,0), (0,2), (-3,0), (0,-2)$", "Recognize an ellipse, then use $\\pi ab$"] },
      { name: "Green's theorem integral", time: "≈ 3 min", isOptimal: false,
        steps: ["$A = \\frac12\\oint (x\\,dy - y\\,dx) = \\frac12\\int_0^{2\\pi} 6\\,dt = 6\\pi$", "Elegant, but this is a calculus tool"] }
    ]
  },
  {
    id: "p-h2", track: "precalc", isHonors: true, difficulty: 2,
    topic: "Polar coordinates",
    prompt: "The polar curve below is a circle. Find its radius.",
    latex: "r = 4\\cos\\theta",
    answer: "2", value: 2,
    approaches: [
      { name: "Multiply both sides by $r$", time: "≈ 30 s", isOptimal: true,
        steps: ["$r^2 = 4r\\cos\\theta \\Rightarrow x^2 + y^2 = 4x$", "$(x - 2)^2 + y^2 = 4$", "Radius 2"],
        whyOptimal: "Multiplying by $r$ produces $r^2$ and $r\\cos\\theta$, which convert directly to $x$ and $y$." },
      { name: "Plot key angles", time: "≈ 60 s", isOptimal: false,
        steps: ["$\\theta = 0$: $r = 4$, point $(4,0)$", "$\\theta = \\pm\\frac{\\pi}{2}$: $r = 0$, the origin", "Diameter 4, so radius 2"] }
    ]
  },
  {
    id: "p-h3", track: "precalc", isHonors: true, difficulty: 3,
    topic: "Law of Sines: ambiguous case",
    prompt: "How many distinct triangles satisfy these conditions?",
    latex: "a = 7,\\quad b = 10,\\quad A = 30^\\circ",
    answer: "2", value: 2,
    approaches: [
      { name: "Compare $a$ with the height $h = b\\sin A$", time: "≈ 20 s", isOptimal: true,
        steps: ["$h = 10 \\sin 30^\\circ = 5$", "$h < a < b$, that is $5 < 7 < 10$", "So there are two triangles"],
        whyOptimal: "The SSA test is just one comparison, with no inverse sine needed." },
      { name: "Solve for $B$ with the Law of Sines", time: "≈ 60 s", isOptimal: false,
        steps: ["$\\sin B = \\frac{10 \\sin 30^\\circ}{7} = \\frac57$", "$B \\approx 45.6^\\circ$ or $134.4^\\circ$", "Both give $A + B < 180^\\circ$: 2 triangles"] }
    ]
  },
  {
    id: "p-h4", track: "precalc", isHonors: true, difficulty: 2,
    topic: "Series convergence",
    prompt: "Find the sum of the infinite series.",
    latex: "\\sum_{n=1}^{\\infty} \\left(\\tfrac{2}{3}\\right)^n",
    answer: "2", value: 2,
    approaches: [
      { name: "Geometric series $\\frac{a}{1 - r}$", time: "≈ 15 s", isOptimal: true,
        steps: ["$|r| = \\frac23 < 1$, so it converges", "$a = \\frac23$: $S = \\dfrac{2/3}{1/3} = 2$"],
        whyOptimal: "Check convergence first, then one formula finishes it." },
      { name: "Partial sums", time: "≈ 60 s", isOptimal: false,
        steps: ["$S_1 = 0.667,\\ S_2 = 1.111,\\ S_3 = 1.407, \\dots$", "Approaches 2: builds intuition, but it is not exact"] }
    ]
  },

  /* -------------------------- COMPETITION (AMC / MAO) -------------------- */
  {
    id: "c-01", track: "comp", isHonors: false, difficulty: 1,
    topic: "Number theory · AMC 8",
    prompt: "How many positive divisors does 360 have?",
    latex: "360 = 2^3 \\cdot 3^2 \\cdot 5",
    answer: "24", value: 24,
    approaches: [
      { name: "Exponent formula", time: "≈ 15 s", isOptimal: true,
        steps: ["Add 1 to each exponent: $(3+1)(2+1)(1+1)$", "$= 24$"],
        whyOptimal: "A divisor chooses each prime's exponent independently, so the counts multiply." },
      { name: "List divisor pairs", time: "≈ 2 min", isOptimal: false,
        steps: ["$1 \\cdot 360,\\ 2 \\cdot 180,\\ \\dots,\\ 18 \\cdot 20$", "12 pairs, so 24 divisors", "Easy to miss a pair"] }
    ]
  },
  {
    id: "c-02", track: "comp", isHonors: false, difficulty: 2,
    topic: "Combinatorics · AMC 10",
    prompt: "How many distinct arrangements of the letters in LEVEL are there?",
    latex: "\\dfrac{5!}{2!\\,2!}",
    answer: "30", value: 30,
    approaches: [
      { name: "Divide out repeated letters", time: "≈ 15 s", isOptimal: true,
        steps: ["5 letters with L twice and E twice", "$\\dfrac{120}{4} = 30$"],
        whyOptimal: "Each distinct word is counted $2! \\cdot 2!$ times in $5!$, so divide once." },
      { name: "Choose positions", time: "≈ 30 s", isOptimal: false,
        steps: ["Place the L's: $\\binom52 = 10$", "Place the E's: $\\binom32 = 3$, and V fills the last spot", "$10 \\cdot 3 = 30$"] }
    ]
  },
  {
    id: "c-03", track: "comp", isHonors: false, difficulty: 2,
    topic: "Modular arithmetic · AMC 10",
    prompt: "Find the remainder when $2^{100}$ is divided by 7.",
    latex: "2^{100} \\equiv \\ ? \\pmod{7}",
    answer: "2", value: 2,
    approaches: [
      { name: "Find the cycle", time: "≈ 20 s", isOptimal: true,
        steps: ["$2^3 = 8 \\equiv 1 \\pmod 7$", "$100 = 3 \\cdot 33 + 1$", "$2^{100} = (2^3)^{33} \\cdot 2 \\equiv 2$"],
        whyOptimal: "Powers mod $n$ repeat; finding the period turns a huge exponent into a tiny one." },
      { name: "Fermat's little theorem", time: "≈ 25 s", isOptimal: false,
        steps: ["$2^6 \\equiv 1 \\pmod 7$", "$100 = 6 \\cdot 16 + 4$, so $2^{100} \\equiv 2^4 = 16 \\equiv 2$"] }
    ]
  },
  {
    id: "c-04", track: "comp", isHonors: false, difficulty: 2,
    topic: "Algebraic manipulation · MAO",
    prompt: "Given the equation below, find $x^2 + \\dfrac{1}{x^2}$.",
    latex: "x + \\dfrac{1}{x} = 5",
    answer: "23", value: 23,
    approaches: [
      { name: "Square the given expression", time: "≈ 15 s", isOptimal: true,
        steps: ["$\\left(x + \\frac1x\\right)^2 = x^2 + 2 + \\frac{1}{x^2} = 25$", "$x^2 + \\frac{1}{x^2} = 23$"],
        whyOptimal: "The cross term $2 \\cdot x \\cdot \\frac1x$ is a constant, so you never solve for $x$." },
      { name: "Solve for $x$ first", time: "≈ 2 min", isOptimal: false,
        steps: ["$x^2 - 5x + 1 = 0 \\Rightarrow x = \\frac{5 \\pm \\sqrt{21}}{2}$", "Square and add the reciprocal: messy radicals that collapse to 23", "Many error traps"] }
    ]
  },
  {
    id: "c-05", track: "comp", isHonors: false, difficulty: 2,
    topic: "Contest geometry · AMC 10",
    prompt: "A circle is inscribed in a right triangle with legs 6 and 8. Find the radius $r$ of the circle.",
    latex: "a = 6,\\quad b = 8,\\quad c = 10",
    answer: "2", value: 2, aliases: ["r=2"],
    approaches: [
      { name: "Right-triangle inradius $r = \\frac{a + b - c}{2}$", time: "≈ 10 s", isOptimal: true,
        steps: ["Hypotenuse $c = 10$ (a 6-8-10 triple)", "$r = \\frac{6 + 8 - 10}{2} = 2$"],
        whyOptimal: "Tangent segments from each vertex are equal, which gives a one-line formula: 10 seconds instead of a minute, with no division by the semiperimeter." },
      { name: "Area = $r \\cdot s$", time: "≈ 30 s", isOptimal: false,
        steps: ["Area $= \\frac12 \\cdot 6 \\cdot 8 = 24$", "Semiperimeter $s = 12$", "$24 = 12r \\Rightarrow r = 2$"] },
      { name: "Coordinate bash", time: "≈ 3 min", isOptimal: false,
        steps: ["Right angle at the origin, so the center is $(r, r)$", "Distance from $(r, r)$ to $4x + 3y = 24$ equals $r$", "$|7r - 24| = 5r \\Rightarrow r = 2$ (or $r = 12$, which is outside the triangle)"] }
    ]
  },
  {
    id: "c-06", track: "comp", isHonors: false, difficulty: 1,
    topic: "Counting · AMC 8",
    prompt: "How many integers from 1 to 100 are divisible by 3 or 5?",
    latex: "|A \\cup B| = |A| + |B| - |A \\cap B|",
    answer: "47", value: 47,
    approaches: [
      { name: "Inclusion–exclusion", time: "≈ 20 s", isOptimal: true,
        steps: ["Multiples of 3: 33. Multiples of 5: 20", "Multiples of 15 were counted twice: 6", "$33 + 20 - 6 = 47$"],
        whyOptimal: "Floor divisions plus one correction for the overlap; no listing needed." },
      { name: "Complement", time: "≈ 40 s", isOptimal: false,
        steps: ["Count numbers divisible by neither: $100 - 47 = 53$", "This needs inclusion–exclusion anyway"] }
    ]
  },
  {
    id: "c-07", track: "comp", isHonors: false, difficulty: 3,
    topic: "Factoring & parity · AMC 12",
    prompt: "How many ordered pairs of positive integers $(x, y)$ satisfy the equation?",
    latex: "x^2 - y^2 = 45",
    answer: "3", value: 3,
    approaches: [
      { name: "Difference of squares + factor pairs", time: "≈ 30 s", isOptimal: true,
        steps: ["$(x - y)(x + y) = 45$, with $x + y > x - y > 0$", "Pairs: $(1,45), (3,15), (5,9)$, all odd, so parity works", "$(23,22), (9,6), (7,2)$: 3 pairs"],
        whyOptimal: "Factoring converts a search over infinitely many pairs into the 3 factor pairs of 45." },
      { name: "Bounding search", time: "≈ 2 min", isOptimal: false,
        steps: ["$y = x - 1$ gives the largest $x$: $2x - 1 = 45 \\Rightarrow x \\le 23$", "Test $x = 7..23$ for perfect squares $x^2 - 45$", "Works, but it is slow"] }
    ]
  }
];

/* Display names and colours for each track (used for badges and filters). */
const TRACKS = {
  alg1:    { label: "Algebra 1",        short: "Alg 1" },
  geo:     { label: "Geometry",         short: "Geo" },
  alg2:    { label: "Algebra 2",        short: "Alg 2" },
  precalc: { label: "Precalculus",      short: "Precalc" },
  comp:    { label: "Competition Math", short: "AMC/MAO" }
};
