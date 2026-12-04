import { useEffect, useRef, useState } from "react";
import { easeOut, FMT } from "../../lib/logic.ts";

export function useReducedMotion() {
  const [rm, setRm] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia &&
      matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setRm(mq.matches);
    mq.addEventListener
      ? mq.addEventListener("change", on)
      : mq.addListener(on);
    return () => {
      mq.removeEventListener
        ? mq.removeEventListener("change", on)
        : mq.removeListener(on);
    };
  }, []);
  return rm;
}

// Animated number that tweens IN PLACE from its previous value whenever
// `value` changes (range switches, mode toggles) and counts up from 0 only
// on first mount. It never blanks and never replays an entrance.
export function AnimatedNumber({
  value,
  fmt = "int",
  className,
  style,
  delay = 0,
}) {
  const rm = useReducedMotion();
  const prevRef = useRef(null);
  const rafRef = useRef(0);
  const [display, setDisplay] = useState(() => (rm ? value : 0));
  useEffect(() => {
    const format = FMT[fmt] || FMT.int;
    if (rm) {
      prevRef.current = value;
      setDisplay(value);
      return;
    }
    const from = prevRef.current == null ? 0 : prevRef.current;
    prevRef.current = value;
    if (from === value) {
      setDisplay(value);
      return;
    }
    const dur = prevRef.current != null && from !== 0 ? 650 : 900;
    let t0 = null;
    cancelAnimationFrame(rafRef.current);
    const step = (now) => {
      if (t0 == null) t0 = now + delay;
      const p = Math.min(1, Math.max(0, (now - t0) / dur));
      setDisplay(from + (value - from) * easeOut(p));
      if (p < 1) rafRef.current = requestAnimationFrame(step);
      else setDisplay(value);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, fmt, rm]);
  const format = FMT[fmt] || FMT.int;
  return (
    <span className={className} style={style}>
      {format(display)}
    </span>
  );
}

// Returns a number that tweens in place from its previous value on change.
export function useAnimatedValue(value, dur = 650) {
  const rm = useReducedMotion();
  const prevRef = useRef(null);
  const rafRef = useRef(0);
  const [display, setDisplay] = useState(() => (rm ? value : 0));
  useEffect(() => {
    if (rm) {
      prevRef.current = value;
      setDisplay(value);
      return;
    }
    const from = prevRef.current == null ? 0 : prevRef.current;
    prevRef.current = value;
    if (from === value) {
      setDisplay(value);
      return;
    }
    let t0 = null;
    cancelAnimationFrame(rafRef.current);
    const step = (now) => {
      if (t0 == null) t0 = now;
      const p = Math.min(1, (now - t0) / dur);
      setDisplay(from + (value - from) * easeOut(p));
      if (p < 1) rafRef.current = requestAnimationFrame(step);
      else setDisplay(value);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, rm, dur]);
  return display;
}

// Bar whose width tweens from the previous width on updates (CSS transition)
// and grows from 0 only on first mount.
export function AnimatedBar({
  pct,
  barClass = "",
  fillClass = "",
  style,
  tick = false,
}) {
  const rm = useReducedMotion();
  const [w, setW] = useState(rm ? pct : 0);
  const mounted = useRef(false);
  useEffect(() => {
    if (rm) {
      setW(pct);
      return;
    }
    if (!mounted.current) {
      mounted.current = true;
      const r1 = requestAnimationFrame(() =>
        requestAnimationFrame(() => setW(pct)),
      );
      return () => cancelAnimationFrame(r1);
    }
    setW(pct);
  }, [pct, rm]);
  return (
    <div className={`bar ${barClass}`} style={style}>
      <i className={fillClass} style={{ width: `${w}%` }} />
      {tick && <span className="tick" />}
    </div>
  );
}

// Ring/donut arc that tweens via CSS stroke-dasharray transition.
export function AnimatedRing({
  pct,
  total,
  r,
  cx,
  cy,
  stroke,
  strokeWidth = 6,
  className = "ringfg",
}) {
  const rm = useReducedMotion();
  const [dash, setDash] = useState(rm ? pct : 0);
  const mounted = useRef(false);
  useEffect(() => {
    if (rm) {
      setDash(pct);
      return;
    }
    if (!mounted.current) {
      mounted.current = true;
      const r1 = requestAnimationFrame(() =>
        requestAnimationFrame(() => setDash(pct)),
      );
      return () => cancelAnimationFrame(r1);
    }
    setDash(pct);
  }, [pct, rm]);
  return (
    <circle
      className={className}
      cx={cx}
      cy={cy}
      r={r}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeDasharray={`${dash} ${total}`}
      transform={`rotate(-90 ${cx} ${cy})`}
    />
  );
}
