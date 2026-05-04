interface Props {
  fill: string;
  bg?: string;
  flip?: boolean;
  height?: number;
}

export default function WaveDivider({ fill, bg = "transparent", flip = false, height = 110 }: Props) {
  return (
    <div style={{ background: bg, lineHeight: 0, overflow: "hidden", marginBottom: -1 }}>
      <svg
        viewBox="0 0 1440 110"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          display: "block",
          width: "100%",
          height,
          transform: flip ? "scaleX(-1)" : undefined,
        }}
        preserveAspectRatio="none"
      >
        <path
          d="M0,55 C180,110 360,0 720,55 C1080,110 1260,0 1440,55 L1440,110 L0,110 Z"
          fill={fill}
        />
      </svg>
    </div>
  );
}
