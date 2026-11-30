import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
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
  SearchFilterInput,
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
  const [search, setSearch] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<'all' | 'approved' | 'unapproved'>('all');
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
      const page = await listWps({
        limit: PAGE_LIMIT,
        offset,
        is_approved:
          approvalFilter === 'all' ? undefined : approvalFilter === 'approved',
      });
      setWpsList(page.items);
      setTotal(page.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load WPS specifications.',
      );
    } finally {
      setLoading(false);
    }
  }, [offset, approvalFilter]);

  useEffect(() => {
    void loadWps();
  }, [loadWps]);

  const filteredWps = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return wpsList;
    }
    return wpsList.filter(
      (w) =>
        w.wps_code.toLowerCase().includes(query) ||
        w.welding_process.toLowerCase().includes(query) ||
        w.base_material.toLowerCase().includes(query),
    );
  }, [wpsList, search]);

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
        subtitle={`${total} specification${total === 1 ? '' : 's'} • Engineering-defined parameter limits and units`}
        actions={
          <>
            <SearchFilterInput
              value={search}
              onChange={setSearch}
              placeholder="Filter code, process, steel..."
              ariaLabel="Filter WPS specifications"
            />
            <select
              aria-label="Filter WPS by approval status"
              value={approvalFilter}
              onChange={(e) => {
                setApprovalFilter(e.target.value as 'all' | 'approved' | 'unapproved');
                setOffset(0);
              }}
              className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs text-graphite focus:border-graphite focus:outline-none"
            >
              <option value="all">All Procedures</option>
              <option value="approved">Approved Only</option>
              <option value="unapproved">Unapproved Only</option>
            </select>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-graphite px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-graphite-800"
            >
              <PlusIcon className="h-3.5 w-3.5 text-lime" />
              <span>Create WPS</span>
            </button>
          </>
        }
      >
        {loading && wpsList.length === 0 ? (
          <LoadingStatePanel label="Loading WPS records..." />
        ) : filteredWps.length === 0 ? (
          <EmptyStateCard
            title={
              wpsList.length === 0
                ? 'No WPS Specifications Registered'
                : 'No Matching WPS Records'
            }
            description={
              wpsList.length === 0
                ? 'Create engineering-authored Welding Procedure Specifications with explicit material, thickness range, and parameter limits.'
                : 'Adjust your search query or approval filter.'
            }
            phaseNote={wpsList.length === 0 ? 'Empty Registry' : 'No Matches'}
            icon={<WpsIcon className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-canvas-border text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="pb-3 pr-4">WPS Code</th>
                    <th className="pb-3 pr-4">Process & Material</th>
                    <th className="pb-3 pr-4">Thickness (mm)</th>
                    <th className="pb-3 pr-4">Approval</th>
                    <th className="pb-3 pr-4">Parameters</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-canvas-border">
                  {filteredWps.map((wps) => (
                    <tr key={wps.id} className="hover:bg-canvas/60">
                      <td className="py-3 pr-4">
                        <p className="font-mono text-xs font-semibold text-graphite">
                          {wps.wps_code}
                        </p>
                        <p className="text-xs text-slate-500">{wps.revision}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-graphite">
                          {wps.welding_process} • {wps.base_material}
                        </p>
                        {wps.filler_material ? (
                          <p className="text-xs text-slate-500">
                            Filler: {wps.filler_material}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-graphite-700 tabular-nums">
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
                      <td className="py-3 pr-4 font-mono text-xs text-graphite-600 tabular-nums">
                        {Object.keys(wps.parameter_limits).length} configured
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailWps(wps)}
                            className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:border-graphite-600 hover:bg-canvas"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(wps)}
                            className="rounded-md border border-canvas-border bg-white px-3 py-1.5 text-xs font-medium text-graphite transition hover:border-graphite-600 hover:bg-canvas"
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
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">
                  Thickness Range
                </dt>
                <dd className="mt-1 font-mono text-graphite tabular-nums">
                  {detailWps.thickness_min_mm} – {detailWps.thickness_max_mm} mm
                </dd>
              </div>
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <dt className="text-[11px] font-semibold uppercase text-slate-500">
                  Filler Material
                </dt>
                <dd className="mt-1 text-graphite">
                  {detailWps.filler_material ?? '—'}
                </dd>
              </div>
            </dl>

            {detailWps.material_notes ? (
              <div className="rounded-md border border-canvas-border bg-canvas/50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Material Notes
                </p>
                <p className="mt-1 text-graphite-700">{detailWps.material_notes}</p>
              </div>
            ) : null}

            <div>
              <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Configured Parameter Limits
              </h4>
              <div className="overflow-x-auto rounded-md border border-canvas-border">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-canvas-border bg-canvas text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Parameter</th>
                      <th className="px-3 py-2">Unit</th>
                      <th className="px-3 py-2">Min</th>
                      <th className="px-3 py-2">Max</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-canvas-border">
                    {Object.entries(detailWps.parameter_limits).map(
                      ([paramName, spec]) => (
                        <tr key={paramName}>
                          <td className="px-3 py-2 font-mono font-medium text-teal-ink">
                            {paramName}
                          </td>
                          <td className="px-3 py-2 font-mono text-graphite-600">
                            {spec.unit}
                          </td>
                          <td className="px-3 py-2 font-mono text-graphite tabular-nums">
                            {spec.min}
                          </td>
                          <td className="px-3 py-2 font-mono text-graphite tabular-nums">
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
          subtitle="Enter explicit engineering limits and units — no universal limits are invented."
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

            <div className="space-y-3 rounded-md border border-canvas-border bg-canvas/50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-graphite">
                    Parameter Limits <span className="text-red-600">*</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Specify parameter name, unit, minimum, and maximum.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setParamRows((prev) => [...prev, createEmptyParameterRow()])
                  }
                  className="rounded-md border border-teal/50 bg-teal-soft px-2.5 py-1 text-xs font-semibold text-teal-ink hover:bg-teal/20"
                >
                  + Add Parameter
                </button>
              </div>

              {paramRows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-md border border-canvas-border bg-white p-3 sm:grid-cols-12"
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
                      className="w-full rounded-md border border-canvas-border px-2 py-2 text-xs text-graphite-600 hover:border-red-300 hover:text-red-700 disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-graphite-700">
                <input
                  type="checkbox"
                  checked={isApproved}
                  onChange={(e) => setIsApproved(e.target.checked)}
                  className="h-4 w-4 rounded border-canvas-strong text-graphite focus:ring-teal"
                />
                <span>Engineering approved</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-graphite-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-canvas-strong text-graphite focus:ring-teal"
                />
                <span>Active for joint assignment</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-canvas-border pt-4">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-md border border-canvas-border px-4 py-2 text-xs font-semibold text-graphite-700 hover:bg-canvas"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-graphite px-4 py-2 text-xs font-semibold text-white transition hover:bg-graphite-800 disabled:opacity-50"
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
