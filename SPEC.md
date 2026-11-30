# Spirograph Calculator PRD

Nov 16, 2026 · @Preston Temple

## Executive summary

Build a browser toy that works like a physical Spirograph: pick a base plate, pick a gear and a pen hole, then either watch the pattern draw itself or drag the gear around the plate by hand. Every count it reports (lobes, trips around the plate, when the pattern closes) comes from exact integer arithmetic on tooth counts.

**Problem.** Spirograph patterns are a hands-on way into ratios, greatest common divisors and rotational symmetry, but the physical toy hides the math and online versions mostly draw curves without explaining them.

**Solution.** A minimal, friendly web app whose gears behave like real toothed gears, with a robust drag mode and exact readouts. Stage 2 adds the analytical tooling and learning aids. Stage 3 adds nested gears (a gear inside a ring gear that itself rolls inside the plate).

**Success criteria (MVP)**

- For every plate and gear pair in the built-in catalog, the reported lobe count and number of trips match the gcd rule in unit tests, 100% of cases.
- An auto-drawn pattern closes exactly: the final pen point equals the first bit for bit, because phases are reduced as integers first.
- In drag mode, a scripted test circling 3 times with ±30 px jitter, a pass within 10 px of the center, and a pointer leaving the canvas never moves the gear more than 1 tooth between consecutive trace points (fast moves are drawn in 1-tooth substeps) and never loses the drag.
- A full pattern of up to 20,000 segments draws at 60 frames per second on a 2022-era laptop, measured with the browser's performance panel.
- A first-time user reaches a finished pattern in 3 actions or fewer: choose plate, choose gear, press Draw.

## The math the build must get right

All gears share one tooth pitch, so a part's radius is proportional to its tooth count and every ratio in the system is a fraction of integers. The app's master clock is **teeth rolled**, an integer, not an angle.

**One gear inside a plate.** A plate (a ring with internal teeth) has R teeth; the gear has r teeth and a pen hole at distance d from its center, where d is a fraction of the gear radius. After the contact point has rolled k teeth:

```latex
\theta = \frac{2\pi k}{R}, \quad x = (R - r)\cos\theta + d\cos\left(\frac{R - r}{r}\,\theta\right), \quad y = (R - r)\sin\theta - d\sin\left(\frac{R - r}{r}\,\theta\right)
```

Lengths are in tooth-pitch units scaled to the screen. With g = gcd(R, r):

| Quantity | Exact rule | Example: plate 96, gear 36 |
| --- | --- | --- |
| Lobes (petals) | R / g | 8 |
| Trips around the plate before closing | r / g | 3 |
| Teeth rolled until the pattern closes | lcm(R, r) | 288 |
| Clean, non-crossing loop? | yes exactly when r / g = 1, i.e. r divides R | no |

The pen hole changes the shape of each lobe, never these counts. A gear rolling on the outside of a wheel (convex on convex) follows x = (R + r)cos θ − d cos(((R + r)/r)θ), y = (R + r)sin θ − d sin(((R + r)/r)θ), so both arms turn the same way. Flipping the second term's sign in y as well as x draws a different curve (14-fold, not 8-fold, for 96 and 36). The counts follow the same rule.

**Nested gears (stage 3).** A chain is: base plate → ring gear (outer teeth rolling inside the plate, inner teeth forming a smaller plate) → gear inside that ring → pen. Model every stage as one rotating arm, so the pen is a sum of rotating vectors:

```latex
z(k) = \sum_{j} a_j \, e^{\,i\,2\pi\,\omega_j k}
```

Each rate ω\_j is a fraction built from tooth counts and each a\_j is a fixed arm length. Two exact rules follow, both to be verified by tests:

- **Closing:** the pattern closes after L teeth, where L is the least common multiple of the denominators of all ω\_j in lowest terms.
- **Symmetry:** scale all rates by L to integers n\_j. The pattern's rotational symmetry order is the gcd of the differences n\_j − n\_1. For a single gear this reproduces R / g.

