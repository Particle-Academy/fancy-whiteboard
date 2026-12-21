import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import type { Point, Stroke } from "../../types";
import { DEFAULT_INK } from "../../board.colors";

export type DrawingProps = {
  strokes: Stroke[];
  onStrokeStart?: (stroke: Stroke) => void;
  onStrokePoint?: (id: string, point: Point) => void;
  onStrokeEnd?: (stroke: Stroke) => void;
  color?: string;
  size?: number;
  /** SVG canvas width. Optional — auto-measures the rendered element when omitted. */
  width?: number;
  /** SVG canvas height. Optional — auto-measures the rendered element when omitted. */
  height?: number;
  enabled?: boolean;
  className?: string;
  style?: CSSProperties;
};

/**
 * Drawing — freeform pen layer. Controlled: parent owns `strokes`.
 *
 * Coordinates are in screen pixels relative to the rendered SVG. By default
 * the component auto-measures itself with a ResizeObserver so width/height
 * always match the visible area, keeping user coords 1:1 with click position.
 *
 * Streams new strokes via the callbacks so apps can broadcast them as they
 * form (live multi-user pen view).
 */
export function Drawing({
  strokes,
  onStrokeStart,
  onStrokePoint,
  onStrokeEnd,
  color = DEFAULT_INK,
  size = 2,
  width,
  height,
  enabled = true,
  className,
  style,
}: DrawingProps) {
  const [active, setActive] = useState<Stroke | null>(null);
  const [measured, setMeasured] = useState({ w: width ?? 0, h: height ?? 0 });
  const ref = useRef<SVGSVGElement>(null);

  // Auto-measure rendered size so coords map 1:1 to clicks regardless of
  // CSS sizing. Skipped when caller supplied explicit width AND height.
  useEffect(() => {
    if (width != null && height != null) return;
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setMeasured({ w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height]);

  const w = width ?? measured.w;
  const h = height ?? measured.h;

  const localPoint = useCallback((e: React.PointerEvent | PointerEvent): Point => {
    const rect = ref.current?.getBoundingClientRect();
    return { x: e.clientX - (rect?.left ?? 0), y: e.clientY - (rect?.top ?? 0) };
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!enabled || e.button !== 0) return;
      e.preventDefault();
      const id = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const stroke: Stroke = { id, points: [localPoint(e)], color, size };
      setActive(stroke);
      onStrokeStart?.(stroke);
      const target = e.currentTarget;
      target.setPointerCapture(e.pointerId);
      const move = (ev: PointerEvent) => {
        const p = localPoint(ev);
        setActive((prev) => (prev ? { ...prev, points: [...prev.points, p] } : prev));
        onStrokePoint?.(id, p);
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        setActive((prev) => {
          if (prev) onStrokeEnd?.(prev);
          return null;
        });
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    },
    [enabled, color, size, localPoint, onStrokeStart, onStrokePoint, onStrokeEnd],
  );

  const all = active ? [...strokes, active] : strokes;

  return (
    <svg
      ref={ref}
      className={className}
      style={{
        pointerEvents: enabled ? "auto" : "none",
        // FILL THE CONTAINER BY CSS when no explicit size was given, and let the
        // ResizeObserver read the result. Without this the component could not
        // bootstrap: `measured` starts at 0, so no width attribute was rendered,
        // so the <svg> fell back to the browser default of 300x150, so the
        // effect measured 300x150 -- its own fallback -- and pinned itself
        // there. It was measuring itself before anything had given it a size.
        //
        // Before `...style`, so a caller sizing it themselves still wins.
        ...(width == null && height == null ? { width: "100%", height: "100%" } : null),
        ...style,
      }}
      // Only as ATTRIBUTES when the caller asked for them. Deriving these from
      // the measurement is what froze the element at its own default.
      width={width ?? undefined}
      height={height ?? undefined}
      onPointerDown={onPointerDown}
    >
      {/* Transparent hit-target so empty SVG area catches pointer events. */}
      {enabled && w > 0 && h > 0 && (
        <rect x={0} y={0} width={w} height={h} fill="transparent" />
      )}
      {all.map((s) => (
        <path
          key={s.id}
          d={toPath(s.points)}
          fill="none"
          stroke={s.color ?? DEFAULT_INK}
          strokeWidth={s.size ?? 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

function toPath(points: Point[]): string {
  if (!points.length) return "";
  return points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
}
