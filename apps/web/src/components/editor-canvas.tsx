"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Props = {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  displayWidth: number;
  displayHeight: number;
  text: string;
  x: number;
  y: number;
  color: string;
  size: number;
  stroke: boolean;
  shadow: boolean;
  safeArea?: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
  onPositionChange?: (position: { x: number; y: number }) => void;
};

export function EditorCanvas(props: Props) {
  const [dragging, setDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });

  const scaleX = props.displayWidth / props.imageWidth;
  const scaleY = props.displayHeight / props.imageHeight;

  const displayTextX = Math.round(props.x * scaleX);
  const displayTextY = Math.round(props.y * scaleY);
  const displayTextSize = Math.max(16, Math.round(props.size * ((scaleX + scaleY) / 2)));

  const safeAreaStyle = useMemo(() => {
    if (!props.safeArea) {
      return null;
    }

    return {
      left: `${Math.round(props.safeArea.x * scaleX)}px`,
      top: `${Math.round(props.safeArea.y * scaleY)}px`,
      width: `${Math.round(props.safeArea.width * scaleX)}px`,
      height: `${Math.round(props.safeArea.height * scaleY)}px`
    };
  }, [props.safeArea, scaleX, scaleY]);

  useEffect(() => {
    if (!dragging) {
      return;
    }

    const onMove = (event: MouseEvent) => {
      if (!props.onPositionChange) {
        return;
      }

      const container = document.getElementById("editor-canvas-surface");
      if (!container) {
        return;
      }

      const rect = container.getBoundingClientRect();
      const nextDisplayX = event.clientX - rect.left - dragOffset.current.x;
      const nextDisplayY = event.clientY - rect.top - dragOffset.current.y;

      const nextImageX = Math.max(0, Math.round(nextDisplayX / scaleX));
      const nextImageY = Math.max(0, Math.round(nextDisplayY / scaleY));
      props.onPositionChange({ x: nextImageX, y: nextImageY });
    };

    const onUp = () => setDragging(false);

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, props, scaleX, scaleY]);

  return (
    <div className="rounded-xl border border-ink/15 bg-white p-3">
      <div
        id="editor-canvas-surface"
        className="relative overflow-hidden rounded-lg bg-cloud"
        style={{ width: `${props.displayWidth}px`, height: `${props.displayHeight}px` }}
      >
        <img src={props.imageUrl} alt="Editor preview" className="h-full w-full object-cover" draggable={false} />

        {safeAreaStyle ? (
          <div className="pointer-events-none absolute border-2 border-dashed border-amber/80 bg-amber/15" style={safeAreaStyle}>
            <span className="absolute left-1 top-1 rounded bg-amber px-1 text-[10px] font-semibold text-ink">Logo Safe Area</span>
          </div>
        ) : null}

        <div
          className="absolute cursor-move whitespace-pre-wrap font-extrabold leading-[0.95] select-none"
          style={{
            left: `${displayTextX}px`,
            top: `${displayTextY}px`,
            color: props.color,
            fontSize: `${displayTextSize}px`,
            fontFamily: "Impact, Arial Black, sans-serif",
            textShadow: props.shadow ? "2px 2px 6px rgba(0, 0, 0, 0.65)" : undefined,
            WebkitTextStroke: props.stroke ? "2px #000" : undefined
          }}
          onMouseDown={(event) => {
            dragOffset.current = { x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY };
            setDragging(true);
          }}
        >
          {props.text.toUpperCase()}
        </div>
      </div>
    </div>
  );
}
