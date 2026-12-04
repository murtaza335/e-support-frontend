export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-gray-900">{value}</p>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

/** "5 minutes ago": coarse on purpose, the point is how stale the figures can be. */
function ago(at: Date, now: Date): string {
  const minutes = Math.max(0, Math.round((now.getTime() - at.getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  return `${Math.round(hours / 24)} days ago`;
}

/** The figures are a snapshot the server refreshes on its own schedule: say how old it is. */
export function Refreshed({ at, now = new Date() }: { at?: string | null; now?: Date }) {
  if (!at) return <p className="text-sm text-gray-600">Figures have not been refreshed yet.</p>;
  const when = new Date(at);
  return (
    <p role="note" className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">
      Figures refreshed {when.toLocaleString()} ({ago(when, now)}). Work done since then is not counted yet.
    </p>
  );
}
