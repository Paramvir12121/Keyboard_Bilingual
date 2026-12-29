import React, { useEffect, useRef, useState } from "react";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import TestNotice from "./components/layout/TestNotice";
import { Outlet, ScrollRestoration, useLocation, useMatches } from 'react-router-dom'; // Import Outlet
import './App.css';
import Cookies from 'js-cookie';
import { SESSION_EXPIRED_EVENT, clearLocalSession } from './auth/localSession';
import { pageTitle } from './utils/pageTitle';
import { t } from './i18n/language';

export const Context = React.createContext();

export function App() {
  const [signedIn, setSignedIn] = useState(() => Cookies.get('signedIn') === 'true');
  const { pathname } = useLocation();
  const { title, testNotice } = useMatches().at(-1)?.handle ?? {}; // see main.jsx
  const mainRef = useRef(null);
  const previousPath = useRef(pathname);

  // ProtectedRoute sends the user to the login page as soon as signedIn is false
  useEffect(() => {
    const handleSessionExpired = () => {
      clearLocalSession();
      setSignedIn(false);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, []);

  useEffect(() => {
    document.title = pageTitle(title && t(title));
  }, [title, pathname]);

  // The browser only does this for full page loads: start reading and tabbing from the new page
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="content-wrap">
      <Context.Provider value={[signedIn, setSignedIn]}>
        <a href="#main" className="skip-link visually-hidden-focusable">{t('Skip to main content')}</a>
        {testNotice && <TestNotice />}
        <Header />
        <main id="main" className="app-outlet" ref={mainRef} tabIndex={-1}>
          <Outlet />
        </main>
        <Footer />
        <ScrollRestoration />
      </Context.Provider>
    </div>
  )
}
