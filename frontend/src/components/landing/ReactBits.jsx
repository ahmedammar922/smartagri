import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * React Bits-style SplitText: animates words/spans upward with GSAP
 * either immediately on mount (hero) or on ScrollTrigger enter.
 */
export function SplitText({ children, className = '', delay = 0, onScroll = false }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const targets = el.querySelectorAll('[data-split-word]');
    if (!targets.length) return;

    const animConfig = {
      y: 0,
      opacity: 1,
      duration: 0.9,
      stagger: 0.055,
      delay,
      ease: 'power3.out',
    };

    if (onScroll) {
      animConfig.scrollTrigger = {
        trigger: el,
        start: 'top 86%',
        once: true,
      };
    }

    const tween = gsap.fromTo(targets, { y: 36, opacity: 0 }, animConfig);
    return () => tween.kill();
  }, [delay, onScroll]);

  return (
    <span ref={ref} className={className}>
      {children}
    </span>
  );
}

/**
 * React Bits-style CountUp: smoothly counts a number with GSAP when scrolled into view.
 */
export function CountUp({ to, decimals = 0, prefix = '', suffix = '', separator = ' ', duration = 1.6 }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(() => formatNum(to, decimals, separator));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(formatNum(to, decimals, separator));
      return;
    }

    const obj = { val: 0 };
    const tween = gsap.to(obj, {
      val: to,
      duration,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 88%',
        once: true,
      },
      onUpdate: () => setDisplay(formatNum(obj.val, decimals, separator)),
    });

    return () => tween.kill();
  }, [to, decimals, separator, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

function formatNum(n, decimals, separator) {
  const fixed = n.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const withSep = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return decPart !== undefined ? `${withSep}.${decPart}` : withSep;
}

/**
 * React Bits-style SpotlightCard: subtle cursor-tracking radial spotlight glow.
 */
export function SpotlightCard({
  children,
  className = '',
  spotlightColor = 'rgba(16, 185, 129, 0.14)',
}) {
  const cardRef = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0, opacity: 0 });

  const handleMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      opacity: 1,
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, opacity: 0 }))}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: pos.opacity,
          background: `radial-gradient(420px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 75%)`,
        }}
      />
      {children}
    </div>
  );
}

/**
 * React Bits-style Magnet: subtle magnetic pull toward the pointer on hover.
 */
export function Magnet({ children, strength = 0.25, className = '' }) {
  const ref = useRef(null);

  const handleMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    gsap.to(el, { x: dx, y: dy, duration: 0.35, ease: 'power3.out' });
  };

  const handleLeave = () => {
    const el = ref.current;
    if (!el) return;
    gsap.to(el, { x: 0, y: 0, duration: 0.55, ease: 'elastic.out(1, 0.45)' });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`inline-block ${className}`}
    >
      {children}
    </div>
  );
}
