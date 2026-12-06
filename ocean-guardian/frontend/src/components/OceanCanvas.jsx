import { useEffect, useRef } from 'react';
import { HEIGHT, setWidth } from '../game/config.js';
import * as config from '../game/config.js';
import { drawBackground, newBubble } from '../game/draw.js';
import { update, render } from '../game/engine.js';

/**
 * Full-screen ocean canvas.
 * The world is always 750 units tall; its width follows the screen's shape,
 * so the ocean (and the play area) fills the entire display.
 */
export default function OceanCanvas({ runRef, screenRef, keysRef, events }) {
  const canvasRef = useRef(null);
  const eventsRef = useRef(events);
  eventsRef.current = events;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let scale = 1;
    let particles = [];

    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      setWidth((HEIGHT * w) / h);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      scale = (h / HEIGHT) * dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const want = Math.round(config.WIDTH / 7);
      while (particles.length < want) particles.push(newBubble(config.WIDTH, HEIGHT));
      particles.length = want;
      const run = runRef.current;
      if (run) run.x = Math.max(run.size * 0.4, Math.min(config.WIDTH - run.size * 0.4, run.x));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let last = performance.now();
    let t = 0;
    let raf;
    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      const screen = screenRef.current;
      const run = runRef.current;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const animateBg = screen !== 'gameover' && screen !== 'results';
      drawBackground(ctx, config.WIDTH, HEIGHT, particles, animateBg ? dt : 0);

      if (run && ['countdown', 'playing', 'gameover', 'results'].includes(screen)) {
        if (screen === 'playing') update(run, dt, keysRef.current, eventsRef.current);
        render(ctx, run, t);
        if (screen === 'playing') eventsRef.current.onTick?.(run);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [runRef, screenRef, keysRef]);

  return <canvas ref={canvasRef} className="ocean-canvas" aria-label="Ocean play area" />;
}
