import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldAlert, Hotel, User, ArrowRight, Zap, Globe, Lock } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const features = [
    { icon: <Zap className="text-yellow-500" />, title: 'Ultra-Fast Response', desc: 'SOS signals are delivered in < 1s with real-time tracking.' },
    { icon: <Globe className="text-blue-500" />, title: 'Hotel Scoping', desc: 'Securely isolated dashboards for individual hotel properties.' },
    { icon: <Lock className="text-green-500" />, title: 'Encrypted Comms', desc: 'Private, real-time chat between guests and security units.' }
  ];

  const simulateGuest = () => {
    const hotel = "Grand SafeStay Plaza";
    const name = "John Doe";
    const room = "302";
    window.open(`/guest?hotel=${encodeURIComponent(hotel)}&name=${encodeURIComponent(name)}&room=${encodeURIComponent(room)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#0a0f1d] text-white font-sans overflow-hidden">
      {/* Glossy Background Elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/10 blur-[120px] -z-10 rounded-full"></div>
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-red-600/10 blur-[120px] -z-10 rounded-full"></div>

      {/* Navbar */}
      <nav className="h-20 border-b border-white/5 flex items-center justify-between px-10 backdrop-blur-xl sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <span className="text-xl font-black tracking-tighter uppercase italic">SafeStay</span>
        </div>
        <div className="flex items-center gap-8">
          <Link to="/login" className="text-xs font-black uppercase tracking-widest text-slate-400 hover:text-white transition-colors">Admin Portal</Link>
          <button 
            onClick={() => navigate('/register')}
            className="bg-white/5 border border-white/10 px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all active:scale-95"
          >
            Hotel Registration
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-10 pt-24 pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          <div className="space-y-10">
            <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 px-4 py-1.5 rounded-full">
              <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Next-Gen Incident Response</span>
            </div>
            
            <h1 className="text-7xl font-black tracking-tighter uppercase leading-[0.9] italic">
              Critical Security <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600">Standardized.</span>
            </h1>

            <p className="text-slate-400 text-lg leading-relaxed max-w-xl">
              SafeStay bridges the gap between hospitality and rapid crisis response. Scoped dashboards for hotel staff, real-time SOS for guests. Zero-latency coordination when seconds count.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <button 
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto bg-blue-600 px-10 py-5 rounded-2xl font-black uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3 shadow-2xl shadow-blue-600/30 hover:bg-blue-500 transition-all hover:-translate-y-1 active:translate-y-0"
              >
                Register Property <ArrowRight size={16} />
              </button>
              <button 
                onClick={simulateGuest}
                className="w-full sm:w-auto bg-white/5 border border-white/10 px-10 py-5 rounded-2xl font-black uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3 hover:bg-white/10 transition-all hover:-translate-y-1 active:translate-y-0"
              >
                <User size={16} /> Simulate Guest
              </button>
            </div>
          </div>

          <div className="relative">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10 p-4 rounded-[40px] shadow-2xl rotate-2 hover:rotate-0 transition-transform duration-700">
              <div className="bg-[#0a0f1d] rounded-[30px] overflow-hidden border border-white/5 aspect-[9/16] relative group">
                <div className="absolute inset-0 bg-red-600/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <div className="w-24 h-24 bg-red-600 rounded-full flex items-center justify-center animate-ping text-white font-black text-xl">SOS</div>
                </div>
                {/* Mock UI */}
                <div className="p-8 space-y-6">
                  <div className="flex justify-between items-center opacity-50">
                    <div className="w-12 h-2 bg-white/20 rounded-full"></div>
                    <div className="w-4 h-4 bg-white/20 rounded-full"></div>
                  </div>
                  <div className="w-2/3 h-10 bg-white/5 rounded-2xl"></div>
                  <div className="aspect-square bg-red-600 rounded-full flex flex-col items-center justify-center shadow-2xl shadow-red-600/40 border-8 border-[#0a0f1d]">
                    <span className="font-black text-4xl uppercase tracking-tighter">SOS</span>
                  </div>
                  <div className="space-y-3">
                    <div className="w-full h-12 bg-white/5 rounded-xl"></div>
                    <div className="w-full h-12 bg-white/5 rounded-xl"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-40">
           {features.map((f, i) => (
             <div key={i} className="bg-white/5 border border-white/5 p-8 rounded-3xl hover:border-blue-500/20 transition-colors group">
               <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                 {f.icon}
               </div>
               <h3 className="text-lg font-black uppercase tracking-widest mb-3">{f.title}</h3>
               <p className="text-slate-500 text-sm leading-relaxed">{f.desc}</p>
             </div>
           ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="h-32 border-t border-white/5 flex items-center justify-center">
        <p className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-700">© 2026 SafeStay Command Systems</p>
      </footer>
    </div>
  );
}
