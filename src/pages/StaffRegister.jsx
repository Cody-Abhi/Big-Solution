import React, { useState, useEffect } from 'react';
import { auth } from '../services/firebase';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldAlert, User, Hotel, Briefcase, Loader2, Chrome, Mail, Lock } from 'lucide-react';
import { useEmergencyStore } from '../store/emergencyStore';
import { createUserWithEmailAndPassword } from 'firebase/auth';

export default function StaffRegister() {
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    hotelName: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user, staffProfile, saveStaffProfile, loginWithGoogle } = useEmergencyStore();

  // If user is already logged in with Google/Email but missing profile, name field defaults to display name
  useEffect(() => {
    if (user && !formData.name) {
      setFormData(prev => ({ ...prev, name: user.displayName || '', email: user.email || '' }));
    }
  }, [user]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let uid = user?.uid;
      
      // If not logged in, create account first
      if (!user) {
        const result = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        uid = result.user.uid;
      }

      await saveStaffProfile(uid, {
        name: formData.name,
        role: formData.role,
        hotelName: formData.hotelName,
        email: formData.email || user?.email
      });

      navigate('/staff');
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const roles = ['Manager', 'Owner', 'Waiter', 'Servant', 'Security', 'Housekeeping', 'Receptionist', 'Other'];

  return (
    <div className="min-h-screen bg-[#0a0f1d] flex items-center justify-center p-6 bg-[radial-gradient(circle_at_top_left,_#1e293b,_transparent)]">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-500/20 shadow-lg shadow-blue-500/5">
            <ShieldAlert className="text-blue-500 w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            {user ? 'Complete Your Profile' : 'Staff Registration'}
          </h1>
          <p className="text-slate-400 mt-2 text-sm uppercase tracking-widest font-semibold">Join the SafeStay Network</p>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-3xl shadow-2xl">
          <form onSubmit={handleRegister} className="space-y-5">
            {!user && (
              <>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="email" required
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="w-full bg-slate-950/50 border border-slate-800 text-white rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-blue-500/50 transition-colors text-sm"
                      placeholder="work@hotel.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input 
                      type="password" required
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      className="w-full bg-slate-950/50 border border-slate-800 text-white rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-blue-500/50 transition-colors text-sm"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input 
                  type="text" required
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-slate-950/50 border border-slate-800 text-white rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-blue-500/50 transition-colors text-sm"
                  placeholder="John Doe"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Staff Role</label>
              <div className="relative">
                <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <select 
                  required
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                  className="w-full bg-slate-950/50 border border-slate-800 text-white rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-blue-500/50 transition-colors text-sm appearance-none"
                >
                  <option value="" disabled>Select your role</option>
                  {roles.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Assigned Hotel</label>
              <div className="relative">
                <Hotel className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input 
                  type="text" required
                  value={formData.hotelName}
                  onChange={(e) => setFormData({...formData, hotelName: e.target.value})}
                  className="w-full bg-slate-950/50 border border-slate-800 text-white rounded-2xl py-3 pl-12 pr-4 focus:outline-none focus:border-blue-500/50 transition-colors text-sm"
                  placeholder="Grand SafeStay Plaza"
                />
              </div>
            </div>

            {error && <p className="text-red-500 text-[10px] font-bold text-center">{error}</p>}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 uppercase tracking-widest text-xs"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Profile'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <Link to="/" className="text-[10px] text-slate-600 uppercase tracking-[0.2em] font-black hover:text-slate-400 transition-colors">
              ← Back to Selection
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
