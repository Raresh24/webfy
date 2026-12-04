import { formatAbsolute, formatRelative } from "../lib/time";

/** A relative time ("2 hours ago") with the machine-readable instant and the absolute time on hover. */
export default function RelativeTime({ ms }: { ms: number }) {
  return (
    <time dateTime={new Date(ms).toISOString()} title={formatAbsolute(ms)}>
      {formatRelative(ms)}
    </time>
  );
}
