import type { ReactNode } from "react";

export default function SketchCard({
  title,
  titleColor,
  children,
  className = "",
}: {
  title?: string;
  titleColor?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl p-4 sm:p-5 ${className}`}>
      {title ? (
        <h3
          className="atlas-font mb-4 text-md font-black tracking-tight"
          style={{ color: titleColor ?? "#1A1020" }}
        >
          {title}
        </h3>
      ) : null}
      {children}
    </section>
  );
}
