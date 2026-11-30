import { useEffect, useState, type ChangeEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CameraIcon } from '../../components/common/Icons';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { BackendHealthSnapshot } from '../../types/health';
import type {
  StationJobIdentification,
  StationParameterSlot,
} from '../../types/station';

interface StationOutletContext {
  snapshot: BackendHealthSnapshot;
  resolvedStationId: string;
}

const PARAMETER_SLOTS: StationParameterSlot[] = [
  {
    id: 'voltage',
    label: 'Arc Voltage',
    unit: 'V',
    implementationState: 'not_implemented',
    note: 'Sensor driver not implemented',
  },
  {
    id: 'current',
    label: 'Welding Current',
    unit: 'A',
    implementationState: 'not_implemented',
    note: 'Sensor driver not implemented',
  },
  {
    id: 'wire-feed',
    label: 'Wire Feed Speed',
    unit: 'm/min',
    implementationState: 'not_implemented',
    note: 'Sensor driver not implemented',
  },
  {
    id: 'gas-flow',
    label: 'Shielding Gas Flow',
    unit: 'L/min',
    implementationState: 'not_implemented',
    note: 'Sensor driver not implemented',
  },
];

export function StationConsolePage() {
  const { snapshot, resolvedStationId } =
    useOutletContext<StationOutletContext>();

  const [job, setJob] = useState<StationJobIdentification>({
    shipHullId: '',
    blockSection: '',
    jointId: '',
    welderId: '',
  });

  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFieldChange = (
    field: keyof StationJobIdentification,
    value: string,
  ) => {
    setJob((prev) => ({ ...prev, [field]: value }));
  };

  const handleImageSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFileName(file.name);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSelectedFileName(null);
  };

  return (
    <div className="space-y-6">
      {/* Phase 1 Hardware & Scope Disclosure Banner */}
      <div
        role="status"
        className="rounded-xl border-2 border-amber-400 bg-amber-400/10 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-wider text-amber-300">
              Hardware Connection & Sensor Data: Not Yet Implemented
            </p>
            <p className="mt-1 text-sm text-zinc-100">
              This shop-floor terminal is a Phase 1 UI foundation for station{' '}
              <span className="font-mono font-bold">{resolvedStationId}</span>.
              No physical welding power source, PLC, sensor stream, or AI
              inspection backend is connected. Machine start/stop control is
              intentionally excluded.
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="Hardware Not Connected"
            highContrast
          />
        </div>
      </div>

      {/* Section 1: Station Status */}
      <section
        aria-labelledby="station-status-heading"
        className="rounded-xl border-2 border-zinc-700 bg-zinc-950 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-zinc-800 pb-4">
          <div>
            <h2
              id="station-status-heading"
              className="text-lg font-extrabold uppercase tracking-wide text-white"
            >
              1. Station Status
            </h2>
            <p className="text-sm text-zinc-300">
              Workstation link to Central Office Server and hardware interface
              state
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="Hardware: Not Yet Implemented"
            highContrast
          />
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border-2 border-zinc-800 bg-black p-4">
            <dt className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Station Identifier
            </dt>
            <dd className="mt-1 font-mono text-xl font-extrabold text-amber-300">
              {resolvedStationId}
            </dd>
          </div>

          <div className="rounded-lg border-2 border-zinc-800 bg-black p-4">
            <dt className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Central Office Server
            </dt>
            <dd className="mt-1 font-mono text-base font-bold text-white">
              {snapshot.state === 'ready'
                ? 'Connected (API & DB Ready)'
                : snapshot.state === 'degraded'
                  ? 'API Live • DB Disconnected'
                  : snapshot.state === 'unreachable'
                    ? 'Unreachable'
                    : 'Checking...'}
            </dd>
          </div>

          <div className="rounded-lg border-2 border-zinc-800 bg-black p-4">
            <dt className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Welding Hardware Bus
            </dt>
            <dd className="mt-1 font-mono text-base font-bold text-amber-300">
              Not Yet Implemented
            </dd>
          </div>
        </dl>
      </section>

      {/* Section 2: Job Identification */}
      <section
        aria-labelledby="job-id-heading"
        className="rounded-xl border-2 border-zinc-700 bg-zinc-950 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-zinc-800 pb-4">
          <div>
            <h2
              id="job-id-heading"
              className="text-lg font-extrabold uppercase tracking-wide text-white"
            >
              2. Job Identification
            </h2>
            <p className="text-sm text-zinc-300">
              Welder and joint metadata fields (local UI shell only — server
              persistence pending Phase 2)
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="Sync: Not Yet Implemented"
            highContrast
          />
        </div>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <div>
            <label
              htmlFor="shipHullId"
              className="block text-sm font-bold uppercase tracking-wide text-zinc-200"
            >
              Ship / Hull ID
            </label>
            <input
              id="shipHullId"
              type="text"
              value={job.shipHullId}
              onChange={(e) => handleFieldChange('shipHullId', e.target.value)}
              placeholder="e.g. HULL-TBD (Phase 2)"
              className="mt-2 min-h-[48px] w-full rounded-lg border-2 border-zinc-600 bg-black px-4 font-mono text-base font-semibold text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="blockSection"
              className="block text-sm font-bold uppercase tracking-wide text-zinc-200"
            >
              Block / Assembly
            </label>
            <input
              id="blockSection"
              type="text"
              value={job.blockSection}
              onChange={(e) =>
                handleFieldChange('blockSection', e.target.value)
              }
              placeholder="e.g. BLOCK-TBD (Phase 2)"
              className="mt-2 min-h-[48px] w-full rounded-lg border-2 border-zinc-600 bg-black px-4 font-mono text-base font-semibold text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="jointId"
              className="block text-sm font-bold uppercase tracking-wide text-zinc-200"
            >
              Weld Joint ID
            </label>
            <input
              id="jointId"
              type="text"
              value={job.jointId}
              onChange={(e) => handleFieldChange('jointId', e.target.value)}
              placeholder="e.g. JOINT-TBD (Phase 2)"
              className="mt-2 min-h-[48px] w-full rounded-lg border-2 border-zinc-600 bg-black px-4 font-mono text-base font-semibold text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="welderId"
              className="block text-sm font-bold uppercase tracking-wide text-zinc-200"
            >
              Welder Badge / Operator ID
            </label>
            <input
              id="welderId"
              type="text"
              value={job.welderId}
              onChange={(e) => handleFieldChange('welderId', e.target.value)}
              placeholder="e.g. WELDER-TBD (Phase 2)"
              className="mt-2 min-h-[48px] w-full rounded-lg border-2 border-zinc-600 bg-black px-4 font-mono text-base font-semibold text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </form>
      </section>

      {/* Section 3: Parameter Monitoring */}
      <section
        aria-labelledby="parameter-monitoring-heading"
        className="rounded-xl border-2 border-zinc-700 bg-zinc-950 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-zinc-800 pb-4">
          <div>
            <h2
              id="parameter-monitoring-heading"
              className="text-lg font-extrabold uppercase tracking-wide text-white"
            >
              3. Parameter Monitoring
            </h2>
            <p className="text-sm text-zinc-300">
              Sensor telemetry channels — no fabricated readings are shown
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="Sensors: Not Yet Implemented"
            highContrast
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PARAMETER_SLOTS.map((slot) => (
            <div
              key={slot.id}
              className="rounded-xl border-2 border-zinc-700 bg-black p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold uppercase tracking-wide text-zinc-200">
                  {slot.label}
                </p>
                <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-xs font-bold text-zinc-300">
                  {slot.unit}
                </span>
              </div>
              <p className="mt-3 font-mono text-3xl font-extrabold text-zinc-400">
                —
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-amber-300">
                Not Yet Implemented
              </p>
              <p className="mt-1 text-xs text-zinc-400">{slot.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Image Submission */}
      <section
        aria-labelledby="image-submission-heading"
        className="rounded-xl border-2 border-zinc-700 bg-zinc-950 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-zinc-800 pb-4">
          <div>
            <h2
              id="image-submission-heading"
              className="text-lg font-extrabold uppercase tracking-wide text-white"
            >
              4. Completed Weld Image Submission
            </h2>
            <p className="text-sm text-zinc-300">
              Post-weld photograph intake shell for future Central Office AI
              inspection
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="AI Inspection: Not Yet Implemented"
            highContrast
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between gap-4 rounded-xl border-2 border-dashed border-zinc-600 bg-black p-5">
            <div className="space-y-2">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-lg border-2 border-zinc-700 bg-zinc-900 text-amber-300">
                <CameraIcon className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-white">
                Local Weld Photo Preview
              </h3>
              <p className="text-sm text-zinc-300">
                Select a photograph to verify camera/file intake layout locally
                in the browser. Server upload and AI defect classification are
                not yet implemented in Phase 1.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-lg border-2 border-amber-400 bg-amber-400 px-5 text-sm font-extrabold uppercase tracking-wide text-black transition hover:bg-amber-300">
                <span>Select Weld Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="sr-only"
                />
              </label>

              {previewUrl ? (
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-lg border-2 border-zinc-600 bg-zinc-900 px-4 text-sm font-bold text-white hover:border-white"
                >
                  Clear Selection
                </button>
              ) : null}
            </div>

            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-lg border-2 border-zinc-700 bg-zinc-900 px-4 text-sm font-bold uppercase tracking-wide text-zinc-400"
            >
              Submit to AI Inspection (Not Yet Implemented)
            </button>
          </div>

          <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border-2 border-zinc-800 bg-black p-4 text-center">
            {previewUrl ? (
              <div className="w-full space-y-3">
                <img
                  src={previewUrl}
                  alt="Selected weld preview"
                  className="mx-auto max-h-56 rounded-lg border border-zinc-700 object-contain"
                />
                <p className="font-mono text-xs text-zinc-300">
                  Local preview only: {selectedFileName} (not uploaded)
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-base font-bold text-zinc-300">
                  No Photograph Selected
                </p>
                <p className="text-xs text-zinc-500">
                  No inspection decision or accuracy metric is generated in
                  Phase 1.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
