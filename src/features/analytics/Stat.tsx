export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-gray-900">{value}</p>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export function Refreshed({ at }: { at?: string | null }) {
  return <p className="text-xs text-gray-500">{at ? `Figures refreshed ${new Date(at).toLocaleString()}` : "Figures have not been refreshed yet."}</p>;
}