**Coupling rule (open).** A ring between the plate and the gear leaves two free motions: where the ring sits on the plate, and where the gear sits inside the ring. Tooth counts alone do not set the inner gear's rate, so stage 3 must choose a coupling before every ω\_j is defined. One candidate: each tooth rolled at the outer contact rolls one tooth at the inner contact. Both rules above also assume the master clock counts teeth at the outermost contact, so the first rate is 1/R; with that, L is the true closing time and the gcd rule gives the full symmetry.

What is useful from nesting: closing time grows as an lcm of several ratios, so small tooth changes can turn a pattern of a few dozen lobes into one of hundreds; the symmetry rule predicts this before drawing. Whether nested patterns read as clearly to learners as single-gear ones is an open question for v1.1 testing.

## User experience

The MVP screen is one canvas with a slim control panel: plate, gear, pen hole, mode, speed, Draw, New layer, Clear, plus the four readouts. Nothing else is visible until stage 2 adds the analysis and learning panels.

**Personas**

- **Curious explorer:** wants to try ratios and see what happens; may be mathematically sophisticated.
- **Learner or teacher:** uses it to understand ratios, gcd and symmetry; needs plain wording.
- **Promotional visitor:** arrives from a shared link; must get a pattern within seconds with no instructions.

**User stories and acceptance criteria**

1. As a user, I want to choose a base plate so that I control the outer boundary.
   - A dropdown lists the catalog plates by tooth count; a custom field accepts any whole number from 24 to 300.
   - The plate is drawn as a ring with visible teeth (one tick per tooth up to 150, then every second tooth).
2. As a user, I want to choose a gear and a pen hole so that I control the pattern's shape.
   - Gears larger than or equal to the plate are disabled with a one-line reason.
   - Pen holes: at least 8 positions from 0.1 to 0.95 of the gear radius, plus a custom slider.
   - The gear appears seated against the plate's inner edge, teeth meshing visually.
3. As a user, I want to press Draw and watch the pattern form so that I see how it is made.
   - The gear rolls and the pen traces until the pattern closes, then stops on its own.
   - Speed control: 0.25× to 8×, plus Instant (draws the full pattern in one frame).
   - A progress readout shows teeth rolled out of the closing total.
4. As a user, I want to drag the gear around the plate by hand so that it feels like the real toy.
   - Pointer down anywhere inside the plate, or within 32 px outside its rim, starts a drag; the gear need not be hit.
   - The gear follows the pointer's angle around the plate center, never its distance, so wobbling in and out never derails it.
   - Angles are unwrapped continuously: crossing the 0°/360° seam, circling many times, or reversing direction never causes a jump.
   - The drag survives the pointer leaving the canvas or the window until release.
   - Within 12 px of the center the angle is ignored and the gear holds still, then resumes smoothly.
   - Arrow keys step the gear one tooth at a time when the canvas has focus.
   - Dragging backward retraces the pen line (erases what was drawn ahead of the gear); this is the default, with an option to keep it.
5. As a user, I want to see what the pattern means so that the numbers explain the picture.
   - Readouts: lobes, trips around the plate, teeth to close, and the shared factor gcd(R, r); their one-line plain explanations arrive in stage 2.
   - The numbers update the moment plate or gear changes, before drawing.
6. As a user, I want to layer patterns and pick colors so that I can make a picture.
   - Clear removes all traces; New layer keeps earlier traces and starts a new color.
   - At least 8 pen colors, readable in light and dark themes.
7. As a user, I want to share exactly what I see so that someone else can open the same pattern.
   - Every setting lives in the page URL and restores on load (Technical specifications says how).

**Non-goals for the MVP**

- Nested gears, gears rolling on the outside, non-circular gears (planned later, see Roadmap).
- Analysis panels, readout explanations, lessons and challenges (stage 2).
- Physics simulation, friction or slipping.
- Accounts, saving to a server, or any backend.
- Export to SVG or PNG (stage 2).
- 3D views or the torus models from the Zeta Torus page.

## Technical specifications

