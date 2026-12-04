import { Link } from "react-router";

/** The Webfy mark: a page drawn as three stacked blocks (header, body, footer) — what the product builds. */
export function Mark({ size = 20 }: { size?: number }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="18" height="18" rx="5" fill="var(--accent)" />
      <rect x="5" y="5" width="10" height="2.25" rx="1.1" fill="#fff" />
      <rect x="5" y="8.9" width="10" height="4.2" rx="1.1" fill="#fff" fillOpacity=".72" />
      <rect x="5" y="14.9" width="5.5" height="1.6" rx=".8" fill="#fff" fillOpacity=".5" />
    </svg>
  );
}

export default function Wordmark({ to = "/" }: { to?: string }) {
  return (
    <Link to={to} className="wordmark" aria-label="Webfy home">
      <Mark />
      <span>webfy</span>
    </Link>
  );
}
