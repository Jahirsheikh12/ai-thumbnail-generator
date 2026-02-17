"use client";

type Props = {
  imageUrl: string;
  width: number;
  height: number;
  text: string;
  x: number;
  y: number;
  color: string;
  size: number;
  stroke: boolean;
  shadow: boolean;
};

export function EditorCanvas(props: Props) {
  const boxStyle = {
    width: `${props.width}px`,
    height: `${props.height}px`
  };

  return (
    <div className="rounded-xl border border-ink/15 bg-white p-3">
      <div className="relative overflow-hidden rounded-lg" style={boxStyle}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={props.imageUrl} alt="Editor preview" className="h-full w-full object-cover" />
        <div
          className="absolute whitespace-pre-wrap font-extrabold leading-[0.95]"
          style={{
            left: `${props.x}px`,
            top: `${props.y}px`,
            color: props.color,
            fontSize: `${props.size}px`,
            textShadow: props.shadow ? "2px 2px 6px rgba(0, 0, 0, 0.65)" : undefined,
            WebkitTextStroke: props.stroke ? "2px #000" : undefined
          }}
        >
          {props.text}
        </div>
      </div>
    </div>
  );
}
