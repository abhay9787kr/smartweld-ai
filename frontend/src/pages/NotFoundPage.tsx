import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-industrial-950 px-4 text-center text-slate-100">
      <p className="font-mono text-sm font-semibold uppercase tracking-widest text-amber-400">
        404 • Route Not Found
      </p>
      <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
        SmartWeld AI Interface Unavailable
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        The requested route does not exist in this Phase 1 foundation. Select
        either the Central Office Dashboard or the Demo Welding Station below.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/office"
          className="rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-industrial-950 transition hover:bg-amber-400"
        >
          Go to Central Office
        </Link>
        <Link
          to="/station/demo"
          className="rounded-lg border border-industrial-700 bg-industrial-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-500"
        >
          Open Demo Station
        </Link>
      </div>
    </div>
  );
}
