export interface MissingEvidenceBoxProps {
  title: string;
  /** Exactly what the backend returned; never worked out on the device. */
  items: string[];
}

/** The Work Order agent's "missing before you can finish" list (mockup staffTask evidence check). */
export function MissingEvidenceBox({ title, items }: MissingEvidenceBoxProps) {
  if (!items.length) return null;
  return (
    <div role="alert" className="mt-3 rounded-inner border border-agent bg-agent-soft p-3">
      <h5 className="text-ui font-semibold text-agent-ink">{title}</h5>
      <ul className="m-0 mt-1 list-none p-0">
        {items.map((item) => (
          <li key={item} className="flex items-center gap-3 border-t border-line py-2 text-ui first:border-t-0">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="shrink-0 text-danger">
              <circle cx="12" cy="12" r="12" fill="currentColor" />
              <path d="M12 6.5v7" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="12" cy="17.5" r="1.5" fill="white" />
            </svg>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
