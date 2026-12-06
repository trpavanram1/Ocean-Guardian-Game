import { useEffect, useRef } from 'react';

/** Small animated canvas that draws one character / item with the game's own artwork. */
export default function Sprite({ draw, size = 42, box = 84, animate = true, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = box * dpr;
    canvas.height = box * dpr;
    let raf;
    const start = performance.now();
    const frame = (now) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, box, box);
      draw(ctx, box / 2, box / 2, size, (now - start) / 1000);
      if (animate) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [draw, size, box, animate]);
  return <canvas ref={ref} className="sprite" style={{ width: box, height: box }} role="img" aria-label={label} />;
}