TypeScript + Vite, vanilla DOM and Canvas 2D, no UI framework. Exact counts come from an integer core; floats are used only to place pixels. Phases are reduced as integers before the float step: the plate phase is k mod R and the pen-arm phase is k(R − r) mod rR (for a drag's fractional k, reduce the whole-tooth part and add the fraction after). The pen point at k = lcm(R, r) is then bit-identical to the one at k = 0.

**Modules**

| Module | Responsibility | Must not |
| --- | --- | --- |
| `math/` | gcd, lcm, reduced fractions, symmetry order of a rate set | use floats |
| `model/` | Plate, Gear, PenHole, and a Chain of stages (MVP chain length 1) | know about the screen |
| `geometry/` | pen position at tooth count k (float k allowed for dragging) | decide counts |
| `render/` | plate and gear drawing, trace buffer on an offscreen canvas, layers | hold state |
| `interact/` | Draw animation clock, drag controller, keyboard steps | compute geometry itself |
| `state/` | single app state object, URL encode and decode | touch the DOM |
| `ui/` | control panel, readouts, number formatting | do math |

**Data model**

- `Chain = { stages: Stage[], pen: { d: Fraction } }`, where each `Stage = { teethOuter: number, teethInner?: number, side: 'inside' | 'outside' }`. The MVP uses one stage with side 'inside'; stage 3 adds more stages and 'outside' without changing the type.
- Rates are `Fraction { num: bigint, den: bigint }`, always reduced. Tooth counts are plain integers in \[12, 300\].
- Derived values (lobes, trips, teeth to close) are computed once per state change in `math/` and cached.

**Drag controller** (the most failure-prone part)

1. On pointerdown inside the hit zone, call `setPointerCapture`; set canvas `touch-action: none`.
2. Each move: angle = atan2 of pointer minus plate center; delta = previous-to-current difference wrapped to (−π, π\]; accumulate into an unbounded total angle.
3. Gear position k = total angle × R / 2π (float). Do not clamp k. When a frame moves it more than 1 tooth, draw the trace in 1-tooth substeps. A clamp makes the gear lag the pointer, and ordinary fast dragging passes 1 tooth per frame: one circle per second on a 144-tooth plate is 2.4 teeth per frame at 60 fps.
4. Skip updates when the pointer is within 12 px of the center; keep the last total. On leaving the zone, set the previous angle to the current one before the next delta. Otherwise a straight pass through the center adds a half-turn jump (48 teeth on a 96-tooth plate).
5. End on pointerup, pointercancel or lostpointercapture; optionally snap k to the nearest whole tooth.

**Rendering**

- Trace segments go to an offscreen canvas so the plate and gear redraw cheaply each frame.
- Device pixel ratio respected; the canvas fills the available square and resizes without losing traces (re-render from the stored path).
- Light and dark themes via CSS custom properties.

**URL state**

The app may be hosted where only a plain `#name` survives, so encode the state as hyphen-separated tokens after `#`, defaults omitted, e.g. `#plate96-gear36-hole70-ink3-auto`. Opening the URL restores the view; changes rewrite it with `location.replace` (no history spam).

**Number display**

Default display is plain decimal for everyone. A quiet setting, reachable only through a URL token (`base12`) and a settings menu entry, switches the key readouts (lobes, trips, tooth counts, teeth to close) to dozenal with decimal in brackets. All formatting goes through one `formatCount(n)` function so the setting touches nothing else.

**Integration, security and privacy:** none. Static site, no network calls, no cookies, no analytics in the MVP.

## Testing and evaluation

The build is done when every test below passes in CI: Vitest for the math and geometry, Playwright for drag and URL behavior.

**Exact math (Vitest)**

| Plate R | Gear r | gcd | Lobes | Trips | Teeth to close |
| --- | --- | --- | --- | --- | --- |
| 96 | 24 | 24 | 4 | 1 | 96 |
| 96 | 36 | 12 | 8 | 3 | 288 |
| 105 | 30 | 15 | 7 | 2 | 210 |
| 105 | 63 | 21 | 5 | 3 | 315 |
| 100 | 37 | 1 | 100 | 37 | 3700 |

- A property test over every pair 12 ≤ r < R ≤ 150 checks lobes = R / gcd, trips = r / gcd, teeth to close = lcm.
- The general symmetry rule (gcd of rate differences) must equal R / gcd for every single-gear pair in that range.

**Geometry**

- Closure: pen position at k = 0 and at k = teeth to close are bit-identical.
- No early closure: no k strictly between 0 and the closing count, at whole-tooth steps, returns the gear to its start position and orientation.
- Symmetry: for whole-tooth k, the pen point at k + r equals the point at k turned by r/R of a turn, within 1e-12 of the plate radius. That turn generates all R/g symmetries, and the check needs no nearest-point search, which adaptive sampling would break.

**Drag (Playwright)**

- Scripted pointer circles the plate 3 times clockwise, then 1 counterclockwise, with ±30 px random radial jitter (fixed seed): the gear's tooth position never differs by more than 1 tooth between consecutive trace points, and ends within 1 tooth of the pointer's angle.
- Two paths that pass within 10 px of the center (one straight through it), and one that leaves the canvas for 20 frames, all end with the drag still active and no jump.
- Starting a drag 30 px outside the rim works; 40 px outside does not.
- Arrow keys move exactly one tooth per press.

**URL and display**

- Round trip: every control combination encodes and decodes to the same state; unknown tokens are ignored.
- With `base12` set, lobes for (96, 36) read “8” and teeth to close read “200 \[288\]”; without it, “288”.

**Visual check:** a reviewer compares Instant renders of 6 catalog pairs against reference screenshots stored in the repo; any visible difference fails review.

## Roadmap, risks and open questions

Three stages, each gated on the one before. Stage 1, the MVP, is the single-gear toy. Stage 2 adds the analytical tooling and learning aids, built on the single-gear rules the MVP tests already verify. Stage 3 adds nested gears and outside rolling; lessons on nested chains wait until those rules pass tests.

&#91;embedded content: roadmap · 3 phases, 2 gates\]

**Stage 2: analytical tooling and learning aids, in outline.** Every panel reads the exact counts the MVP already computes.

- **Explained readouts:** each readout gets its one-line plain explanation. A factor view writes both tooth counts as primes (96 = 2⁵ × 3, 36 = 2² × 3²) and highlights the shared factor, 12.
- **Tooth clock:** two hands around the plate, one for the plate tooth the gear touches (k mod R) and one for the gear tooth touching it (k mod r). Both return to the top together at lcm(R, r) teeth; the plate hand laps r / g times (the trips) and the gear hand R / g times (the lobes).
- **Gear sweep:** hold the plate and step the gear through a range. A row of small patterns, each labelled with its lobes and trips, shows the gcd rule at a glance.
- **Predict, then draw:** the user predicts the lobes and trips before drawing; afterwards the app shows the gcd and why it sets both.
- **Lessons and challenges:** whole-number ratios, shared factors, then clean loops (r divides R). A challenge gives a target pattern and asks for a plate and gear that make it.
- **Export:** SVG and PNG, for handouts.

**Risks**

**Drag feel:** the most likely source of user complaints. Mitigation: the drag tests above, plus a hands-on check on a touchscreen and a trackpad before the MVP gate.

- **Huge closing counts:** coprime pairs such as 100 and 37 need 3700 teeth; nested chains can need far more. Mitigation: cap drawn segments at 20,000 with adaptive sampling, and show the exact count even when the drawing is simplified.
- **Nested-chain geometry:** arm lengths and rates for a ring gear inside a plate are easy to get subtly wrong. Mitigation: the closure and symmetry tests must pass before any nested UI ships.
- **Catalog accuracy:** tooth counts for a physical Spirograph set are not verified in this PRD.

**Open questions**

- [ ] Which tooth counts go in the built-in catalog? Use a physical set's counts if one is available; otherwise ship a neutral set (plates 96, 105, 120, 144; gears 24 to 84) and label it as such.
- [ ] Should backward dragging erase ahead of the gear by default, or keep the drawn line?
- [ ] Should gears rolling on the outside move into the MVP?
- [ ] Where will it be hosted, and does that host allow query strings or only a plain `#name`?
- [ ] Does the URL carry every layer or only the current one? "Share exactly what I see" needs every layer.
