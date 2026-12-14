"use client";

export default function PublicPageError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-md space-y-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-gray-600">
        We could not load this booking page. This is a problem on our side, not with your link.
      </p>
      <button onClick={reset} className="rounded-md border px-4 py-2 text-sm">
        Try again
      </button>
    </main>
  );
}