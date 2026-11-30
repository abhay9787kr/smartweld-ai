import { useCallback, useEffect, useState } from 'react';
import { EmptyStateCard } from '../../components/common/EmptyStateCard';
import { ReportsIcon } from '../../components/common/Icons';
import { MetricPlaceholderCard } from '../../components/common/MetricPlaceholderCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  ErrorStateBanner,
  LoadingStatePanel,
  SectionPanel,
} from '../../components/office/RegistryPrimitives';
import { listJoints, listShips, listWps } from '../../services/registryService';

interface ReportReadinessSummary {
  totalShips: number;
  approvedWps: number;
  unapprovedWps: number;
  acceptedJoints: number;
  awaitingInspection: number;
  totalJoints: number;
}

export function ReportsPage() {
  const [data, setData] = useState<ReportReadinessSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        shipsPage,
        approvedWpsPage,
        unapprovedWpsPage,
        jointsPage,
        acceptedPage,
        awaitingPage,
      ] = await Promise.all([
        listShips({ limit: 1, offset: 0 }),
        listWps({ limit: 1, offset: 0, is_approved: true }),
        listWps({ limit: 1, offset: 0, is_approved: false }),
        listJoints({ limit: 1, offset: 0 }),
        listJoints({ limit: 1, offset: 0, status: 'ACCEPTED' }),
        listJoints({ limit: 1, offset: 0, status: 'AWAITING_INSPECTION' }),
      ]);

      setData({
        totalShips: shipsPage.total,
        approvedWps: approvedWpsPage.total,
        unapprovedWps: unapprovedWpsPage.total,
        totalJoints: jointsPage.total,
        acceptedJoints: acceptedPage.total,
        awaitingInspection: awaitingPage.total,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load report summary.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  return (
    <div className="space-y-6">
      {error ? (
        <ErrorStateBanner message={error} onRetry={() => void loadSummary()} />
      ) : null}

      {loading && !data ? (
        <LoadingStatePanel label="Computing live registry quality metrics..." />
      ) : (
        <div className="sw-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricPlaceholderCard
            label="Approved WPS Procedures"
            value={String(data?.approvedWps ?? '—')}
            sublabel={
              data
                ? `${data.unapprovedWps} unapproved draft(s)`
                : 'Procedure readiness'
            }
            accent="teal"
          />
          <MetricPlaceholderCard
            label="Awaiting Inspection"
            value={String(data?.awaitingInspection ?? '—')}
            sublabel="Pending QA inspector decision"
          />
          <MetricPlaceholderCard
            label="Inspector-Accepted Joints"
            value={String(data?.acceptedJoints ?? '—')}
            sublabel={
              data
                ? `Out of ${data.totalJoints} total joints`
                : 'Sign-off summary'
            }
            accent="lime"
          />
          <MetricPlaceholderCard
            label="Telemetry & Defect Exports"
            value="—"
            sublabel="Export pipeline not yet implemented"
          />
        </div>
      )}

      <SectionPanel
        title="Compliance Dossiers & Export Center"
        subtitle="Hull inspection packages and weld quality summaries"
        actions={
          <StatusBadge
            tone="not_implemented"
            label="Export Pipeline: Not Yet Implemented"
          />
        }
      >
        <EmptyStateCard
          title="Automated Compliance Exports Pending Telemetry & AI"
          description="Live registry counts above reflect PostgreSQL state across ships, WPS procedures, and joint sign-offs. Exportable PDF/CSV hull weld dossiers will be enabled once sensor logs and weld image archives are connected."
          phaseNote="Export Generation Pending"
          icon={<ReportsIcon className="h-5 w-5" />}
        />
      </SectionPanel>
    </div>
  );
}
