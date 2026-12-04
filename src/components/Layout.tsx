import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  CloudSun,
  LayoutDashboard,
  Lightbulb,
  Map as MapIcon,
  Menu,
  RefreshCw,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/airQuality';

interface NavItem {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'monitoring', label: 'Air Quality Monitoring', icon: Activity },
  { id: 'historical', label: 'Historical Analysis', icon: BarChart3 },
  { id: 'forecast', label: 'Pollution Forecast', icon: CloudSun },
  { id: 'map', label: 'Pollution Map', icon: MapIcon },
  { id: 'insights', label: 'Environmental Insights', icon: Lightbulb },
  { id: 'research', label: 'Research & Methodology', icon: BookOpen },
] as const;

interface LayoutProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onRefresh: () => void;
  refreshing: boolean;
  lastUpdatedLabel: string;
  children: ReactNode;
}

export function Layout({
  activeSection,
  onSelectSection,
  onRefresh,
  refreshing,
  lastUpdatedLabel,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#07101D] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0A1424] border-r border-slate-800/80 z-30">
        <div className="px-6 py-6 border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 rounded cursor-pointer"
          >
            <div className="text-lg font-bold tracking-tight text-slate-50 font-display whitespace-nowrap">
              AirSight Pakistan
            </div>
            <p className="mt-1 text-xs text-slate-400 leading-snug">
              Data-Driven Air Quality Monitoring, Analysis &amp; Forecasting
            </p>
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
                  active
                    ? 'bg-teal-500/12 text-teal-300'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-teal-400' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-6 py-4 border-t border-slate-800/80 text-xs text-slate-500 space-y-1">
          <div className="text-slate-400 font-medium">Punjab Study Corridor</div>
          <div>Lahore · Gujranwala · Faisalabad</div>
          <div className="font-mono tabular-nums text-[11px] text-slate-500 pt-1">
            {lastUpdatedLabel}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0A1424] border-r border-slate-800/80 flex flex-col h-full z-10">
            <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold text-slate-50 font-display whitespace-nowrap">
                  AirSight Pakistan
                </div>
                <div className="text-[11px] text-slate-400">Punjab Air Quality Research</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Mobile navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.id === activeSection;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer text-left ${
                      active
                        ? 'bg-teal-500/12 text-teal-300'
                        : 'text-slate-300 hover:text-slate-50 hover:bg-slate-800/40'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Stage */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-[#07101D]/95 backdrop-blur-sm border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/60 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap">AirSight Pakistan</span>
              <span className="hidden sm:inline text-slate-700" aria-hidden="true">/</span>
              <h1 className="text-base sm:text-lg font-semibold text-slate-100 truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-teal-600 text-white hover:bg-teal-500 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Data'}</span>
          </button>
        </header>

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
