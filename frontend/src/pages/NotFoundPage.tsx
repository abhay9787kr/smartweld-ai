import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="sw-engineering-grid flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-graphite">
      <p className="rounded-md border border-canvas-border bg-white px-3 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-graphite-700">
        404 • Route Not Found
      </p>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-graphite sm:text-3xl">
        SmartWeld AI View Not Available
      </h1>
      <p className="mt-2 max-w-md text-sm text-graphite-600">
        The requested path does not match an active workspace. Return to the
        Central Office Dashboard or open the Shop-Floor Demo Terminal.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/office"
          className="rounded-md bg-graphite px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-graphite-800"
        >
          Go to Central Office
        </Link>
        <Link
          to="/station/demo"
          className="rounded-md border border-canvas-border bg-white px-4 py-2.5 text-sm font-semibold text-graphite transition hover:border-graphite-600"
        >
          Open Demo Station
        </Link>
      </div>
    </div>
  );
}
