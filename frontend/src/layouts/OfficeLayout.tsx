import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BackendStatusIndicator,
  useBackendHealth,
} from '../components/common/BackendStatusIndicator';
import {
  ArrowRightIcon,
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
  group: 'operations' | 'registry' | 'insights';
}

const OFFICE_NAV_ITEMS: NavEntry[] = [
  {
    id: 'overview',
    label: 'Overview',
    path: '/office',
    description: 'Centralized registry telemetry, joint lifecycle distribution, and API health.',
    icon: <OverviewIcon className="h-4 w-4" />,
    group: 'operations',
  },
  {
    id: 'ships-joints',
    label: 'Ships & Joints',
    path: '/office/ships-joints',
    description: 'Vessel projects, structural weld joints, and inspector-controlled acceptance.',
    icon: <ShipJointIcon className="h-4 w-4" />,
    group: 'registry',
  },
  {
    id: 'stations',
    label: 'Welding Stations',
    path: '/office/stations',
    description: 'Registered shop-floor stations and authentic heartbeat status.',
    icon: <StationIcon className="h-4 w-4" />,
    group: 'registry',
  },
  {
    id: 'welders',
    label: 'Welders',
    path: '/office/welders',
    description: 'Certified welding operators and qualification references.',
    icon: <WelderIcon className="h-4 w-4" />,
    group: 'registry',
  },
  {
    id: 'machines',
    label: 'Machines',
    path: '/office/machines',
    description: 'Welding power sources and calibration certificate schedules.',
    icon: <MachineIcon className="h-4 w-4" />,
    group: 'registry',
  },
  {
    id: 'wps',
    label: 'WPS Procedures',
    path: '/office/wps',
    description: 'Welding Procedure Specifications and configurable parameter limits.',
    icon: <WpsIcon className="h-4 w-4" />,
    group: 'registry',
  },
  {
    id: 'ai-inspection',
    label: 'AI Inspection',
    path: '/office/ai-inspection',
    description: 'Post-weld photograph intake workspace (inference pipeline pending).',
    icon: <InspectionIcon className="h-4 w-4" />,
    group: 'insights',
  },
  {
    id: 'traceability',
    label: 'Traceability',
    path: '/office/traceability',
    description: 'Recorded ship, joint, WPS, and inspector sign-off chains.',
    icon: <TraceabilityIcon className="h-4 w-4" />,
    group: 'insights',
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/office/reports',
    description: 'Quality readiness metrics and future compliance export center.',
    icon: <ReportsIcon className="h-4 w-4" />,
    group: 'insights',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/office/settings',
    description: 'Central server connection endpoints and capability boundaries.',
    icon: <SettingsIcon className="h-4 w-4" />,
    group: 'insights',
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

const NAV_GROUPS: Array<{ key: NavEntry['group']; label: string }> = [
  { key: 'operations', label: 'Workspace' },
  { key: 'registry', label: 'Core Registry' },
  { key: 'insights', label: 'Quality & System' },
];

export function OfficeLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { snapshot, isRefreshing, refresh } = useBackendHealth();
  const location = useLocation();
  const activeSection = resolveActiveSection(location.pathname);

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Central office navigation" className="space-y-5">
      {NAV_GROUPS.map((group) => {
        const items = OFFICE_NAV_ITEMS.filter((item) => item.group === group.key);
        return (
          <div key={group.key}>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              {group.label}
            </p>
            <div className="flex flex-col gap-0.5">
              {items.map((item) => (
                <NavLink
                  key={item.id}
                  to={item.path}
                  end={item.id === 'overview'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-white/[0.1] text-white'
                        : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`absolute inset-y-1.5 left-0 w-[2.5px] rounded-full transition-opacity ${
                          isActive ? 'bg-lime opacity-100' : 'opacity-0'
                        }`}
                        aria-hidden="true"
                      />
                      <span className={isActive ? 'text-lime' : 'text-slate-400 group-hover:text-slate-200'}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas text-graphite lg:flex">
      {/* Graphite sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-graphite-800 bg-graphite px-4 py-5 text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div>
          <div className="border-b border-graphite-800 pb-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-lime font-mono text-xs font-bold text-graphite">
                SW
              </span>
              <div>
                <p className="text-sm font-semibold tracking-tight text-white">
                  SmartWeld AI
                </p>
                <p className="text-[11px] text-slate-400">
                  Team Vaidyax • Office
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5">{renderNavLinks()}</div>
        </div>

        <div className="mt-6 space-y-3 border-t border-graphite-800 pt-4">
          <div className="rounded-md border border-graphite-800 bg-graphite-950 p-3">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-teal">
                Operator Terminal
              </p>
              <span className="font-mono text-[10px] text-slate-400">DEMO</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Launch high-contrast shop-floor unit view.
            </p>
            <Link
              to="/station/demo"
              className="mt-2.5 inline-flex w-full items-center justify-between rounded-md border border-teal/40 bg-teal/10 px-2.5 py-1.5 text-xs font-medium text-teal transition hover:bg-teal/20"
            >
              <span>Open Station</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="px-1 font-mono text-[10px] text-slate-500">
            V1.0 • POSTGRESQL REGISTRY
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
            className="sw-modal-backdrop fixed inset-0 bg-graphite/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="sw-modal-panel relative z-10 flex w-72 max-w-[85vw] flex-col justify-between overflow-y-auto border-r border-graphite-800 bg-graphite p-5 text-white">
            <div>
              <div className="flex items-center justify-between border-b border-graphite-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-lime font-mono text-xs font-bold text-graphite">
                    SW
                  </span>
                  <span className="text-sm font-semibold text-white">
                    SmartWeld AI
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-md p-1.5 text-slate-300 hover:bg-graphite-800"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4">
                {renderNavLinks(() => setMobileMenuOpen(false))}
              </div>
            </div>
            <Link
              to="/station/demo"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-4 inline-flex w-full items-center justify-between rounded-md border border-teal/40 bg-teal/10 px-3 py-2 text-xs font-medium text-teal"
            >
              <span>Open Demo Station</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ) : null}

      {/* Main neutral workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-canvas-border bg-canvas/90 px-4 py-3.5 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-canvas-border bg-white text-graphite lg:hidden"
              >
                <MenuIcon className="h-4 w-4" />
              </button>
              <div>
                <h1 className="text-base font-semibold tracking-tight text-graphite sm:text-lg">
                  {activeSection.label}
                </h1>
                <p className="text-xs text-slate-500">
                  {activeSection.description}
                </p>
              </div>
            </div>

            <BackendStatusIndicator
              snapshot={snapshot}
              isRefreshing={isRefreshing}
              onRefresh={() => void refresh()}
            />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div key={location.pathname} className="sw-page-enter mx-auto max-w-7xl">
            <Outlet
              context={{
                snapshot,
                isRefreshing,
                refresh,
                activeSection: activeSection.id as OfficeSectionId,
              }}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
