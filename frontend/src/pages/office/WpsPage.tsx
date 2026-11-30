import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { PlusIcon, WpsIcon } from '../../components/common/Icons';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ErrorStateBanner,
  FormInput,
  FormTextarea,
  LoadingStatePanel,
  ModalDialog,
  PaginationBar,
  SectionPanel,
} from '../../components/office/RegistryPrimitives';
import { createWps, listWps, updateWps } from '../../services/registryService';
import type { ParameterLimitSpec, WPS } from '../../types/registry';

const PAGE_LIMIT = 10;

interface ParameterRowDraft {
  name: string;
  unit: string;
  min: string;
  max: string;
}

function createEmptyParameterRow(): ParameterRowDraft {
  return { name: '', unit: '', min: '', max: '' };
}

export function WpsPage() {
  const [wpsList, setWpsList] = useState<WPS[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailWps, setDetailWps] = useState<WPS | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingWps, setEditingWps] = useState<WPS | null>(null);

  const [wpsCode, setWpsCode] = useState('');
  const [revision, setRevision] = useState('');
  const [weldingProcess, setWeldingProcess] = useState('');
  const [baseMaterial, setBaseMaterial] = useState('');
  const [fillerMaterial, setFillerMaterial] = useState('');
  const [materialNotes, setMaterialNotes] = useState('');
  const [thicknessMin, setThicknessMin] = useState('');
  const [thicknessMax, setThicknessMax] = useState('');
  const [isApproved, setIsApproved] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [paramRows, setParamRows] = useState<ParameterRowDraft[]>([
    createEmptyParameterRow(),
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadWps = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await listWps({ limit: PAGE_LIMIT, offset });
      setWpsList(page.items);
      setTotal(page.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load WPS specifications.',
      );
    } finally {
      setLoading(false);
    }
  }, [offset]);

  useEffect(() => {
    void loadWps();
  }, [loadWps]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingWps(null);
    setWpsCode('');
    setRevision('');
    setWeldingProcess('');
    setBaseMaterial('');
    setFillerMaterial('');
    setMaterialNotes('');
    setThicknessMin('');
    setThicknessMax('');
    setIsApproved(false);
    setIsActive(true);
    setParamRows([createEmptyParameterRow()]);
    setFormError(null);
  };

  const openEditModal = (wps: WPS) => {
    setModalMode('edit');
    setEditingWps(wps);
    setWpsCode(wps.wps_code);
    setRevision(wps.revision);
    setWeldingProcess(wps.welding_process);
    setBaseMaterial(wps.base_material);
    setFillerMaterial(wps.filler_material ?? '');
    setMaterialNotes(wps.material_notes ?? '');
    setThicknessMin(String(wps.thickness_min_mm));
    setThicknessMax(String(wps.thickness_max_mm));
    setIsApproved(wps.is_approved);
    setIsActive(wps.is_active);
    const rows = Object.entries(wps.parameter_limits).map(([key, spec]) => ({
      name: key,
      unit: spec.unit,
      min: String(spec.min),
      max: String(spec.max),
    }));
    setParamRows(rows.length > 0 ? rows : [createEmptyParameterRow()]);
    setFormError(null);
  };

  const updateParamRow = (
    index: number,
    field: keyof ParameterRowDraft,
    value: string,
  ) => {
    setParamRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const parsedMin = Number(thicknessMin);
    const parsedMax = Number(thicknessMax);
    if (!Number.isFinite(parsedMin) || !Number.isFinite(parsedMax)) {
      setFormError('Thickness min and max must be valid numbers.');
      return;
    }

    const parameterLimits: Record<string, ParameterLimitSpec> = {};
    for (const row of paramRows) {
      const key = row.name.trim();
      const unit = row.unit.trim();
      const pMin = Number(row.min);
      const pMax = Number(row.max);
      if (!key || !unit || row.min === '' || row.max === '') {
        setFormError(
          'Every parameter row requires a name, unit, minimum, and maximum.',
        );
        return;
      }
      if (!Number.isFinite(pMin) || !Number.isFinite(pMax)) {
        setFormError(`Parameter "${key}" min/max must be valid numbers.`);
        return;
      }
      parameterLimits[key] = { unit, min: pMin, max: pMax };
    }

    setSubmitting(true);
    try {
      if (modalMode === 'create') {
        await createWps({
          wps_code: wpsCode.trim(),
          revision: revision.trim(),
          welding_process: weldingProcess.trim(),
          base_material: baseMaterial.trim(),
          filler_material: fillerMaterial.trim() || null,
          material_notes: materialNotes.trim() || null,
          thickness_min_mm: parsedMin,
          thickness_max_mm: parsedMax,
          is_approved: isApproved,
          is_active: isActive,
          parameter_limits: parameterLimits,
        });
        setOffset(0);
      } else if (modalMode === 'edit' && editingWps) {
        await updateWps(editingWps.id, {
          revision: revision.trim(),
          welding_process: weldingProcess.trim(),
          base_material: baseMaterial.trim(),
          filler_material: fillerMaterial.trim() || null,
          material_notes: materialNotes.trim() || null,
          thickness_min_mm: parsedMin,
          thickness_max_mm: parsedMax,
          is_approved: isApproved,
          is_active: isActive,
          parameter_limits: parameterLimits,
        });
      }
      setModalMode(null);
      await loadWps();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save WPS.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadWps()} />
      ) : null}

      <SectionPanel
        title="Welding Procedure Specifications (WPS)"
        subtitle={`${total} specification${total === 1 ? '' : 's'} • Configurable units and parameter bounds`}
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-industrial-950 transition hover:bg-amber-400"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Create WPS</span>
          </button>
        }
      >
        {loading && wpsList.length === 0 ? (
          <LoadingStatePanel label="Loading WPS records..." />
        ) : wpsList.length === 0 ? (
          <EmptyStateCard
            title="No WPS Specifications Registered"
            description="Create engineering-authored Welding Procedure Specifications with explicit material, thickness range, and parameter limits."
            phaseNote="Empty Registry"
            icon={<WpsIcon className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-industrial-800 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="pb-3 pr-4">WPS Code</th>
                    <th className="pb-3 pr-4">Process & Material</th>
                    <th className="pb-3 pr-4">Thickness (mm)</th>
                    <th className="pb-3 pr-4">Approval</th>
                    <th className="pb-3 pr-4">Parameters</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-industrial-800/70">
                  {wpsList.map((wps) => (
                    <tr key={wps.id}>
                      <td className="py-3 pr-4">
                        <p className="font-mono text-xs text-amber-300">
                          {wps.wps_code}
                        </p>
                        <p className="text-xs text-slate-400">{wps.revision}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-white">
                          {wps.welding_process} • {wps.base_material}
                        </p>
                        {wps.filler_material ? (
                          <p className="text-xs text-slate-400">
                            Filler: {wps.filler_material}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-200">
                        {wps.thickness_min_mm} – {wps.thickness_max_mm} mm
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge
                            tone={wps.is_approved ? 'connected' : 'degraded'}
                            label={wps.is_approved ? 'Approved' : 'Unapproved'}
                          />
                          {!wps.is_active ? (
                            <StatusBadge tone="neutral" label="Inactive" />
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-300">
                        {Object.keys(wps.parameter_limits).length} configured
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailWps(wps)}
                            className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(wps)}
                            className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationBar
              total={total}
              limit={PAGE_LIMIT}
              offset={offset}
              onOffsetChange={setOffset}
            />
          </>
        )}
      </SectionPanel>

      {detailWps ? (
        <ModalDialog
          title={`WPS • ${detailWps.wps_code} (${detailWps.revision})`}
          subtitle={`${detailWps.welding_process} • ${detailWps.base_material}`}
          onClose={() => setDetailWps(null)}
        >
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                tone={detailWps.is_approved ? 'connected' : 'degraded'}
                label={
                  detailWps.is_approved
                    ? 'Engineering Approved'
                    : 'Unapproved Draft'
                }
              />
              <StatusBadge
                tone={detailWps.is_active ? 'info' : 'neutral'}
                label={detailWps.is_active ? 'Active' : 'Inactive'}
              />
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
                <dt className="text-xs uppercase text-slate-400">
                  Thickness Range
                </dt>
                <dd className="mt-1 font-mono text-slate-100">
                  {detailWps.thickness_min_mm} – {detailWps.thickness_max_mm} mm
                </dd>
              </div>
              <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
                <dt className="text-xs uppercase text-slate-400">
                  Filler Material
                </dt>
                <dd className="mt-1 text-slate-100">
                  {detailWps.filler_material ?? '—'}
                </dd>
              </div>
            </dl>

            {detailWps.material_notes ? (
              <div className="rounded-lg border border-industrial-800 bg-industrial-950 p-3">
                <p className="text-xs uppercase text-slate-400">
                  Material Notes
                </p>
                <p className="mt-1 text-slate-200">{detailWps.material_notes}</p>
              </div>
            ) : null}

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Configured Parameter Limits
              </h4>
              <div className="overflow-x-auto rounded-lg border border-industrial-800">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-industrial-800 bg-industrial-950 text-slate-400">
                    <tr>
                      <th className="px-3 py-2">Parameter</th>
                      <th className="px-3 py-2">Unit</th>
                      <th className="px-3 py-2">Min</th>
                      <th className="px-3 py-2">Max</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-industrial-800">
                    {Object.entries(detailWps.parameter_limits).map(
                      ([paramName, spec]) => (
                        <tr key={paramName}>
                          <td className="px-3 py-2 font-mono text-cyan-300">
                            {paramName}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-300">
                            {spec.unit}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-100">
                            {spec.min}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-100">
                            {spec.max}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </ModalDialog>
      ) : null}

      {modalMode ? (
        <ModalDialog
          title={
            modalMode === 'create'
              ? 'Create Welding Procedure Specification'
              : `Edit WPS • ${editingWps?.wps_code ?? ''}`
          }
          subtitle="Enter explicit engineering limits and units — no defaults are fabricated."
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {formError ? <ErrorStateBanner message={formError} /> : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput
                id="wps_code"
                label="WPS Code"
                value={wpsCode}
                onChange={(e) => setWpsCode(e.target.value)}
                placeholder="e.g. WPS-FCAW-001"
                required
                disabled={modalMode === 'edit'}
                maxLength={64}
              />
              <FormInput
                id="wps_revision"
                label="Revision"
                value={revision}
                onChange={(e) => setRevision(e.target.value)}
                placeholder="e.g. Rev-A"
                required
                maxLength={32}
              />
              <FormInput
                id="welding_process"
                label="Welding Process"
                value={weldingProcess}
                onChange={(e) => setWeldingProcess(e.target.value)}
                placeholder="e.g. FCAW, GMAW, SAW"
                required
                maxLength={64}
              />
              <FormInput
                id="base_material"
                label="Base Material"
                value={baseMaterial}
                onChange={(e) => setBaseMaterial(e.target.value)}
                placeholder="e.g. ASTM A131 Grade AH36"
                required
                maxLength={150}
              />
              <FormInput
                id="filler_material"
                label="Filler Material"
                value={fillerMaterial}
                onChange={(e) => setFillerMaterial(e.target.value)}
                placeholder="e.g. AWS A5.20 E71T-1"
                maxLength={150}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormInput
                  id="thickness_min_mm"
                  label="Min Thickness (mm)"
                  type="number"
                  step="any"
                  min="0.01"
                  value={thicknessMin}
                  onChange={(e) => setThicknessMin(e.target.value)}
                  required
                />
                <FormInput
                  id="thickness_max_mm"
                  label="Max Thickness (mm)"
                  type="number"
                  step="any"
                  min="0.01"
                  value={thicknessMax}
                  onChange={(e) => setThicknessMax(e.target.value)}
                  required
                />
              </div>
            </div>

            <FormTextarea
              id="material_notes"
              label="Material Notes"
              value={materialNotes}
              onChange={(e) => setMaterialNotes(e.target.value)}
              rows={2}
            />

            <div className="space-y-3 rounded-lg border border-industrial-800 bg-industrial-950/60 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Parameter Limits <span className="text-amber-400">*</span>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Specify parameter name, unit, minimum, and maximum.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setParamRows((prev) => [...prev, createEmptyParameterRow()])
                  }
                  className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                >
                  + Add Parameter
                </button>
              </div>

              {paramRows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-industrial-800 bg-industrial-900 p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <FormInput
                      label="Parameter"
                      value={row.name}
                      onChange={(e) => updateParamRow(idx, 'name', e.target.value)}
                      placeholder="e.g. arc_voltage"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <FormInput
                      label="Unit"
                      value={row.unit}
                      onChange={(e) => updateParamRow(idx, 'unit', e.target.value)}
                      placeholder="V"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <FormInput
                      label="Min"
                      type="number"
                      step="any"
                      value={row.min}
                      onChange={(e) => updateParamRow(idx, 'min', e.target.value)}
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <FormInput
                      label="Max"
                      type="number"
                      step="any"
                      value={row.max}
                      onChange={(e) => updateParamRow(idx, 'max', e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex items-end sm:col-span-2">
                    <button
                      type="button"
                      disabled={paramRows.length === 1}
                      onClick={() =>
                        setParamRows((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="w-full rounded-lg border border-industrial-700 px-2 py-2 text-xs text-slate-300 hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="checkbox"
                  checked={isApproved}
                  onChange={(e) => setIsApproved(e.target.checked)}
                  className="h-4 w-4 rounded border-industrial-700 bg-industrial-950 text-amber-500"
                />
                <span>Engineering approved</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-industrial-700 bg-industrial-950 text-amber-500"
                />
                <span>Active for joint assignment</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-industrial-800 pt-4">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg border border-industrial-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-industrial-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-industrial-950 transition hover:bg-amber-400 disabled:opacity-50"
              >
                {submitting
                  ? 'Saving...'
                  : modalMode === 'create'
                    ? 'Create WPS'
                    : 'Save Changes'}
              </button>
            </div>
          </form>
        </ModalDialog>
      ) : null}
    </div>
  );
}
