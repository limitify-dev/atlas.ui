interface IPhoneFrameProps {
  src: string;
  alt: string;
  className?: string;
  /** Hints the browser to fetch this image eagerly/high-priority (e.g. for above-the-fold hero phones). */
  priority?: boolean;
}

/**
 * A realistic iPhone-style device frame wrapping a full-screen app
 * screenshot. Screenshots in /public/assets are already ~9:19.5 (iPhone)
 * aspect ratio, so the image fills the screen area edge-to-edge with no
 * meaningful crop.
 */
export default function IPhoneFrame({
  src,
  alt,
  className = "",
  priority = false,
}: IPhoneFrameProps) {
  return (
    <div className={`relative aspect-[1183/2560] w-full ${className}`}>
      {/* Bezel */}
      <div className="absolute inset-0 rounded-[1.5rem] bg-[#0B0D10] p-[3px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)] ring-1 ring-white/[0.08] sm:rounded-[1.8rem]">
        <div className="relative h-full w-full overflow-hidden rounded-[1.1rem] bg-black sm:rounded-[1.3rem]">
          <img
            src={src}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            className="h-full w-full object-cover object-top"
          />
        </div>
      </div>

      {/* Side buttons */}
      <div className="absolute -left-[2px] top-[14%] h-[4%] w-[3px] rounded-l-sm bg-[#1A1D22]" />
      <div className="absolute -left-[2px] top-[21%] h-[7%] w-[3px] rounded-l-sm bg-[#1A1D22]" />
      <div className="absolute -right-[2px] top-[18%] h-[9%] w-[3px] rounded-r-sm bg-[#1A1D22]" />
    </div>
  );
}
