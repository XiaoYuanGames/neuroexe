import { useEffect, useRef } from "react";

export function useParallax(enabled: boolean) {
  const card = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const surface = card.current;
    const portrait = art.current;
    const scrollArea = surface?.closest(".contents");
    if (!surface || !portrait || !enabled) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let pointer: PointerEvent | null = null;
    let dirty = true;
    const horizontal = { value: 0, speed: 0, target: 0 };
    const vertical = { ...horizontal };

    function schedule() {
      dirty = true;
      if (!frame && !motion.matches) frame = requestAnimationFrame(update);
    }

    function move(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      pointer = event;
      schedule();
    }

    function reset() {
      pointer = null;
      schedule();
    }

    function update(now: number) {
      frame = 0;
      if (dirty) {
        const rect = surface!.getBoundingClientRect();
        const clamp = (v: number) => Math.min(1, Math.max(-1, v));
        const center = rect.top + rect.height / 2;
        horizontal.target = pointer ? 6 * clamp((pointer.clientX - rect.left) * 2 / rect.width - 1) : 0;
        vertical.target = pointer ? 5 * clamp((pointer.clientY - center) * 2 / rect.height) : 0;
        vertical.target += 6 * clamp(1 - 2 * center / window.innerHeight);
        dirty = false;
      }

      // Exact critically damped spring step, independent of display refresh rate.
      const dt = Math.min((now - previous) / 1000, 0.04);
      previous = now;
      const decay = Math.exp(-18 * dt);
      let moving = false;
      for (const axis of [horizontal, vertical]) {
        const offset = axis.value - axis.target;
        const impulse = (axis.speed + 18 * offset) * dt;
        axis.value = axis.target + (offset + impulse) * decay;
        axis.speed = (axis.speed - 18 * impulse) * decay;
        if (Math.abs(offset) > 0.01 || Math.abs(axis.speed) > 0.1) moving = true;
      }
      portrait!.style.transform = `translate3d(${horizontal.value}px, ${vertical.value}px, 0)`;
      if (moving) frame = requestAnimationFrame(update);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      portrait!.style.removeProperty("transform");
      pointer = null;
    }

    surface.addEventListener("pointermove", move);
    surface.addEventListener("pointerleave", reset);
    surface.addEventListener("pointercancel", reset);
    scrollArea?.addEventListener("scroll", schedule, { passive: true });
    motion.addEventListener("change", stop);
    return () => {
      stop();
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerleave", reset);
      surface.removeEventListener("pointercancel", reset);
      scrollArea?.removeEventListener("scroll", schedule);
      motion.removeEventListener("change", stop);
    };
  }, [enabled]);

  return { card, art };
}
