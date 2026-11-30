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

type OperatorAlertState = 'HOLD' | 'WARNING' | 'NORMAL';

const PARAMETER_SLOTS: StationParameterSlot[] = [
  {
    id: 'voltage',
    label: 'Arc Voltage',
    unit: 'V',
    implementationState: 'not_implemented',
    note: 'Sensor driver not connected',
  },
  {
    id: 'current',
    label: 'Welding Current',
    unit: 'A',
    implementationState: 'not_implemented',
    note: 'Sensor driver not connected',
  },
  {
    id: 'wire-feed',
    label: 'Wire Feed Speed',
    unit: 'm/min',
    implementationState: 'not_implemented',
    note: 'Sensor driver not connected',
  },
  {
    id: 'gas-flow',
    label: 'Shielding Gas Flow',
    unit: 'L/min',
    implementationState: 'not_implemented',
    note: 'Sensor driver not connected',
  },
];

const STATE_BANNERS: Record<
  OperatorAlertState,
  {
    title: string;
    detail: string;
    borderClass: string;
    bgClass: string;
    badgeTone: 'connected' | 'degraded' | 'disconnected';
    badgeLabel: string;
  }
> = {
  HOLD: {
    title: 'HOLD — HARDWARE & SENSOR LINK NOT CONNECTED',
    detail:
      'Default station state: physical welding power source, PLC telemetry, and AI inspection are not yet implemented. Machine start/stop control is excluded.',
    borderClass: 'border-red-500/70',
    bgClass: 'bg-red-500/15',
    badgeTone: 'disconnected',
    badgeLabel: 'HOLD • NO HARDWARE',
  },
  WARNING: {
    title: 'WARNING STATE PREVIEW — PARAMETER ATTENTION REQUIRED',
    detail:
      'Visual preview of an operator warning alert when measured welding parameters drift near WPS bounds. No live sensors are connected.',
    borderClass: 'border-amber-400/80',
    bgClass: 'bg-amber-500/15',
    badgeTone: 'degraded',
    badgeLabel: 'WARNING PREVIEW',
  },
  NORMAL: {
    title: 'NORMAL STATE PREVIEW — READY FOR MONITORING',
    detail:
      'Visual preview of nominal workstation readiness when authentic hardware telemetry is active. No live sensors are connected.',
    borderClass: 'border-emerald-400/70',
    bgClass: 'bg-emerald-500/15',
    badgeTone: 'connected',
    badgeLabel: 'NORMAL PREVIEW',
  },
};

