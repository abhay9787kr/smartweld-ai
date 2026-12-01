import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';
import { useOutletContext } from 'react-router-dom';
import { CameraIcon, RefreshIcon } from '../../components/common/Icons';
import { StatusBadge } from '../../components/common/StatusBadge';
import { StationIdentityPanel } from '../../components/station/StationIdentityPanel';
import { StationJobWorkflowPanel } from '../../components/station/StationJobWorkflowPanel';
import { StationStatusBanner } from '../../components/station/StationStatusBanner';
import { StationWpsPanel } from '../../components/station/StationWpsPanel';
import {
  getWps,
  listJoints,
  listShips,
  listStations,
  listWelders,
  listWps,
  updateJoint,
} from '../../services/registryService';
import type { BackendHealthSnapshot } from '../../types/health';
import type {
  Ship,
  WeldJoint,
  Welder,
  WeldingStation,
  WPS,
} from '../../types/registry';
import type {
  StationParameterSlot,
  WorkstationStatusCode,
} from '../../types/station';

interface StationOutletContext {
  snapshot: BackendHealthSnapshot;
  resolvedStationId: string;
}

const PARAMETER_SLOTS: StationParameterSlot[] = [
  {
    id: 'voltage',
    label: 'Voltage',
    unit: 'V',
    implementationState: 'not_implemented',
    note: 'Sensor driver not implemented',
  },
  {
    id: 'current',
    label: 'Current',
    unit: 'A',
    implementationState: 'not_implemented',
    note: 'Sensor driver not implemented',
  },
  {
    id: 'temperature',
    label: 'Temperature',
    unit: '°C',
    implementationState: 'not_implemented',
    note: 'Sensor driver not implemented',
  },
  {
    id: 'humidity',
    label: 'Humidity',
    unit: '% RH',
    implementationState: 'not_implemented',
    note: 'Sensor driver not implemented',
  },
  {
    id: 'travel-speed',
    label: 'Travel Speed',
    unit: 'mm/min',
    implementationState: 'not_implemented',
    note: 'Sensor driver not implemented',
  },
];

