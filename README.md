# Spirograph Calculator

A browser-based geared drawing instrument. Choose an internal plate and moving gear, change the pen radius, and press **Draw** or switch to **Drag**. The opening screen displays a completed 96/36 example. The teeth, mechanism and ink are drawn with Canvas 2D. TypeScript and Vite build a static site with locally bundled fonts and icons.

## Using the calculator

- The number between each pair of step buttons opens a catalog. The ± buttons change one tooth at a time. **Custom…** in the plate menu accepts any integer from 24 to 300. The catalog is a neutral set.
- The pen percentage opens ten presets. The slider covers every integer percentage from 10 to 95.
- Draw supports pause, resume, six speeds and Instant. Changing the geometry starts an empty active trace. New layer preserves the old geometry and advances the ink color. Clear removes all ink.
- In Drag mode, start anywhere inside the ring or within 32 CSS pixels of its edge. Reverse to erase, or enable **Keep ink when reversing**. With the canvas focused, arrow keys move one tooth.
- Select any measurement for its plain-language definition and calculation. Settings includes light mode and optional dozenal display. Share captures the current tooth, all layers, and settings in the URL fragment. A copied link reopens paused at the captured position.
- There are no accounts, analytics, cookies or application API requests. The production page fetches its static assets from its own origin.

## Inspecting a drawing

Open **Tooth clock** beside the progress bar. The long hand tracks the contact tooth on the plate. The short hand tracks the tooth on the moving gear. Scrub through one closing cycle, move a tooth at a time, or choose **Next lobe tip** to advance to the next full gear turn. **Use this position** moves the drawing to the selected tooth. Closing the clock leaves the drawing where you opened it.

Select **Shared factor** above the canvas to see the prime factors of both tooth counts. The highlighted terms are the factors they share, including repeated primes.

## Geometry

For plate R and gear r, let g = gcd(R,r). The mechanism closes after r/g trips, or lcm(R,r) teeth. The rotational order is R/g. The integer clock drives both the rolling gear and the pen. Floating-point arithmetic places the mechanism and the sampled ink on screen. A gear at 70% pen radius produces the curtate hypotrochoid dictated by these parameters.

## Development

Use Node 22 or later. Run `npm ci`, then `npm run dev`. `npm test` verifies the math, model and URL behavior. `npm run build` type-checks the application and creates `dist/client` plus the Sites server and hosting manifest. `npm run test:sites` verifies the packaged output. Run `npx playwright install chromium` and `npm run test:e2e` for browser acceptance tests and six reference images. The Playwright suite starts a server for the production output.

Vercel uses the Vite preset and settings in `vercel.json`. Source and tests are organized by responsibility under `src/` and `tests/`. The complete product brief is in `SPEC.md`.
