/**
 * Reusable loading skeletons for data lists.
 *
 * Clean, theme-consistent shimmer placeholders that mirror the shape of the
 * content they stand in for — a table skeleton for tabular lists and a stacked
 * card skeleton for card/row lists. Prefer these over ad-hoc spinners so every
 * list page loads the same way.
 */

/** A single shimmer bar. Size it with utility classes via `className`. */
export function Skeleton({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`animate-pulse rounded bg-zinc-100 ${className}`}
      style={style}
    />
  );
}

/**
 * Table-shaped loading placeholder. Drop it in place of a `<table>` while its
 * rows are loading. Widths are lightly staggered so it reads as real content.
 */
export function TableSkeleton({
  columns = 5,
  rows = 6,
  minWidth = "720px",
  className = "",
}: {
  columns?: number;
  rows?: number;
  minWidth?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={`overflow-x-auto ${className}`}
    >
      <span className="sr-only">Loading…</span>
      <table className="w-full body-font text-sm" style={{ minWidth }}>
        <thead>
          <tr className="text-left">
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i} className="px-4 py-3">
                <Skeleton className="h-3 w-14" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r} className="border-t border-zinc-100">
              {Array.from({ length: columns }).map((_, c) => (
                <td key={c} className="px-4 py-3.5">
                  <Skeleton
                    className="h-3.5"
                    // First column narrow (checkbox/avatar); the rest are
                    // lightly staggered so the block doesn't look uniform.
                    style={{ width: c === 0 ? "1.25rem" : `${55 + ((r + c) % 4) * 12}%` }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Skeleton table rows only (no surrounding `<table>`). Use inside an existing
 * `<tbody>` where the header/table markup already exists — e.g. replacing a
 * single "Loading…" `<tr>`.
 */
export function TableSkeletonRows({
  columns = 5,
  rows = 6,
}: {
  columns?: number;
  rows?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-t border-zinc-100" aria-hidden="true">
          {Array.from({ length: columns }).map((_, c) => (
            <td key={c} className="px-4 py-3.5">
              <Skeleton
                className="h-3.5"
                style={{ width: c === 0 ? "1.25rem" : `${55 + ((r + c) % 4) * 12}%` }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/**
 * Card/row list loading placeholder — an avatar circle plus two text lines per
 * row. Use for lists rendered as stacked cards rather than a table.
 */
export function ListSkeleton({
  rows = 5,
  showAvatar = true,
  className = "",
}: {
  rows?: number;
  showAvatar?: boolean;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={`space-y-3 ${className}`}
    >
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 rounded-xl border border-zinc-200/70 bg-white p-4"
        >
          {showAvatar && (
            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          )}
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}
