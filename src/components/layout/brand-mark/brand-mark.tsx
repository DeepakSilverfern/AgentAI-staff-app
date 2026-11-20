/** Product mark: building outline on the primary (dark: gradient) tile. Same drawing as the app icon. */
export function BrandMark() {
  return (
    <span className="paint-mark grid h-mark w-mark flex-none place-items-center rounded-control" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 21V8l5-3v16M10 21V3l7 4v14M3 21h18" />
        <path d="M19.5 2.5l.6 1.3 1.4.6-1.4.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z" fill="#fff" />
      </svg>
    </span>
  );
}

export function Brand({ name, subtitle }: { name: string; subtitle?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <BrandMark />
      <div className="min-w-0">
        <b className="block font-display text-brand font-brand">{name}</b>
        {subtitle && <small className="block truncate text-caption text-muted">{subtitle}</small>}
      </div>
    </div>
  );
}