export function StationConsolePage() {
  const { snapshot, resolvedStationId } =
    useOutletContext<StationOutletContext>();

  const [previewState, setPreviewState] = useState<OperatorAlertState>('HOLD');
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

  const activeBanner = STATE_BANNERS[previewState];

  return (
    <div className="space-y-6">
      {/* Unmistakable Operator State Banner */}
      <section
        aria-label="Workstation operational state"
        className={`rounded-lg border-2 p-5 transition-colors ${activeBanner.borderClass} ${activeBanner.bgClass}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge
                tone={activeBanner.badgeTone}
                label={activeBanner.badgeLabel}
                highContrast
                darkSurface
              />
              <span className="font-mono text-xs text-slate-300">
                UNIT {resolvedStationId}
              </span>
            </div>
            <h2 className="mt-3 text-lg font-bold tracking-wide text-white sm:text-xl">
              {activeBanner.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
              {activeBanner.detail}
            </p>
          </div>

          {/* Visual State Preview Switcher (UI design preview only, no machine control) */}
          <div className="rounded-md border border-graphite-700 bg-graphite p-2.5">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Visual State Preview (No Machine Control)
            </p>
            <div className="flex gap-1.5" role="group" aria-label="Preview operator alert states">
              {(['NORMAL', 'WARNING', 'HOLD'] as OperatorAlertState[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPreviewState(mode)}
                  className={`min-h-[36px] rounded px-3 font-mono text-xs font-bold transition ${
                    previewState === mode
                      ? mode === 'NORMAL'
                        ? 'bg-emerald-500 text-graphite'
                        : mode === 'WARNING'
                          ? 'bg-amber-400 text-graphite'
                          : 'bg-red-500 text-white'
                      : 'bg-graphite-800 text-slate-300 hover:bg-graphite-700'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 1. Prominent Job Identity */}
      <section
        aria-labelledby="job-id-heading"
        className="rounded-lg border-2 border-graphite-800 bg-graphite p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-graphite-800 pb-4">
          <div>
            <h2
              id="job-id-heading"
              className="text-lg font-bold uppercase tracking-wide text-white"
            >
              1. Job Identity
            </h2>
            <p className="text-sm text-slate-300">
              Active ship, structural block, joint, and welder operator shell
              (station assignment sync pending)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone="not_implemented"
              label="Hardware: Not Connected"
              highContrast
              darkSurface
            />
            <span className="rounded border border-graphite-700 bg-graphite-950 px-3 py-1.5 font-mono text-xs font-semibold text-teal">
              API: {snapshot.state === 'ready' ? 'READY' : snapshot.state.toUpperCase()}
            </span>
          </div>
        </div>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <div>
            <label
              htmlFor="shipHullId"
              className="block text-xs font-bold uppercase tracking-wider text-slate-300"
            >
              Ship / Hull Code
            </label>
            <input
              id="shipHullId"
              type="text"
              value={job.shipHullId}
              onChange={(e) => handleFieldChange('shipHullId', e.target.value)}
              placeholder="e.g. HULL-101 (Local Shell)"
              className="mt-2 min-h-[52px] w-full rounded-md border-2 border-graphite-700 bg-graphite-950 px-4 font-mono text-lg font-semibold text-white placeholder:text-slate-500 focus:border-lime focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="blockSection"
              className="block text-xs font-bold uppercase tracking-wider text-slate-300"
            >
              Block / Location
            </label>
            <input
              id="blockSection"
              type="text"
              value={job.blockSection}
              onChange={(e) => handleFieldChange('blockSection', e.target.value)}
              placeholder="e.g. BLOCK-01 KEEL"
              className="mt-2 min-h-[52px] w-full rounded-md border-2 border-graphite-700 bg-graphite-950 px-4 font-mono text-lg font-semibold text-white placeholder:text-slate-500 focus:border-lime focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="jointId"
              className="block text-xs font-bold uppercase tracking-wider text-slate-300"
            >
              Weld Joint Code
            </label>
            <input
              id="jointId"
              type="text"
              value={job.jointId}
              onChange={(e) => handleFieldChange('jointId', e.target.value)}
              placeholder="e.g. BLK01-J001"
              className="mt-2 min-h-[52px] w-full rounded-md border-2 border-graphite-700 bg-graphite-950 px-4 font-mono text-lg font-semibold text-white placeholder:text-slate-500 focus:border-lime focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="welderId"
              className="block text-xs font-bold uppercase tracking-wider text-slate-300"
            >
              Welder Badge Code
            </label>
            <input
              id="welderId"
              type="text"
              value={job.welderId}
              onChange={(e) => handleFieldChange('welderId', e.target.value)}
              placeholder="e.g. WLD-042"
              className="mt-2 min-h-[52px] w-full rounded-md border-2 border-graphite-700 bg-graphite-950 px-4 font-mono text-lg font-semibold text-white placeholder:text-slate-500 focus:border-lime focus:outline-none"
            />
          </div>
        </form>
      </section>

      {/* 2. Large Readable Measurement Placeholders */}
      <section
        aria-labelledby="parameter-monitoring-heading"
        className="rounded-lg border-2 border-graphite-800 bg-graphite p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-graphite-800 pb-4">
          <div>
            <h2
              id="parameter-monitoring-heading"
              className="text-lg font-bold uppercase tracking-wide text-white"
            >
              2. Live Sensor Telemetry
            </h2>
            <p className="text-sm text-slate-300">
              Physical sensor drivers are not connected — no fabricated readings
              are displayed
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="Sensors: Not Yet Implemented"
            highContrast
            darkSurface
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PARAMETER_SLOTS.map((slot) => (
            <div
              key={slot.id}
              className="rounded-md border-2 border-graphite-700 bg-graphite-950 p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  {slot.label}
                </p>
                <span className="rounded bg-graphite-800 px-2 py-0.5 font-mono text-xs font-bold text-teal">
                  {slot.unit}
                </span>
              </div>
              <p className="mt-4 font-mono text-4xl font-bold text-slate-500 tabular-nums">
                —
              </p>
              <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-wide text-amber-300">
                Not Implemented
              </p>
              <p className="mt-1 text-xs text-slate-400">{slot.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Post-Weld Photo Intake */}
      <section
        aria-labelledby="image-submission-heading"
        className="rounded-lg border-2 border-graphite-800 bg-graphite p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-graphite-800 pb-4">
          <div>
            <h2
              id="image-submission-heading"
              className="text-lg font-bold uppercase tracking-wide text-white"
            >
              3. Completed Weld Photo Intake
            </h2>
            <p className="text-sm text-slate-300">
              Local photo preview only — server upload and AI inspection are not
              yet implemented
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="AI Inspection: Not Yet Implemented"
            highContrast
            darkSurface
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col justify-between gap-4 rounded-md border-2 border-dashed border-graphite-700 bg-graphite-950 p-5">
            <div className="space-y-2">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-md border border-graphite-700 bg-graphite text-lime">
                <CameraIcon className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-white">
                Local Camera / File Verification
              </h3>
              <p className="text-sm text-slate-300">
                Select a weld photograph to verify shop-floor capture layout.
                Transmission to the Central Office Server is disabled until AI
                inspection storage is implemented.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[52px] cursor-pointer items-center justify-center rounded-md bg-lime px-5 text-sm font-extrabold uppercase tracking-wide text-graphite transition hover:bg-lime/90">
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
                  className="inline-flex min-h-[52px] items-center justify-center rounded-md border-2 border-graphite-700 bg-graphite px-4 text-sm font-bold text-white hover:border-white"
                >
                  Clear Selection
                </button>
              ) : null}
            </div>

            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex min-h-[52px] w-full cursor-not-allowed items-center justify-center rounded-md border-2 border-graphite-700 bg-graphite px-4 text-sm font-bold uppercase tracking-wide text-slate-400"
            >
              Submit to AI Inspection (Not Yet Implemented)
            </button>
          </div>

          <div className="sw-engineering-grid-dark flex min-h-[260px] flex-col items-center justify-center rounded-md border-2 border-graphite-800 bg-graphite-950 p-4 text-center">
            {previewUrl ? (
              <div className="w-full space-y-3">
                <img
                  src={previewUrl}
                  alt="Selected weld preview"
                  className="mx-auto max-h-56 rounded border border-graphite-700 object-contain"
                />
                <p className="font-mono text-xs text-lime">
                  Local preview only: {selectedFileName} (not uploaded)
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-base font-bold text-slate-200">
                  No Photograph Selected
                </p>
                <p className="text-xs text-slate-400">
                  No AI inference or automated pass/fail verdict is generated.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
