import React, { useEffect, useRef, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import BranchDataEntry from './components/BranchDataEntry';
import AdminDashboard from './components/AdminDashboard';
import HRUserManagement from './components/HRUserManagement';
import Login from './components/Login';
import { LanguageProvider, LocalizedContent } from './i18n';
import logo from './assets/logo.png';

const INACTIVITY_TIMEOUT_MS = 2 * 60 * 1000;
const LAST_ACTIVITY_KEY = 'last_activity_at';
const THEME_KEY = 'ui_theme';
const LANGUAGE_KEY = 'ui_language';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('access_token'));
  const [userRole, setUserRole] = useState(localStorage.getItem('user_role') || '');
  const [darkMode, setDarkMode] = useState(localStorage.getItem(THEME_KEY) === 'dark');
  const [language, setLanguage] = useState(localStorage.getItem(LANGUAGE_KEY) === 'am' ? 'am' : 'en');
  const inactivityTimer = useRef(null);

  useEffect(() => {
    const theme = darkMode ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem(LANGUAGE_KEY, language);
  }, [language]);

  const handleLogout = () => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_role');
    localStorage.removeItem(LAST_ACTIVITY_KEY);
    setToken(null);
    setUserRole('');
  };

  useEffect(() => {
    if (!token) return undefined;

    const scheduleLogout = () => {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
      const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || Date.now();
      const remainingTime = Math.max(0, INACTIVITY_TIMEOUT_MS - (Date.now() - lastActivity));
      inactivityTimer.current = setTimeout(() => {
        const latestActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || lastActivity;
        if (Date.now() - latestActivity >= INACTIVITY_TIMEOUT_MS) {
          handleLogout();
        } else {
          scheduleLogout();
        }
      }, remainingTime);
    };

    const markActivity = () => {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
      scheduleLogout();
    };

    if (!localStorage.getItem(LAST_ACTIVITY_KEY)) markActivity();
    else scheduleLogout();

    const activityEvents = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, markActivity, { passive: true });
    });

    const syncActivity = (event) => {
      if (event.key === LAST_ACTIVITY_KEY) scheduleLogout();
      if (event.key === 'access_token' && !event.newValue) handleLogout();
    };
    const checkActivityOnResume = () => {
      if (document.visibilityState !== 'visible') return;
      const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || 0;
      if (Date.now() - lastActivity >= INACTIVITY_TIMEOUT_MS) handleLogout();
      else scheduleLogout();
    };
    window.addEventListener('storage', syncActivity);
    document.addEventListener('visibilitychange', checkActivityOnResume);

    return () => {
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, markActivity);
      });
      window.removeEventListener('storage', syncActivity);
      document.removeEventListener('visibilitychange', checkActivityOnResume);
    };
  }, [token]);

  const renderDashboardByRole = () => {
    if (userRole === 'SUPER_ADMIN') {
      return <AdminDashboard />;
    } else if (userRole === 'HR_MANAGER') {
      return <HRUserManagement />;
    } else {
      return <BranchDataEntry />;
    }
  };

  return (
    <LanguageProvider language={language}>
      <LocalizedContent>
        <Router>
          <div data-theme={darkMode ? 'dark' : 'light'} className="min-h-screen bg-gray-100 text-gray-900 font-sans transition-colors">
            <nav className="bg-gray-200 text-gray-900 shadow-sm px-6 py-4 flex justify-between items-center">
              <div className="flex items-center space-x-3">
                <img src={logo} alt="Akufada logo" className="h-10 w-10 object-contain" />
                <h1 className="text-xl font-bold tracking-tight">Akufada Microfinance BI</h1>
              </div>

              <div className="flex items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => setLanguage((current) => current === 'en' ? 'am' : 'en')}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-400 bg-gray-100 px-3 py-2 text-sm font-medium text-gray-800 transition hover:bg-gray-300"
                  aria-label={language === 'en' ? 'Switch to Amharic' : 'Switch to English'}
                  aria-pressed={language === 'am'}
                >
                  {language === 'en' ? 'አማርኛ' : 'English'}
                </button>
                <button
                  type="button"
                  onClick={() => setDarkMode((current) => !current)}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-400 bg-gray-100 px-3 py-2 text-sm font-medium text-gray-800 transition hover:bg-gray-300"
                  aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                  aria-pressed={darkMode}
                >
                  {darkMode ? <Sun size={16} /> : <Moon size={16} />}
                  <span className="hidden sm:inline">{darkMode ? 'Light mode' : 'Dark mode'}</span>
                </button>
                {token && (
                  <>
                    <span className="hidden rounded-full border border-gray-400 bg-gray-100 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-gray-700 sm:inline">
                      Role: {userRole}
                    </span>
                    <button
                      onClick={handleLogout}
                      className="text-sm bg-gray-700 hover:bg-gray-800 text-white px-3 py-1.5 rounded-md font-medium transition"
                    >
                      Logout
                    </button>
                  </>
                )}
              </div>
            </nav>
            <main className="p-6">
              <Routes>
                <Route
                  path="/login"
                  element={
                    !token ? (
                      <Login setToken={setToken} setUserRole={setUserRole} />
                    ) : (
                      <Navigate to="/" replace />
                    )
                  }
                />
                <Route
                  path="/"
                  element={
                    !token ? (
                      <Navigate to="/login" replace />
                    ) : (
                      renderDashboardByRole()
                    )
                  }
                />
              </Routes>
            </main>
          </div>
        </Router>
      </LocalizedContent>
    </LanguageProvider>
  );
}