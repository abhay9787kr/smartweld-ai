import { useEffect, useState, type ChangeEvent, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  CameraIcon,
  InspectionIcon,
  ShieldCheckIcon,
} from '../../components/common/Icons';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SectionPanel } from '../../components/office/RegistryPrimitives';

export function AiInspectionPage() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSizeKb, setFileSizeKb] = useState<number | null>(null);
  const [showGridOverlay, setShowGridOverlay] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const loadSelectedFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      return;
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setFileName(file.name);
    setFileSizeKb(Math.max(1, Math.round(file.size / 1024)));
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      loadSelectedFile(file);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      loadSelectedFile(file);
    }
  };

  const clearPreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setFileName(null);
    setFileSizeKb(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <div className="flex items-center gap-2.5">
          <StatusBadge tone="not_implemented" label="AI Model Not Connected" />
          <span>
            Visual defect inference and image upload storage are not yet
            implemented. No simulated predictions or confidence scores are
            generated.
          </span>
        </div>
        <Link
          to="/office/joints"
          className="inline-flex items-center gap-1 font-semibold text-graphite hover:text-teal-ink"
        >
          <span>Inspector Acceptance in Weld Joints</span>
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Image Upload & Annotation Canvas */}
        <div className="xl:col-span-7">
          <SectionPanel
            title="Weld Photograph & Annotation Canvas"
            subtitle="Local browser preview for post-weld visual inspection layout"
            actions={
              <div className="flex items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-graphite-600">
                  <input
                    type="checkbox"
                    checked={showGridOverlay}
                    onChange={(e) => setShowGridOverlay(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-canvas-strong text-graphite"
                  />
                  <span>Reticle Grid</span>
                </label>
                {previewUrl ? (
                  <button
                    type="button"
                    onClick={clearPreview}
                    className="rounded-md border border-canvas-border px-2.5 py-1 text-xs font-medium text-graphite hover:bg-canvas"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            }
          >
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`relative flex min-h-[360px] flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed p-6 text-center transition-colors ${
                isDragging
                  ? 'border-teal bg-teal-soft/40'
                  : 'border-canvas-strong bg-graphite-950 text-white'
              } ${showGridOverlay ? 'sw-engineering-grid-dark' : ''}`}
            >
              {previewUrl ? (
                <div className="relative flex w-full flex-col items-center gap-4">
                  <div className="relative overflow-hidden rounded-md border border-graphite-700 bg-black">
                    <img
                      src={previewUrl}
                      alt="Local weld inspection preview"
                      className="max-h-[320px] object-contain"
                    />
                    {showGridOverlay ? (
                      <div
                        className="pointer-events-none absolute inset-0 border border-lime/30"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
                    <span className="font-mono text-lime">{fileName}</span>
                    {fileSizeKb !== null ? (
                      <span className="font-mono text-slate-400">
                        {fileSizeKb} KB
                      </span>
                    ) : null}
                    <StatusBadge
                      tone="not_implemented"
                      label="Local Preview Only (Not Uploaded)"
                      darkSurface
                    />
                  </div>
                </div>
              ) : (
                <div className="max-w-md space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-graphite-700 bg-graphite text-lime">
                    <CameraIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Drop post-weld photograph or browse local file
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      Preview image framing and annotation canvas geometry
                      locally. Server-side image persistence and AI model
                      execution are pending a future release.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-lime px-4 py-2 text-xs font-semibold text-graphite transition hover:bg-lime/90">
                    <span>Select Weld Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>
              )}
            </div>
          </SectionPanel>
        </div>

        {/* Right: Analysis Results & Inspector Sign-Off */}
        <div className="xl:col-span-5">
          <SectionPanel
            title="AI Analysis & Annotation Output"
            subtitle="Automated defect detection status"
            actions={
              <StatusBadge
                tone="not_implemented"
                label="Not Yet Implemented"
              />
            }
          >
            <div className="space-y-4">
              <div className="rounded-md border border-canvas-border bg-canvas/60 p-4">
                <div className="flex items-center gap-2.5 text-graphite">
                  <InspectionIcon className="h-4 w-4 text-graphite-600" />
                  <p className="text-xs font-semibold uppercase tracking-wider">
                    Model Inference Pipeline
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-graphite-600">
                  No computer-vision model is connected in this release. When
                  integrated, detected surface discontinuities (porosity,
                  undercut, spatter, crack candidates) and region annotations
                  will appear here as advisory findings only.
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-md border border-canvas-border bg-white p-3">
                  <dt className="text-[11px] font-semibold uppercase text-slate-500">
                    Model Status
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-medium text-amber-800">
                    Not Implemented
                  </dd>
                </div>
                <div className="rounded-md border border-canvas-border bg-white p-3">
                  <dt className="text-[11px] font-semibold uppercase text-slate-500">
                    Confidence Score
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-medium text-slate-400">
                    — (No Model)
                  </dd>
                </div>
                <div className="rounded-md border border-canvas-border bg-white p-3">
                  <dt className="text-[11px] font-semibold uppercase text-slate-500">
                    Region Boxes
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-medium text-slate-400">
                    0 annotations
                  </dd>
                </div>
                <div className="rounded-md border border-canvas-border bg-white p-3">
                  <dt className="text-[11px] font-semibold uppercase text-slate-500">
                    Upload Endpoint
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-medium text-amber-800">
                    Pending Phase
                  </dd>
                </div>
              </dl>

              <div className="rounded-md border border-teal/40 bg-teal-soft/50 p-4">
                <div className="flex items-center gap-2 text-teal-ink">
                  <ShieldCheckIcon className="h-4 w-4" />
                  <p className="text-xs font-semibold">
                    Inspector-Controlled Final Acceptance
                  </p>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-graphite-700">
                  SmartWeld AI enforces human-in-the-loop quality sign-off: final{' '}
                  <span className="font-mono font-semibold">ACCEPTED</span>{' '}
                  joint decisions require an inspector identifier in{' '}
                  <Link
                    to="/office/joints"
                    className="font-semibold underline underline-offset-2"
                  >
                    Weld Joint Management
                  </Link>
                  .
                </p>
              </div>

              <button
                type="button"
                disabled
                aria-disabled="true"
                className="w-full cursor-not-allowed rounded-md border border-canvas-border bg-canvas-subtle px-4 py-2.5 text-xs font-semibold text-slate-500"
              >
                Run AI Defect Inspection (Not Yet Implemented)
              </button>
            </div>
          </SectionPanel>
        </div>
      </div>
    </div>
  );
}
