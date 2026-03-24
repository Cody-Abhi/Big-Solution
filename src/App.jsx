import React, { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './services/firebase'
import LandingPage from './pages/LandingPage'
import GuestHome from './pages/GuestHome'
import StaffDashboard from './pages/StaffDashboard'
import StaffLogin from './pages/StaffLogin'
import StaffRegister from './pages/StaffRegister'
import { useEmergencyStore } from './store/emergencyStore'

function ProtectedRoute({ children }) {
  const [loading, setLoading] = useState(true);
  const { user, setUser, staffProfile, fetchStaffProfile, logout } = useEmergencyStore();
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      console.log('Auth state changed:', u?.uid);
      setUser(u);
      if (u) {
        try {
          await fetchStaffProfile(u.uid);
          setError(null);
        } catch (err) {
          console.error('Error fetching staff profile:', err);
          setError(err.message || 'Failed to fetch staff profile');
        }
      }
      setLoading(false);
      setCheckingProfile(false);
    });
    return unsub;
  }, [setUser, fetchStaffProfile]);

  if (loading || checkingProfile) {
    return (
      <div className="min-h-screen bg-[#0a0f1d] flex items-center justify-center p-6 text-center">
        <div className="flex flex-col items-center gap-6 max-w-sm">
          <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
          <div>
            <p className="text-white font-black text-xs uppercase tracking-[0.2em] mb-2">Authenticating</p>
            <p className="text-slate-500 text-[10px] leading-relaxed">Securely connecting to Sentinel Command Center...</p>
          </div>
          {error && (
            <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl">
              <p className="text-red-400 text-[10px] font-bold uppercase mb-4">Error: {error}</p>
              <button 
                onClick={() => logout()}
                className="w-full py-2 bg-red-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl"
              >
                Reset Session & Login
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  // Enforce profile completion (Role/Hotel)
  const isRegistering = window.location.pathname === '/register';
  if (!staffProfile && !isRegistering) {
    console.log('No staff profile found, redirecting to register');
    return <Navigate to="/register" replace />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/guest" element={<GuestHome />} />
        <Route path="/login" element={<StaffLogin />} />
        <Route path="/register" element={<StaffRegister />} />
        <Route 
          path="/staff/*" 
          element={
            <ProtectedRoute>
              <StaffDashboard />
            </ProtectedRoute>
          } 
        />
        {/* Catch-all redirect to landing page */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
