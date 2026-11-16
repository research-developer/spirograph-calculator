# Spirograph Calculator PRD

Nov 16, 2026 · @Preston Temple

## Executive summary

Build a browser toy that works like a physical Spirograph: pick a base plate, pick a gear and a pen hole, then either watch the pattern draw itself or drag the gear around the plate by hand. Every count it reports (lobes, trips around the plate, when the pattern closes) comes from exact integer arithmetic on tooth counts.

**Problem.** Spirograph patterns are a hands-on way into ratios, greatest common divisors and rotational symmetry, but the physical toy hides the math and online versions mostly draw curves without explaining them.

**Solution.** A minimal, friendly web app whose gears behave like real toothed gears, with a robust drag mode and plain-language readouts. Later phases add nested gears (a gear inside a ring gear that itself rolls inside the plate) and a learning mode.

**Success criteria (MVP)**

- For every plate and gear pair in the built-in catalog, the reported lobe count and number of trips match the gcd rule in unit tests, 100% of cases.
- An auto-drawn pattern closes exactly: the final pen point equals the first within 1e-9 of the plate radius.
- In drag mode, a scripted test circling 3 times with ±30 px jitter, a pass within 10 px of the center, and a pointer leaving the canvas never moves the gear more than 1 tooth between consecutive frames and never loses the drag.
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

The pen hole changes the shape of each lobe, never these counts. A gear rolling on the outside of a wheel (convex on convex) uses R + r in place of R − r and the opposite sign in the second term; the counts follow the same rule.

**Nested gears (v1.1).** A chain is: base plate → ring gear (outer teeth rolling inside the plate, inner teeth forming a smaller plate) → gear inside that ring → pen. Model every stage as one rotating arm, so the pen is a sum of rotating vectors:

```latex
z(k) = \sum_{j} a_j \, e^{\,i\,2\pi\,\omega_j k}
```

Each rate ω\_j is a fraction built from tooth counts and each a\_j is a fixed arm length. Two exact rules follow, both to be verified by tests:

- **Closing:** the pattern closes after L teeth, where L is the least common multiple of the denominators of all ω\_j in lowest terms.
- **Symmetry:** scale all rates by L to integers n\_j. The pattern's rotational symmetry order is the gcd of the differences n\_j − n\_1. For a single gear this reproduces R / g.

What is useful from nesting: closing time grows as an lcm of several ratios, so small tooth changes can turn a pattern of a few dozen lobes into one of hundreds; the symmetry rule predicts this before drawing. Whether nested patterns read as clearly to learners as single-gear ones is an open question for v1.1 testing.

## User experience

The MVP screen is one canvas with a slim control panel: plate, gear, pen hole, mode, Draw, Clear. Nothing else is visible until the learning mode in v2.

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
   - Readouts: lobes, trips around the plate, teeth to close, and the shared factor gcd(R, r), each with a one-line plain explanation.
   - The numbers update the moment plate or gear changes, before drawing.
6. As a user, I want to layer patterns and pick colors so that I can make a picture.
   - Clear removes all traces; New layer keeps earlier traces and starts a new color.
   - At least 8 pen colors, readable in light and dark themes.
7. As a user, I want to share exactly what I see so that someone else can open the same pattern.
   - Every setting lives in the page URL and restores on load (Technical specifications says how).

**Non-goals for the MVP**

- Nested gears, gears rolling on the outside, non-circular gears (planned later, see Roadmap).
- Physics simulation, friction or slipping.
- Accounts, saving to a server, or any backend.
- Export to SVG or PNG (v1.1).
- 3D views or the torus models from the Zeta Torus page.

## Technical specifications

TypeScript + Vite, vanilla DOM and Canvas 2D, no UI framework. Exact counts come from an integer core; floats are used only to place pixels.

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

- `Chain = { stages: Stage[], pen: { d: Fraction } }`, where each `Stage = { teethOuter: number, teethInner?: number, side: 'inside' | 'outside' }`. The MVP uses one stage with side 'inside'; v1.1 adds more stages and 'outside' without changing the type.
- Rates are `Fraction { num: bigint, den: bigint }`, always reduced. Tooth counts are plain integers in \[12, 300\].
- Derived values (lobes, trips, teeth to close) are computed once per state change in `math/` and cached.

**Drag controller** (the most failure-prone part)

1. On pointerdown inside the hit zone, call `setPointerCapture`; set canvas `touch-action: none`.
2. Each move: angle = atan2 of pointer minus plate center; delta = previous-to-current difference wrapped to (−π, π\]; accumulate into an unbounded total angle.
3. Gear position k = total angle × R / 2π (float). Clamp per-frame change to 2 teeth to absorb pointer spikes.
4. Skip updates when the pointer is within 12 px of the center; keep the last total.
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

- Closure: pen position at k = 0 and at k = teeth to close agree within 1e-9 of the plate radius.
- No early closure: no k strictly between 0 and the closing count, at whole-tooth steps, returns the gear to its start position and orientation.
- Symmetry: rotating the sampled curve by 360° / lobes maps it onto itself within 1e-6 (nearest-point check).

**Drag (Playwright)**

- Scripted pointer circles the plate 3 times clockwise, then 1 counterclockwise, with ±30 px random radial jitter (fixed seed): the gear's tooth position never changes by more than 1 tooth between frames.
- A path that crosses within 10 px of the center, and one that leaves the canvas for 20 frames, both end with the drag still active and no jump.
- Starting a drag 30 px outside the rim works; 40 px outside does not.
- Arrow keys move exactly one tooth per press.

**URL and display**

- Round trip: every control combination encodes and decodes to the same state; unknown tokens are ignored.
- With `base12` set, lobes for (96, 36) read “8” and teeth to close read “200 \[288\]”; without it, “288”.

**Visual check:** a reviewer compares Instant renders of 6 catalog pairs against reference screenshots stored in the repo; any visible difference fails review.

## Roadmap, risks and open questions

Ship the single-gear MVP first; nested gears start only once every MVP test passes, and the learning mode builds on verified nesting rules.

&#91;embedded content: roadmap · 3 phases, 2 gates\]

**v2.0 learning mode, in outline:** before drawing, the app asks the user to predict the lobe count and trips; after drawing it shows the gcd and why it decides both. Lessons run in order: whole-number ratios, shared factors, clean loops (r divides R), then nested chains. A challenge mode gives a target pattern and asks for a plate and gear that make it.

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
