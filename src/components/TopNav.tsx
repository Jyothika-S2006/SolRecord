import { Landmark, LayoutDashboard, History, Mic, LogOut, Sun, Moon, FlaskConical, Bot } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type View = 'dashboard' | 'capture' | 'timeline' | 'agents';

const NAV: { key: View; label: string; icon: LucideIcon }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'capture', label: 'Record', icon: Mic },
  { key: 'timeline', label: 'Timeline', icon: History },
  { key: 'agents', label: 'Agents', icon: Bot },
];

export default function TopNav({
  view,
  setView,
  isDemo,
  theme,
  onToggleTheme,
  onSignOut,
}: {
  view: View;
  setView: (v: View) => void;
  isDemo: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignOut: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-navy-100 bg-white/85 backdrop-blur-md dark:border-white/10 dark:bg-navy-950/85">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button className="flex items-center gap-2.5" onClick={() => setView('dashboard')}>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-600 text-white">
            <Landmark className="h-4 w-4" />
          </span>
          <span className="font-display text-lg font-bold text-navy-900 dark:text-white">SolRecord</span>
          {isDemo && (
            <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-gold-400/15 px-2 py-0.5 text-[11px] font-semibold text-gold-600 dark:text-gold-300">
              <FlaskConical className="h-3 w-3" /> Demo · sample data
            </span>
          )}
        </button>

        <nav className="hidden items-center gap-1 sm:flex">
          {NAV.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setView(key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                view === key
                  ? 'bg-navy-600 text-white'
                  : 'text-navy-600 hover:bg-navy-50 dark:text-navy-200 dark:hover:bg-white/10'
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleTheme}
            title="Toggle theme"
            className="rounded-xl p-2 text-navy-500 transition-colors hover:bg-navy-50 dark:text-navy-300 dark:hover:bg-white/10"
          >
            {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>
          <button
            onClick={onSignOut}
            title="Sign out"
            className="rounded-xl p-2 text-navy-500 transition-colors hover:bg-navy-50 dark:text-navy-300 dark:hover:bg-white/10"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="flex items-center gap-1 border-t border-navy-100 px-4 py-2 dark:border-white/10 sm:hidden">
        {NAV.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setView(key)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
              view === key
                ? 'bg-navy-600 text-white'
                : 'text-navy-600 dark:text-navy-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </nav>
    </header>
  );
}
