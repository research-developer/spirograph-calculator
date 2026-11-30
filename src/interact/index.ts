import { TAU } from "../geometry";
import type { Speed } from "../model";

export function dragController(
  canvas: HTMLCanvasElement,
  source: {
    active: () => boolean;
    view: () => { x: number; y: number; radius: number };
    plate: () => number;
    tooth: () => number;
    step: (k: number) => void;
    render: () => void;
    begin: () => void;
    finish: () => void;
  },
) {
  let pointer: number | null = null,
    previous: number | null = null,
    target = 0,
    frame = 0;
  const relative = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect(),
      v = source.view();
    const x = e.clientX - box.left - v.x,
      y = e.clientY - box.top - v.y;
    return { angle: Math.atan2(y, x), distance: Math.hypot(x, y) };
  };
  function render() {
    frame = 0;
    source.render();
  }
  function track(e: PointerEvent) {
    const p = relative(e);
    if (p.distance < 12) {
      previous = null;
      return;
    }
    if (previous !== null) {
      let delta = p.angle - previous;
      if (delta > Math.PI) delta -= TAU;
      if (delta <= -Math.PI) delta += TAU;
      target += (delta * source.plate()) / TAU;
      // Shared URLs accept any safe integer, including either numeric limit.
      target = Math.max(
        Number.MIN_SAFE_INTEGER,
        Math.min(Number.MAX_SAFE_INTEGER, target),
      );
      const next = Math.round(target);
      let tooth = source.tooth();
      if (tooth !== next) {
        const direction = Math.sign(next - tooth);
        while (tooth !== next) {
          tooth += direction;
          source.step(tooth);
        }
        if (!frame) frame = requestAnimationFrame(render);
      }
    }
    previous = p.angle;
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (pointer !== null || !source.active() || e.button !== 0) return;
    const p = relative(e);
    if (p.distance > source.view().radius + 32) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    canvas.dataset.dragging = "true";
    source.begin();
    target = source.tooth();
    previous = p.distance < 12 ? null : p.angle;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (pointer !== e.pointerId) return;
    // Preserve reversals and dead-zone crossings reported between two paints.
    const samples = e.getCoalescedEvents?.() ?? [];
    for (const sample of samples) track(sample);
    track(e);
  });
  function stop() {
    if (pointer === null) return;
    const id = pointer;
    pointer = null;
    previous = null;
    if (frame) {
      cancelAnimationFrame(frame);
      render();
    }
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    canvas.dataset.dragging = "false";
    source.finish();
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(event, (e) => {
      const sample = e as PointerEvent;
      if (sample.pointerId !== pointer) return;
      if (event === "pointerup") track(sample);
      stop();
    });
  canvas.addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown"].includes(e.key))
      return;
    e.preventDefault();
    stop();
    source.begin();
    const step = ["ArrowRight", "ArrowUp"].includes(e.key) ? 1 : -1;
    const next = source.tooth() + step;
    if (Number.isSafeInteger(next)) source.step(next);
    source.render();
    source.finish();
  });
  return stop;
}
export function animation(onStep: (tooth: number) => void, onDone: () => void) {
  let id = 0;
  function stop() {
    cancelAnimationFrame(id);
    id = 0;
  }
  function play(start: number, total: number, speed: Speed) {
    stop();
    if (speed === "instant") {
      onStep(total);
      onDone();
      return;
    }
    let last: number | null = null,
      fraction = 0,
      k = start;
    const rate = 48 * Number(speed);
    function frame(time: number) {
      if (last !== null) fraction += (Math.min(time - last, 100) * rate) / 1000;
      last = time;
      const delta = Math.floor(fraction);
      fraction -= delta;
      if (delta) {
        k = Math.min(total, k + delta);
        onStep(k);
      }
      if (k >= total) {
        stop();
        onDone();
      } else id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
  }
  return { play, stop };
}
