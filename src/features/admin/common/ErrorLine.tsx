import { getMissingKeys, isApiError } from "~/lib/api/errors";

/** The API's message, plus a readable list when a 403 names rights the caller lacks (`missingKeys`). */
export function ErrorLine({ error, fallback = "That did not work. Try again." }: { error: unknown; fallback?: string }) {
  if (error === null || error === undefined) return null;
  const missing = getMissingKeys(error);
  return (
    <div role="alert" className="text-sm text-red-600">
      <p>{isApiError(error) ? error.message : fallback}</p>
      {missing.length > 0 && (
        <>
          <p className="mt-1">You would need these rights yourself:</p>
          <ul className="list-inside list-disc">
            {missing.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
