import React, { useEffect, useState } from "react";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import { Outlet } from 'react-router-dom'; // Import Outlet
import './App.css';
import Cookies from 'js-cookie';
import { SESSION_EXPIRED_EVENT } from './hooks/baseApi';
import { clearLocalSession } from './auth/localSession';

export const Context = React.createContext();

export function App() {
  const [signedIn, setSignedIn] = useState(() => Cookies.get('signedIn') === 'true');

  // ProtectedRoute sends the user to the login page as soon as signedIn is false
  useEffect(() => {
    const handleSessionExpired = () => {
      clearLocalSession();
      setSignedIn(false);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, []);

  return (
    <>
    <div className="content-wrap">
    <Context.Provider value={[signedIn, setSignedIn]}>
      <Header /> 
      <div className="app-outlet">
        <Outlet /> 
      </div>   
      <Footer />
      </Context.Provider>
      </div>
    </>
  )
}


