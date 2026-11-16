# Spirograph Calculator design verification

**Final result: passed**

The selected visual target was the second mockup, the dark instrument with the left control rail. The default desktop state is a finished 96/36 pattern, 70% pen position, mint ink and decimal readouts.

## Comparison

The source was `../generated_images/exec-bafbf9f7-0b39-4d24-8812-a074c452e201.png` (1487 × 1058). The production build was captured in Chromium at the same CSS viewport and 1× pixel density in `/tmp/spiro-qa/desktop.png`. Full-page and focused comparisons of the controls and top row were made at matching scales. The working phone layout was inspected at 390 × 844. The temporary comparison files were `/tmp/spiro-qa/full.jpg`, `control.jpg`, and `header.jpg`. The six versioned instant-render images live in `tests/e2e/references/`.

The first desktop comparison found the control rail noticeably compressed toward the top. Increasing the spacing between the tooth selectors, ink and mode controls and adding the separator between plate and gear brought the controls back into the target's vertical rhythm. The second full-page and rail comparisons verified the change. Phones keep the plot above the controls. Long dozenal counts use a two-row header on narrow screens.

Geist and IBM Plex Mono distinguish primary counts, field labels and toothed progress. The reviewed screens keep the dark-blue grid, translucent gear, mint ink and periwinkle action button. Standard icons and the selected wave mark remain legible at both sizes. Each number opens its plain-language explanation. The gear diameter, pen offset and ink shape follow the equations in the specification, so the eight-lobed curve is visibly different from the illustrated design mockup. The tooth profile is schematic.

## Acceptance evidence

- Production TypeScript check and Vite build passed. Thirteen Vitest cases passed, including every valid gear pair from 12 through 150 teeth and all built-in combinations.
- Eleven Playwright tests passed against the built application. These cover the seeded three-turn drag, reversal, center hold and resume, twenty frames outside the canvas, rim hit tolerance, single-tooth keyboard control, animation, layers, resize, URL restoration, both themes, dozenal readouts and six exact-image regressions.
- A full 9,960-tooth draw with a 120-tooth plate and 83-tooth gear hit the 20,000-segment cap. At 1280 × 800 and 8×, the final headless Chromium run averaged 59.7 fps over 25.95 seconds. Median frame time was 16.7 ms and the 95th percentile was 16.8 ms. The reference laptop, physical trackpad and touchscreen were unavailable for hands-on verification.
- The public production page loaded at https://spirograph-calculator.vercel.app/. The live browser showed the expected four measurements and completed a Clear → Instant → Draw cycle at 288 / 288. The production browser logged no app-origin errors. The local cloud-preview relay returned an upstream connection error, so live visual verification used the production site. The local Playwright tests and captures used the production build.
- The six screenshots establish the initial regression baseline. No independently supplied reference screenshots were included with the specification.

**Implementation checklist** — desktop, phone, light/dark controls, exact readouts, pointer capture, browser state restoration and production smoke test completed.
