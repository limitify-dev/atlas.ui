import SketchCard from "@/components/admin/dashboard/SketchCard";
import { UsersRound } from "lucide-react";

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function arcPoint(cx: number, cy: number, r: number, deg: number) {
  return {
    x: cx + r * Math.cos(toRad(deg)),
    y: cy + r * Math.sin(toRad(deg)),
  };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, sweepDeg: number) {
  const start = arcPoint(cx, cy, r, startDeg);
  const end   = arcPoint(cx, cy, r, startDeg + sweepDeg);
  const large = sweepDeg > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y}`;
}

export default function StudentsSketch({
  className = "",
}: {
  className?: string;
}) {
  const male   = 55;
  const female = 45;

  const cx = 105;
  const cy = 105;
  const r  = 70;
  const sw = 18; // ring stroke width

  // Single gap at the top (−90°). Male and female meet seamlessly at the bottom.
  const gap      = 20; // degrees
  const halfGap  = gap / 2;

  const maleStart  = -90 + halfGap;          // just clockwise of top gap
  const maleSweep  = (360 - gap) * (male / 100);
  const femStart   = maleStart + maleSweep;  // no gap between segments at bottom
  const femSweep   = (360 - gap) * (female / 100);
  const femEnd     = femStart + femSweep;    // should land just before top gap

  // Dots sit flush at each gap edge — same r as sw/2 so they merge into the arc end
  const dotMale = arcPoint(cx, cy, r, maleStart); // blue dot, gap's right edge
  const dotFem  = arcPoint(cx, cy, r, femEnd);    // yellow dot, gap's left edge

  return (
    <SketchCard
      title="Students"
      className={`min-h-72.5 bg-[#ffffff] border border-[#427AB5]/20 shadow-[0_1px_3px_rgba(66,122,181,0.1)] ${className}`}
    >
      <div className="flex items-center justify-center py-2">
        <div className="relative" style={{ width: 210, height: 210 }}>
          <svg
            width="210"
            height="210"
            viewBox="0 0 210 210"
            aria-label="Students gender ratio"
          >
            {/* Track — full ring background */}
            <circle
              cx={cx} cy={cy} r={r}
              fill="none"
              stroke="#EEF2F7"
              strokeWidth={sw}
            />

            {/* Male arc */}
            <path
              d={arcPath(cx, cy, r, maleStart, maleSweep)}
              fill="none"
              stroke="#406AAF"
              strokeWidth={sw}
              strokeLinecap="butt"
            />

            {/* Female arc */}
            <path
              d={arcPath(cx, cy, r, femStart, femSweep)}
              fill="none"
              stroke="#F7DD7D"
              strokeWidth={sw}
              strokeLinecap="butt"
            />

            {/* Gap-edge dots — radius matches sw/2 so they sit flush on the arc */}
            <circle cx={dotMale.x} cy={dotMale.y} r={sw / 2} fill="#406AAF" />
            <circle cx={dotFem.x}  cy={dotFem.y}  r={sw / 2} fill="#F7DD7D" />
          </svg>

          {/* Center icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-[72px] w-[72px] rounded-full bg-white shadow-[0_3px_12px_rgba(64,106,175,0.18)] ring-1 ring-[#406AAF]/10 flex items-center justify-center">
              <div className="flex h-[56px] w-[56px] items-center justify-center rounded-full bg-[#FFE8BE] text-[#406AAF]">
                <UsersRound size={24} strokeWidth={2.1} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <div className="h-2.5 w-2.5 rounded-full bg-[#406AAF]" />
            <p className="body-font text-xs text-zinc-500">Male</p>
          </div>
          <p className="atlas-font text-xl font-black text-[#1A1020]">{male}%</p>
        </div>
        <div className="rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <div className="h-2.5 w-2.5 rounded-full bg-[#F7DD7D]" />
            <p className="body-font text-xs text-zinc-500">Female</p>
          </div>
          <p className="atlas-font text-xl font-black text-[#1A1020]">{female}%</p>
        </div>
      </div>
    </SketchCard>
  );
}
