import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { useAppTheme } from '../hooks/useAppTheme';

const StudentLayout = ({ children, hideSidebar = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useAppTheme();

  const [userName, setUserName] = useState('Kofi Mensah');
  const [userProfile, setUserProfile] = useState({ school: 'UG', level: '300' });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('userAccount');
    if (stored) {
      const acc = JSON.parse(stored);
      setUserName(`${acc.first_name || acc.firstName || ''} ${acc.last_name || acc.lastName || ''}`.trim() || 'Student');
      setUserProfile({ school: acc.school || 'UG', level: acc.level || '300' });
    }
  }, []);

  const primaryNavLinks = [
    { name: 'Dashboard', path: '/student-dashboard', icon: 'dashboard' },
    { name: 'Code Lab IDE', path: '/code-lab', icon: 'terminal' },
    { name: 'Translate', path: '/translation', icon: 'translate' },
    { name: 'Simplify', path: '/simplify', icon: 'short_text' },
    { name: 'Summaries', path: '/summaries', icon: 'summarize' },
    { name: 'Study Notes', path: '/notes', icon: 'description' },
    { name: 'Ask AI', path: '/ai-chat', icon: 'forum' },
    { name: 'Quizzes', path: '/quiz', icon: 'quiz' },
    { name: 'Library', path: '/library', icon: 'folder' },
  ];

  const researchNavLinks = [
    { name: 'IDE Research', path: '/ide-research', icon: 'analytics' },
    { name: 'Audit Log', path: '/audit', icon: 'fact_check' },
  ];

  return (
    <div className="bg-[#FAFAFA] text-zinc-900 font-body min-h-screen dark:bg-[#0B0F17] dark:text-zinc-100 transition-colors duration-200">
      {/* Top App Bar */}
      <header className="h-14 bg-white/90 dark:bg-[#0F1521]/90 backdrop-blur-md sticky top-0 z-40 flex justify-between items-center w-full px-4 sm:px-6 border-b border-zinc-200 dark:border-zinc-800 transition-colors">
        <div className="flex items-center gap-3">
          {!hideSidebar && (
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus:outline-none"
              aria-label="Open navigation"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>
          )}
          <button
            onClick={() => navigate('/student-dashboard')}
            className="flex items-center gap-2.5 text-left focus:outline-none group"
          >
            <div className="w-7 h-7 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-mono font-bold text-xs tracking-tighter">
              SP
            </div>
            <div className="hidden sm:flex items-baseline gap-1.5">
              <span className="text-[15px] font-headline font-bold tracking-tight text-zinc-900 dark:text-white">
                SukuuPath
              </span>
              <span className="text-[11px] font-mono font-medium text-zinc-500 dark:text-zinc-400">GH</span>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/code-lab')}
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]">terminal</span>
            <span>Open Code Lab</span>
          </button>

          <ThemeToggle theme={theme} onToggle={toggleTheme} />

          <div className="flex items-center gap-2 pl-3 border-l border-zinc-200 dark:border-zinc-800">
            <div className="w-7 h-7 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center font-semibold text-xs uppercase">
              {userName.charAt(0)}
            </div>
            <span className="hidden lg:block text-xs font-medium text-zinc-700 dark:text-zinc-300 max-w-[140px] truncate">
              {userName}
            </span>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-56px)] relative overflow-x-hidden">
        {/* Mobile Overlay */}
        {!hideSidebar && isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-[50] lg:hidden backdrop-blur-[2px] transition-opacity"
          />
        )}

        {/* Side Navigation */}
        {!hideSidebar && (
          <aside
            className={`fixed top-0 lg:top-14 bottom-0 left-0 w-64 lg:w-60 flex flex-col bg-white dark:bg-[#0F1521] border-r border-zinc-200 dark:border-zinc-800 z-[60] lg:z-30 transition-transform duration-200 ease-out ${
              isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            }`}
          >
            <div className="p-4 flex-1 overflow-y-auto no-scrollbar space-y-5">
              {/* Mobile Sidebar Header */}
              <div className="flex items-center justify-between lg:hidden pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <span className="text-base font-headline font-bold tracking-tight text-zinc-900 dark:text-white">
                  SukuuPath GH
                </span>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-md"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              {/* Compact Profile Strip */}
              <div className="flex items-center gap-2.5 px-2 py-2 rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-zinc-900/60">
                <div className="w-8 h-8 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center font-semibold text-xs uppercase shrink-0">
                  {userName.charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate" title={userName}>
                    {userName}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                    {userProfile.school} · L{userProfile.level}
                  </div>
                </div>
              </div>

              {/* Primary Workspace Navigation */}
              <div className="space-y-1">
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  Workspace
                </div>
                <nav className="space-y-0.5">
                  {primaryNavLinks.map((link) => {
                    const active = location.pathname === link.path || location.pathname.startsWith(`${link.path}/`);
                    return (
                      <button
                        key={link.name}
                        onClick={() => {
                          navigate(link.path);
                          setIsSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors ${
                          active
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-medium'
                            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100 font-normal'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">{link.icon}</span>
                        <span>{link.name}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Research & Oversight Navigation */}
              <div className="space-y-1 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                  Research & Audit
                </div>
                <nav className="space-y-0.5">
                  {researchNavLinks.map((link) => {
                    const active = location.pathname === link.path || location.pathname.startsWith(`${link.path}/`);
                    return (
                      <button
                        key={link.name}
                        onClick={() => {
                          navigate(link.path);
                          setIsSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors ${
                          active
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-medium'
                            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100 font-normal'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">{link.icon}</span>
                        <span>{link.name}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Footer Settings */}
            <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
              <button
                onClick={() => {
                  navigate('/settings');
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] transition-colors ${
                  location.pathname === '/settings'
                    ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white font-medium'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">settings</span>
                <span>Settings</span>
              </button>
            </div>
          </aside>
        )}

        {/* Main Canvas Context */}
        <main className={`flex-1 w-full ${!hideSidebar ? 'lg:ml-60' : ''} pb-12`}>{children}</main>
      </div>
    </div>
  );
};

export default StudentLayout;
