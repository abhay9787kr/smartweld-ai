import { Navigate, Route, Routes } from 'react-router-dom';
import { OfficeLayout } from '../layouts/OfficeLayout';
import { StationLayout } from '../layouts/StationLayout';
import { NotFoundPage } from '../pages/NotFoundPage';
import { AiInspectionPage } from '../pages/office/AiInspectionPage';
import { OverviewPage } from '../pages/office/OverviewPage';
import { ReportsPage } from '../pages/office/ReportsPage';
import { SettingsPage } from '../pages/office/SettingsPage';
import { ShipsJointsPage } from '../pages/office/ShipsJointsPage';
import { StationsPage } from '../pages/office/StationsPage';
import { TraceabilityPage } from '../pages/office/TraceabilityPage';
import { StationConsolePage } from '../pages/station/StationConsolePage';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/office" replace />} />

      <Route path="/office" element={<OfficeLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="stations" element={<StationsPage />} />
        <Route path="ships-joints" element={<ShipsJointsPage />} />
        <Route path="ai-inspection" element={<AiInspectionPage />} />
        <Route path="traceability" element={<TraceabilityPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="/station" element={<Navigate to="/station/demo" replace />} />
      <Route path="/station/:stationId" element={<StationLayout />}>
        <Route index element={<StationConsolePage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