export function StationConsolePage() {
  const { snapshot, resolvedStationId } =
    useOutletContext<StationOutletContext>();

  const [stations, setStations] = useState<WeldingStation[]>([]);
  const [welders, setWelders] = useState<Welder[]>([]);
  const [ships, setShips] = useState<Ship[]>([]);
  const [wpsList, setWpsList] = useState<WPS[]>([]);
  const [joints, setJoints] = useState<WeldJoint[]>([]);

  const [loadingRegistry, setLoadingRegistry] = useState(true);
  const [registryError, setRegistryError] = useState<string | null>(null);

  const [selectedStationId, setSelectedStationId] = useState('');
  const [selectedWelderId, setSelectedWelderId] = useState('');
  const [selectedJointId, setSelectedJointId] = useState('');
  const [completedSessionJoint, setCompletedSessionJoint] =
    useState<WeldJoint | null>(null);

  const [activeWps, setActiveWps] = useState<WPS | null>(null);
  const [wpsLoading, setWpsLoading] = useState(false);
  const [wpsError, setWpsError] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const loadStationRegistry = useCallback(async () => {
    setLoadingRegistry(true);
    setRegistryError(null);
    try {
      const [stationsPage, weldersPage, shipsPage, wpsPage, jointsPage] =
        await Promise.all([
          listStations({ limit: 100, offset: 0 }),
          listWelders({ limit: 100, offset: 0 }),
          listShips({ limit: 100, offset: 0 }),
          listWps({ limit: 100, offset: 0 }),
          listJoints({ limit: 100, offset: 0 }),
        ]);

      setStations(stationsPage.items);
      setWelders(weldersPage.items);
      setShips(shipsPage.items);
      setWpsList(wpsPage.items);
      setJoints(jointsPage.items);

      // If route includes a concrete station code (not DEMO), preselect matching station.
      if (resolvedStationId !== 'DEMO') {
        const matched = stationsPage.items.find(
          (s) => s.station_code.toUpperCase() === resolvedStationId,
        );
        if (matched) {
          setSelectedStationId((prev) => prev || matched.id);
        }
      }
    } catch (err) {
      setRegistryError(
        err instanceof Error
          ? err.message
          : 'Unable to load workstation registry data from Central Office API.',
      );
    } finally {
      setLoadingRegistry(false);
    }
  }, [resolvedStationId]);

  useEffect(() => {
    void loadStationRegistry();
  }, [loadStationRegistry]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const selectedStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) ?? null,
    [stations, selectedStationId],
  );
  const selectedWelder = useMemo(
    () => welders.find((w) => w.id === selectedWelderId) ?? null,
    [welders, selectedWelderId],
  );

  const shipMap = useMemo(() => new Map(ships.map((s) => [s.id, s])), [ships]);
  const wpsMap = useMemo(
    () => new Map(wpsList.map((w) => [w.id, w])),
    [wpsList],
  );

  // Compatible PLANNED or IN_PROGRESS joints for selected station and welder.
  const eligibleJoints = useMemo(() => {
    if (!selectedStation || !selectedWelder) {
      return [];
    }
    return joints.filter((joint) => {
      const isSelectableStatus =
        joint.status === 'PLANNED' || joint.status === 'IN_PROGRESS';
      if (!isSelectableStatus) {
        return false;
      }
      const stationCompatible =
        joint.station_id === null || joint.station_id === selectedStation.id;
      const welderCompatible =
        joint.welder_id === null || joint.welder_id === selectedWelder.id;
      return stationCompatible && welderCompatible;
    });
  }, [joints, selectedStation, selectedWelder]);

  const activeJoint = useMemo(() => {
    if (completedSessionJoint) {
      return completedSessionJoint;
    }
    if (!selectedJointId) {
      return null;
    }
    return eligibleJoints.find((j) => j.id === selectedJointId) ?? null;
  }, [completedSessionJoint, selectedJointId, eligibleJoints]);

  // Clear invalid joint selection if station/welder changes or joint is no longer eligible.
  useEffect(() => {
    if (
      selectedJointId &&
      !completedSessionJoint &&
      !eligibleJoints.some((j) => j.id === selectedJointId)
    ) {
      setSelectedJointId('');
    }
  }, [eligibleJoints, selectedJointId, completedSessionJoint]);

  // Fetch associated WPS from backend when a joint is selected.
  useEffect(() => {
    let cancelled = false;
    const wpsId = activeJoint?.wps_id;
    if (!wpsId) {
      setActiveWps(null);
      setWpsError(null);
      setWpsLoading(false);
      return;
    }

    setWpsLoading(true);
    setWpsError(null);
    getWps(wpsId)
      .then((loaded) => {
        if (!cancelled) {
          setActiveWps(loaded);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setActiveWps(null);
          setWpsError(
            err instanceof Error
              ? err.message
              : 'Failed to load assigned WPS specification.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setWpsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeJoint?.wps_id]);

  const workflowState: WorkstationStatusCode = useMemo(() => {
    if (snapshot.state === 'unreachable' || registryError) {
      return 'SERVER_DISCONNECTED';
    }
    if (!selectedStation) {
      return 'NO_STATION_SELECTED';
    }
    if (!selectedWelder) {
      return 'NO_WELDER_SELECTED';
    }
    if (!activeJoint) {
      return 'NO_JOB_SELECTED';
    }
    if (activeJoint.status === 'IN_PROGRESS') {
      return 'JOB_IN_PROGRESS';
    }
    if (activeJoint.status === 'WELDED') {
      return 'JOB_COMPLETED';
    }
    return 'JOB_READY';
  }, [
    snapshot.state,
    registryError,
    selectedStation,
    selectedWelder,
    activeJoint,
  ]);

  const handleSelectStation = (stationId: string) => {
    setSelectedStationId(stationId);
    setCompletedSessionJoint(null);
    setSelectedJointId('');
    setActionError(null);
  };

  const handleSelectWelder = (welderId: string) => {
    setSelectedWelderId(welderId);
    setCompletedSessionJoint(null);
    setSelectedJointId('');
    setActionError(null);
  };

  const handleSelectJoint = (jointId: string) => {
    setCompletedSessionJoint(null);
    setSelectedJointId(jointId);
    setActionError(null);
  };

  const handleStartWelding = async () => {
    if (!activeJoint || !selectedStation || !selectedWelder || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setActionError(null);
    try {
      const updated = await updateJoint(activeJoint.id, {
        status: 'IN_PROGRESS',
        station_id: selectedStation.id,
        welder_id: selectedWelder.id,
      });
      setJoints((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      await loadStationRegistry();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to start welding job.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteWelding = async () => {
    if (!activeJoint || isSubmitting) {
      return;
    }
    setIsSubmitting(true);
    setActionError(null);
    try {
      const updated = await updateJoint(activeJoint.id, {
        status: 'WELDED',
      });
      setCompletedSessionJoint(updated);
      setSelectedJointId('');
      await loadStationRegistry();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to complete welding job.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearCompletedJob = () => {
    setCompletedSessionJoint(null);
    setSelectedJointId('');
    setActionError(null);
    void loadStationRegistry();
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

  const activeShip = activeJoint
    ? shipMap.get(activeJoint.ship_id) ?? null
    : null;
  const lockIdentityWhileInProgress =
    activeJoint?.status === 'IN_PROGRESS' || isSubmitting;

  return (
    <div className="space-y-6">
      {registryError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-red-500/70 bg-red-500/15 px-4 py-3 text-sm text-red-200"
        >
          <span>{registryError}</span>
          <button
            type="button"
            onClick={() => void loadStationRegistry()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-red-400/60 bg-graphite px-3.5 text-xs font-bold uppercase tracking-wide text-white hover:bg-graphite-800"
          >
            <RefreshIcon className="h-3.5 w-3.5" />
            <span>Retry Connection</span>
          </button>
        </div>
      ) : null}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void loadStationRegistry()}
          disabled={loadingRegistry}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-graphite-700 bg-graphite px-3.5 text-xs font-semibold text-slate-200 transition hover:border-teal hover:text-teal disabled:opacity-50"
        >
          <RefreshIcon
            className={`h-3.5 w-3.5 ${loadingRegistry ? 'animate-spin' : ''}`}
          />
          <span>Sync Registry Data</span>
        </button>
      </div>

      {/* Prominent Workstation Status */}
      <StationStatusBanner
        workflowState={workflowState}
        snapshot={snapshot}
        selectedStation={selectedStation}
        selectedWelder={selectedWelder}
        activeJoint={activeJoint}
        activeShip={activeShip}
      />

      {/* 1 & 2. Station and Welder Identification */}
      <StationIdentityPanel
        stations={stations}
        welders={welders}
        selectedStationId={selectedStationId}
        selectedWelderId={selectedWelderId}
        onSelectStation={handleSelectStation}
        onSelectWelder={handleSelectWelder}
        loading={loadingRegistry}
        disabledSelection={lockIdentityWhileInProgress}
      />

      {/* 3. Job Selection & Welding Workflow */}
      <StationJobWorkflowPanel
        selectedStation={selectedStation}
        selectedWelder={selectedWelder}
        eligibleJoints={eligibleJoints}
        activeJoint={activeJoint}
        shipMap={shipMap}
        wpsMap={wpsMap}
        onSelectJoint={handleSelectJoint}
        onStartWelding={() => void handleStartWelding()}
        onCompleteWelding={() => void handleCompleteWelding()}
        onClearCompletedJob={handleClearCompletedJob}
        isSubmitting={isSubmitting}
        actionError={actionError}
        loading={loadingRegistry}
      />

      {/* 4. Assigned WPS Information */}
      <StationWpsPanel
        wps={activeWps}
        loading={wpsLoading}
        error={wpsError}
        hasActiveJoint={activeJoint !== null}
      />

      {/* 5. Sensor Telemetry Placeholders (NOT IMPLEMENTED) */}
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
              5. Live Sensor Telemetry
            </h2>
            <p className="text-sm text-slate-300">
              Hardware drivers are not connected — all sensor channels are
              explicitly marked NOT IMPLEMENTED
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="Sensors: NOT IMPLEMENTED"
            highContrast
            darkSurface
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PARAMETER_SLOTS.map((slot) => (
            <div
              key={slot.id}
              className="rounded-md border-2 border-graphite-700 bg-graphite-950 p-4"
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
                NOT IMPLEMENTED
              </p>
              <p className="mt-1 text-xs text-slate-400">{slot.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Post-Weld Photo Intake (NOT IMPLEMENTED) */}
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
              6. Completed Weld Photo Intake
            </h2>
            <p className="text-sm text-slate-300">
              Local photo preview only — image upload and AI defect inspection
              are NOT IMPLEMENTED
            </p>
          </div>
          <StatusBadge
            tone="not_implemented"
            label="AI Inspection: NOT IMPLEMENTED"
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
                Select a weld photograph to preview locally. Upload to Central
                Office and AI defect evaluation are disabled until implemented.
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
