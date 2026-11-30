import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BackendStatusIndicator,
  useBackendHealth,
} from '../components/common/BackendStatusIndicator';
import {
  CloseIcon,
  InspectionIcon,
  MachineIcon,
  MenuIcon,
  OverviewIcon,
  ReportsIcon,
  SettingsIcon,
  ShipJointIcon,
  StationIcon,
  TraceabilityIcon,
  WelderIcon,
  WpsIcon,
} from '../components/common/Icons';
import type { OfficeNavItem, OfficeSectionId } from '../types/office';

interface NavEntry extends OfficeNavItem {
  icon: ReactNode;
}

const OFFICE_NAV_ITEMS: NavEntry[] = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/office',
    description: 'Centralized platform summary, registry totals, and server readiness.',
    icon: <OverviewIcon className="h-4 w-4" />,
  },
  {
    id: 'ships-joints',
    label: 'Ships & Joints',
    path: '/office/ships-joints',
    description: 'Vessel projects, structural weld joints, and inspector decisions.',
    icon: <ShipJointIcon className="h-4 w-4" />,
  },
  {
    id: 'stations',
    label: 'Welding Stations',
    path: '/office/stations',
    description: 'Registered shop-floor stations and authentic heartbeat state.',
    icon: <StationIcon className="h-4 w-4" />,
  },
  {
    id: 'welders',
    label: 'Welders',
    path: '/office/welders',
    description: 'Certified welding operators and qualification references.',
    icon: <WelderIcon className="h-4 w-4" />,
  },
  {
    id: 'machines',
    label: 'Machines',
    path: '/office/machines',
    description: 'Welding power sources and calibration schedules.',
    icon: <MachineIcon className="h-4 w-4" />,
  },
  {
    id: 'wps',
    label: 'WPS Procedures',
    path: '/office/wps',
    description: 'Welding Procedure Specifications and configurable parameter limits.',
    icon: <WpsIcon className="h-4 w-4" />,
  },
  {
    id: 'ai-inspection',
    label: 'AI Inspection',
    path: '/office/ai-inspection',
    description: 'Automated visual weld inspection queue (pending future phase).',
    icon: <InspectionIcon className="h-4 w-4" />,
  },
  {
    id: 'traceability',
    label: 'Traceability',
    path: '/office/traceability',
    description: 'End-to-end joint, welder, and parameter audit ledger.',
    icon: <TraceabilityIcon className="h-4 w-4" />,
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/office/reports',
    description: 'Quality compliance summaries and exportable records.',
    icon: <ReportsIcon className="h-4 w-4" />,
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/office/settings',
    description: 'Central server connection settings and current platform scope.',
    icon: <SettingsIcon className="h-4 w-4" />,
  },
];

function resolveActiveSection(pathname: string): OfficeNavItem {
  if (pathname.startsWith('/office/ships') || pathname.startsWith('/office/joints')) {
    return OFFICE_NAV_ITEMS[1];
  }
  const matched = OFFICE_NAV_ITEMS.slice(1).find((item) =>
    pathname.startsWith(item.path),
  );
  return matched ?? OFFICE_NAV_ITEMS[0];
}

export function OfficeLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { snapshot, isRefreshing, refresh } = useBackendHealth();
  const location = useLocation();
  const activeSection = resolveActiveSection(location.pathname);

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Central office navigation" className="flex flex-col gap-1">
      {OFFICE_NAV_ITEMS.map((item) => (
        <NavLink
          key={item.id}
          to={item.path}
          end={item.id === 'overview'}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive
                ? 'border border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border border-transparent text-slate-300 hover:bg-industrial-800/80 hover:text-white'
            }`
          }
        >
          {item.icon}
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-industrial-950 text-slate-100 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col justify-between overflow-y-auto border-r border-industrial-800 bg-industrial-900/95 p-5 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div>
          <div className="border-b border-industrial-800 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 font-mono text-sm font-bold text-industrial-950">
                SW
              </span>
              <div>
                <p className="text-sm font-bold tracking-wide text-white">
                  SmartWeld AI
                </p>
                <p className="text-xs text-slate-400">
                  Central Office • Team Vaidyax
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4">{renderNavLinks()}</div>
        </div>

        <div className="mt-4 space-y-2.5 border-t border-industrial-800 pt-4">
          <div className="rounded-lg border border-industrial-700/80 bg-industrial-950/80 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Workstation Preview
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Open the high-contrast shop-floor unit shell.
            </p>
            <Link
              to="/station/demo"
              className="mt-2.5 inline-flex w-full items-center justify-center rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
            >
              Open Demo Station →
            </Link>
          </div>
          <p className="text-[11px] text-slate-500">
            Core Registry Active • Local Monorepo
          </p>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col justify-between overflow-y-auto border-r border-industrial-800 bg-industrial-900 p-5">
            <div>
              <div className="flex items-center justify-between border-b border-industrial-800 pb-4">
                <span className="text-sm font-bold text-white">
                  SmartWeld AI Office
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-industrial-800"
                >
                  <CloseIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4">
                {renderNavLinks(() => setMobileMenuOpen(false))}
              </div>
            </div>
            <Link
              to="/station/demo"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-4 inline-flex w-full items-center justify-center rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3 py-2.5 text-xs font-semibold text-cyan-300"
            >
              Open Demo Station →
            </Link>
          </div>
        </div>
      ) : null}

      {/* Main workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-industrial-800 bg-industrial-950/90 px-4 py-3.5 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-industrial-700 bg-industrial-900 text-slate-200 lg:hidden"
              >
                <MenuIcon className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-base font-semibold text-white sm:text-lg">
                  {activeSection.label}
                </h1>
                <p className="text-xs text-slate-400">
                  {activeSection.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <BackendStatusIndicator
                snapshot={snapshot}
                isRefreshing={isRefreshing}
                onRefresh={() => void refresh()}
              />
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet
            context={{
              snapshot,
              isRefreshing,
              refresh,
              activeSection: activeSection.id as OfficeSectionId,
            }}
          />
        </main>
      </div>
    </div>
  );
}
