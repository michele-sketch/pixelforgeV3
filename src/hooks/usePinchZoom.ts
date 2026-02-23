import { useRef, useEffect, useState, useCallback } from "react";

export function usePinchZoom(minScale = 1, maxScale = 5) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const initialDistance = useRef<number | null>(null);
  const initialScale = useRef(1);
  const lastTouch = useRef<{ x: number; y: number } | null>(null);
  const isDragging = useRef(false);
  const lastMouse = useRef<{ x: number; y: number } | null>(null);

  const reset = useCallback(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  }, []);

  const zoomIn = useCallback(() => {
    setScale((prev) => {
      const next = Math.min(maxScale, prev + 0.3);
      return next;
    });
  }, [maxScale]);

  const zoomOut = useCallback(() => {
    setScale((prev) => {
      const next = Math.max(minScale, prev - 0.3);
      if (next <= 1) setTranslate({ x: 0, y: 0 });
      return next;
    });
  }, [minScale]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // --- Touch (pinch) ---
    const getDistance = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        initialDistance.current = getDistance(e.touches[0], e.touches[1]);
        initialScale.current = scale;
      } else if (e.touches.length === 1 && scale > 1) {
        lastTouch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && initialDistance.current !== null) {
        e.preventDefault();
        const dist = getDistance(e.touches[0], e.touches[1]);
        const newScale = Math.min(maxScale, Math.max(minScale, initialScale.current * (dist / initialDistance.current)));
        setScale(newScale);
        if (newScale <= 1) setTranslate({ x: 0, y: 0 });
      } else if (e.touches.length === 1 && scale > 1 && lastTouch.current) {
        e.preventDefault();
        const dx = e.touches[0].clientX - lastTouch.current.x;
        const dy = e.touches[0].clientY - lastTouch.current.y;
        lastTouch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        setTranslate((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) initialDistance.current = null;
      if (e.touches.length === 0) lastTouch.current = null;
    };

    // --- Mouse wheel zoom ---
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      setScale((prev) => {
        const next = Math.min(maxScale, Math.max(minScale, prev + delta));
        if (next <= 1) setTranslate({ x: 0, y: 0 });
        return next;
      });
    };

    // --- Mouse drag when zoomed ---
    const onMouseDown = (e: MouseEvent) => {
      if (scale > 1) {
        isDragging.current = true;
        lastMouse.current = { x: e.clientX, y: e.clientY };
        el.style.cursor = "grabbing";
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (isDragging.current && lastMouse.current) {
        const dx = e.clientX - lastMouse.current.x;
        const dy = e.clientY - lastMouse.current.y;
        lastMouse.current = { x: e.clientX, y: e.clientY };
        setTranslate((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      }
    };

    const onMouseUp = () => {
      isDragging.current = false;
      lastMouse.current = null;
      if (el) el.style.cursor = scale > 1 ? "grab" : "";
    };

    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [scale, minScale, maxScale]);

  const style: React.CSSProperties = {
    transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
    transformOrigin: "center center",
    transition: scale === 1 ? "transform 0.2s ease" : "none",
    touchAction: scale > 1 ? "none" : "pan-y",
    cursor: scale > 1 ? "grab" : "default",
  };

  return { containerRef, style, scale, reset, zoomIn, zoomOut };
}
