import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { MachineIcon, PlusIcon } from '../../components/common/Icons';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ErrorStateBanner,
  FormInput,
  FormTextarea,
  LoadingStatePanel,
  ModalDialog,
  PaginationBar,
  SectionPanel,
  formatDateShort,
} from '../../components/office/RegistryPrimitives';
import {
  createMachine,
  listMachines,
  updateMachine,
} from '../../services/registryService';
import type { WeldingMachine } from '../../types/registry';

const PAGE_LIMIT = 10;

function toDateInputValue(iso: string | null): string {
  if (!iso) {
    return '';
  }
  return iso.slice(0, 10);
}

export function MachinesPage() {
  const [machines, setMachines] = useState<WeldingMachine[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingMachine, setEditingMachine] = useState<WeldingMachine | null>(
    null,
  );
  const [machineCode, setMachineCode] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [machineType, setMachineType] = useState('');
  const [calibrationCertificate, setCalibrationCertificate] = useState('');
  const [calibrationDueDate, setCalibrationDueDate] = useState('');
  const [calibrationNotes, setCalibrationNotes] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadMachines = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await listMachines({ limit: PAGE_LIMIT, offset });
      setMachines(page.items);
      setTotal(page.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load welding machines.',
      );
    } finally {
      setLoading(false);
    }
  }, [offset]);

  useEffect(() => {
    void loadMachines();
  }, [loadMachines]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingMachine(null);
    setMachineCode('');
    setMake('');
    setModel('');
    setMachineType('');
    setCalibrationCertificate('');
    setCalibrationDueDate('');
    setCalibrationNotes('');
    setIsActive(true);
    setFormError(null);
  };

  const openEditModal = (machine: WeldingMachine) => {
    setModalMode('edit');
    setEditingMachine(machine);
    setMachineCode(machine.machine_code);
    setMake(machine.make);
    setModel(machine.model);
    setMachineType(machine.machine_type);
    setCalibrationCertificate(machine.calibration_certificate ?? '');
    setCalibrationDueDate(toDateInputValue(machine.calibration_due_at));
    setCalibrationNotes(machine.calibration_notes ?? '');
    setIsActive(machine.is_active);
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);

    const calibrationDueIso = calibrationDueDate
      ? `${calibrationDueDate}T00:00:00Z`
      : null;

    try {
      if (modalMode === 'create') {
        await createMachine({
          machine_code: machineCode.trim(),
          make: make.trim(),
          model: model.trim(),
          machine_type: machineType.trim(),
          calibration_certificate: calibrationCertificate.trim() || null,
          calibration_due_at: calibrationDueIso,
          calibration_notes: calibrationNotes.trim() || null,
          is_active: isActive,
        });
        setOffset(0);
      } else if (modalMode === 'edit' && editingMachine) {
        await updateMachine(editingMachine.id, {
          make: make.trim(),
          model: model.trim(),
          machine_type: machineType.trim(),
          calibration_certificate: calibrationCertificate.trim() || null,
          calibration_due_at: calibrationDueIso,
          calibration_notes: calibrationNotes.trim() || null,
          is_active: isActive,
        });
      }
      setModalMode(null);
      await loadMachines();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save welding machine.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadMachines()} />
      ) : null}

      <SectionPanel
        title="Welding Machines Registry"
        subtitle={`${total} registered machine${total === 1 ? '' : 's'}`}
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-industrial-950 transition hover:bg-amber-400"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Register Machine</span>
          </button>
        }
      >
        {loading && machines.length === 0 ? (
          <LoadingStatePanel label="Loading welding machines..." />
        ) : machines.length === 0 ? (
          <EmptyStateCard
            title="No Welding Machines Registered"
            description="Register welding power sources with make, model, type, and calibration due dates."
            phaseNote="Empty Registry"
            icon={<MachineIcon className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-industrial-800 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="pb-3 pr-4">Machine Code</th>
                    <th className="pb-3 pr-4">Make & Model</th>
                    <th className="pb-3 pr-4">Type</th>
                    <th className="pb-3 pr-4">Calibration</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-industrial-800/70">
                  {machines.map((machine) => {
                    const isPastDue =
                      machine.calibration_due_at !== null &&
                      new Date(machine.calibration_due_at).getTime() < Date.now();
                    return (
                      <tr key={machine.id}>
                        <td className="py-3 pr-4 font-mono text-xs text-amber-300">
                          {machine.machine_code}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-white">
                            {machine.make} {machine.model}
                          </p>
                          {machine.calibration_notes ? (
                            <p className="mt-0.5 text-xs text-slate-400">
                              {machine.calibration_notes}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-3 pr-4 text-slate-300">
                          {machine.machine_type}
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          <p className="font-mono text-slate-200">
                            Cert: {machine.calibration_certificate ?? '—'}
                          </p>
                          <p
                            className={`mt-0.5 ${
                              isPastDue ? 'text-amber-300' : 'text-slate-400'
                            }`}
                          >
                            Due: {formatDateShort(machine.calibration_due_at)}
                            {isPastDue ? ' (Overdue)' : ''}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge
                            tone={machine.is_active ? 'connected' : 'neutral'}
                            label={machine.is_active ? 'Active' : 'Inactive'}
                          />
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openEditModal(machine)}
                            className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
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

      {modalMode ? (
        <ModalDialog
          title={
            modalMode === 'create'
              ? 'Register Welding Machine'
              : `Edit Machine • ${editingMachine?.machine_code ?? ''}`
          }
          subtitle="Track power source assets and calibration certificates."
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {formError ? <ErrorStateBanner message={formError} /> : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput
                id="machine_code"
                label="Machine Code"
                value={machineCode}
                onChange={(e) => setMachineCode(e.target.value)}
                placeholder="e.g. MCH-LINC-07"
                required
                disabled={modalMode === 'edit'}
                maxLength={64}
              />
              <FormInput
                id="machine_type"
                label="Machine Type"
                value={machineType}
                onChange={(e) => setMachineType(e.target.value)}
                placeholder="e.g. Multi-Process Inverter"
                required
                maxLength={100}
              />
              <FormInput
                id="machine_make"
                label="Make"
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="e.g. Lincoln Electric"
                required
                maxLength={120}
              />
              <FormInput
                id="machine_model"
                label="Model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. Power Wave S500"
                required
                maxLength={120}
              />
              <FormInput
                id="calibration_certificate"
                label="Calibration Certificate"
                value={calibrationCertificate}
                onChange={(e) => setCalibrationCertificate(e.target.value)}
                placeholder="e.g. CAL-2026-0091"
                maxLength={128}
              />
              <FormInput
                id="calibration_due"
                label="Calibration Due Date"
                type="date"
                value={calibrationDueDate}
                onChange={(e) => setCalibrationDueDate(e.target.value)}
              />
            </div>

            <FormTextarea
              id="calibration_notes"
              label="Calibration Notes"
              value={calibrationNotes}
              onChange={(e) => setCalibrationNotes(e.target.value)}
              placeholder="Optional calibration scope or remarks..."
              rows={2}
            />

            <label className="flex items-center gap-2.5 text-sm text-slate-200">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-industrial-700 bg-industrial-950 text-amber-500"
              />
              <span>Active for weld joint assignment</span>
            </label>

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
                    ? 'Register Machine'
                    : 'Save Changes'}
              </button>
            </div>
          </form>
        </ModalDialog>
      ) : null}
    </div>
  );
}
