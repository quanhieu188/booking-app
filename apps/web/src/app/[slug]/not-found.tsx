import Link from "next/link";

export default function HostNotFound() {
  return (
    <main className="mx-auto max-w-md space-y-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-sm text-gray-600">
        This booking page does not exist, or the link has changed. Please check the link you were
        given.
      </p>
      <Link href="/" className="inline-block text-sm text-blue-600 underline">
        Go to the home page
      </Link>
    </main>
  );
}