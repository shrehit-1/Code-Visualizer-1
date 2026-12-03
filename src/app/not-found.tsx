import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-sm text-coral">ReferenceError: page is not defined</p>
      <h1 className="mt-3 text-4xl font-bold">404 — nothing to step through here</h1>
      <p className="mt-3 text-mute">The page you are looking for doesn&apos;t exist or has moved.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn btn-primary">Back home</Link>
        <Link href="/visualize" className="btn btn-ghost">Open the Visualizer</Link>
      </div>
    </div>
  );
}
