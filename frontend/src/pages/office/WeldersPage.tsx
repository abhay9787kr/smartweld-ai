import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { PlusIcon, WelderIcon } from '../../components/common/Icons';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ErrorStateBanner,
  FormInput,
  FormTextarea,
  LoadingStatePanel,
  ModalDialog,
  PaginationBar,
  SectionPanel,
  formatDateTime,
} from '../../components/office/RegistryPrimitives';
import {
  createWelder,
  listWelders,
  updateWelder,
} from '../../services/registryService';
import type { Welder } from '../../types/registry';

const PAGE_LIMIT = 10;

export function WeldersPage() {
  const [welders, setWelders] = useState<Welder[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingWelder, setEditingWelder] = useState<Welder | null>(null);
  const [welderCode, setWelderCode] = useState('');
  const [name, setName] = useState('');
  const [qualificationReference, setQualificationReference] = useState('');
  const [qualificationDetails, setQualificationDetails] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadWelders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await listWelders({ limit: PAGE_LIMIT, offset });
      setWelders(page.items);
      setTotal(page.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load welders.');
    } finally {
      setLoading(false);
    }
  }, [offset]);

  useEffect(() => {
    void loadWelders();
  }, [loadWelders]);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingWelder(null);
    setWelderCode('');
    setName('');
    setQualificationReference('');
    setQualificationDetails('');
    setIsActive(true);
    setFormError(null);
  };

  const openEditModal = (welder: Welder) => {
    setModalMode('edit');
    setEditingWelder(welder);
    setWelderCode(welder.welder_code);
    setName(welder.name);
    setQualificationReference(welder.qualification_reference ?? '');
    setQualificationDetails(welder.qualification_details ?? '');
    setIsActive(welder.is_active);
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      if (modalMode === 'create') {
        await createWelder({
          welder_code: welderCode.trim(),
          name: name.trim(),
          qualification_reference: qualificationReference.trim() || null,
          qualification_details: qualificationDetails.trim() || null,
          is_active: isActive,
        });
        setOffset(0);
      } else if (modalMode === 'edit' && editingWelder) {
        await updateWelder(editingWelder.id, {
          name: name.trim(),
          qualification_reference: qualificationReference.trim() || null,
          qualification_details: qualificationDetails.trim() || null,
          is_active: isActive,
        });
      }
      setModalMode(null);
      await loadWelders();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save welder record.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadWelders()} />
      ) : null}

      <SectionPanel
        title="Certified Welders Registry"
        subtitle={`${total} registered operator${total === 1 ? '' : 's'}`}
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-industrial-950 transition hover:bg-amber-400"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Register Welder</span>
          </button>
        }
      >
        {loading && welders.length === 0 ? (
          <LoadingStatePanel label="Loading welder records..." />
        ) : welders.length === 0 ? (
          <EmptyStateCard
            title="No Welders Registered"
            description="Register certified welders and their qualification references before assigning them to weld joints."
            phaseNote="Empty Registry"
            icon={<WelderIcon className="h-5 w-5" />}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-industrial-800 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="pb-3 pr-4">Welder Code</th>
                    <th className="pb-3 pr-4">Name</th>
                    <th className="pb-3 pr-4">Qualification Reference</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Updated</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-industrial-800/70">
                  {welders.map((welder) => (
                    <tr key={welder.id}>
                      <td className="py-3 pr-4 font-mono text-xs text-amber-300">
                        {welder.welder_code}
                      </td>
                      <td className="py-3 pr-4 font-medium text-white">
                        {welder.name}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-mono text-xs text-slate-200">
                          {welder.qualification_reference ?? '—'}
                        </p>
                        {welder.qualification_details ? (
                          <p className="mt-0.5 text-xs text-slate-400">
                            {welder.qualification_details}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge
                          tone={welder.is_active ? 'connected' : 'neutral'}
                          label={welder.is_active ? 'Active' : 'Inactive'}
                        />
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-400">
                        {formatDateTime(welder.updated_at)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(welder)}
                          className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500"
                        >
                          Edit
                        </button>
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

      {modalMode ? (
        <ModalDialog
          title={
            modalMode === 'create'
              ? 'Register Welder'
              : `Edit Welder • ${editingWelder?.welder_code ?? ''}`
          }
          subtitle="Use inactive status rather than deleting traceability history."
          onClose={() => setModalMode(null)}
        >
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {formError ? <ErrorStateBanner message={formError} /> : null}

            <FormInput
              id="welder_code"
              label="Welder Code"
              value={welderCode}
              onChange={(e) => setWelderCode(e.target.value)}
              placeholder="e.g. WLD-042"
              required
              disabled={modalMode === 'edit'}
              maxLength={64}
            />
            <FormInput
              id="welder_name"
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. A. Nair"
              required
              maxLength={200}
            />
            <FormInput
              id="qualification_reference"
              label="Qualification Reference"
              value={qualificationReference}
              onChange={(e) => setQualificationReference(e.target.value)}
              placeholder="e.g. ISO-9606-1-136-P-BW"
              maxLength={128}
            />
            <FormTextarea
              id="qualification_details"
              label="Qualification Details"
              value={qualificationDetails}
              onChange={(e) => setQualificationDetails(e.target.value)}
              placeholder="Processes, positions, thickness/material scope..."
              rows={3}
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
                    ? 'Register Welder'
                    : 'Save Changes'}
              </button>
            </div>
          </form>
        </ModalDialog>
      ) : null}
    </div>
  );
}
