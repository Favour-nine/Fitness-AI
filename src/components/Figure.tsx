import { useEffect, useRef, useState } from 'react';
import { figureMarkup, hasFigure } from '../figures/render';

const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let counter = 0;

/**
 * Animated exercise illustration. Draws straight into the SVG each frame (no React re-render),
 * only while on screen. Tap to pause. Shows the end pose when the user prefers reduced motion.
 */
export function Figure({ fig, label }: { fig?: string; label: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [paused, setPaused] = useState(false);
  const offset = useRef((counter++ % 7) * 0.37);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || !fig || !hasFigure(fig)) return;
    if (reduceMotion()) { svg.innerHTML = figureMarkup(fig, null); return; }
    svg.innerHTML = figureMarkup(fig, offset.current);
    if (paused) return;
    let raf = 0, last = 0, visible = true;
    const loop = (ts: number) => {
      if (visible && ts - last > 33) { last = ts; svg.innerHTML = figureMarkup(fig, ts / 1000 + offset.current); }
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(svg);
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [fig, paused]);

  if (!fig || !hasFigure(fig)) return null;
  return (
    <svg
      ref={ref}
      className="fig"
      viewBox="0 0 200 150"
      role="img"
      aria-label={`Animated illustration: ${label}${paused ? ' (paused)' : ''}`}
      onClick={() => setPaused((p) => !p)}
    />
  );
}
