import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  RadioTower, 
  Settings, 
  BellRing, 
  MapPin, 
  Phone, 
  ShieldAlert, 
  Send,
  Navigation,
  Clock,
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  LogOut,
  User,
  Activity,
  BarChart3,
  Volume2,
  VolumeX
} from 'lucide-react';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api';
import { useEmergencyStore } from '../store/emergencyStore';
import { useNotifications } from '../hooks/useNotifications';

const mapContainerStyle = {
  width: '100%',
  height: '100%'
};

const mapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  styles: [
    { elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#1e293b' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },
    { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
    { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#64748b' }] },
    { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#0f172a' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#334155' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f172a' }] },
  ]
};

export default function StaffDashboard() {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY
  });

  const { 
    alerts, 
    subscribeToAlerts, 
    updateAlertStatus,
    messages,
    subscribeToMessages,
    sendMessage,
    staffLocations,
    subscribeToStaff,
    updateStaffLocation,
    guests,
    subscribeToGuests,
    user,
    staffProfile,
    logout
  } = useEmergencyStore();

  useNotifications();

  const [activeTab, setActiveTab] = useState('DASHBOARD'); // DASHBOARD, ALERTS, MAP, GUESTS
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [isMuted, setIsMuted] = useState(false);
  const audioContextRef = useRef(null);

  // Play SOS sound
  const playAlertSound = () => {
    if (isMuted) return;
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    const ctx = audioContextRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  };

  const center = selectedAlert 
    ? { lat: selectedAlert.location.lat, lng: selectedAlert.location.lng }
    : { lat: 34.0522, lng: -118.2437 };

  // 1. SOS Alert Trigger Effect
  const pendingAlerts = alerts.filter(a => a.status === 'pending');
  useEffect(() => {
    if (pendingAlerts.length > 0) {
      playAlertSound();
    }
  }, [pendingAlerts.length]);

  // 2. Real Staff Geolocation Tracking
  useEffect(() => {
    if (!navigator.geolocation) return;
    
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        updateStaffLocation(user.uid, {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        });
      },
      (err) => console.error("Geolocation error:", err),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [updateStaffLocation, user?.uid]);

  // 3. Firestore Listeners (Hotel Scoped)
  useEffect(() => {
    if (!staffProfile?.hotelName) return;

    const unsubAlerts = subscribeToAlerts(staffProfile.hotelName);
    const unsubStaff = subscribeToStaff();
    const unsubGuests = subscribeToGuests(staffProfile.hotelName);

    return () => {
      unsubAlerts();
      unsubStaff();
      unsubGuests();
    };
  }, [staffProfile?.hotelName, subscribeToAlerts, subscribeToStaff, subscribeToGuests]);

  // 4. Chat Listener for Selected Alert
  useEffect(() => {
    if (selectedAlert?.id) {
      const unsub = subscribeToMessages(selectedAlert.id);
      return () => unsub();
    }
  }, [selectedAlert?.id, subscribeToMessages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !selectedAlert || !user) return;
    sendMessage(selectedAlert.id, chatInput, user.uid);
    setChatInput('');
  };

  const statusColors = {
    pending: 'bg-red-500/20 text-red-500 border-red-500/30',
    assigned: 'bg-yellow-500/20 text-yellow-500 border-yellow-500/30',
    resolved: 'bg-green-500/20 text-green-500 border-green-500/30'
  };

  const typeIcons = {
    fire: <AlertTriangle className="w-4 h-4 text-red-500" />,
    medical: <ShieldAlert className="w-4 h-4 text-blue-500" />,
    security: <ShieldAlert className="w-4 h-4 text-orange-500" />,
    other: <CircleDot className="w-4 h-4 text-slate-400" />
  };

  const handleStatusUpdate = (status) => {
    if (!selectedAlert || !user) return;
    updateAlertStatus(selectedAlert.id, status, user.uid);
  };

  const openNavigation = () => {
    if (!selectedAlert) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${selectedAlert.location.lat},${selectedAlert.location.lng}`;
    window.open(url, '_blank');
  };

  return (
    <div className="flex h-[100dvh] w-full bg-[#0a0f1d] text-slate-100 font-sans overflow-hidden">
      
      {/* Sidebar Navigation */}
      <aside className="w-20 lg:w-64 border-r border-slate-800 bg-[#0f172a] flex flex-col justify-between hidden md:flex">
        <div className="flex flex-col h-full p-0">
          <div className="h-16 flex items-center justify-center lg:justify-start lg:px-6 border-b border-slate-800">
            <ShieldAlert className="text-red-500 w-8 h-8" />
            <span className="ml-3 font-bold text-xl tracking-tight hidden lg:block text-white">SafeStay Admin</span>
          </div>
          <nav className="p-4 space-y-2 flex-grow">
            <NavItem onClick={() => setActiveTab('DASHBOARD')} icon={<LayoutDashboard />} label="Dashboard" active={activeTab === 'DASHBOARD'} />
            <NavItem onClick={() => setActiveTab('ALERTS')} icon={<BellRing />} label="Alerts" active={activeTab === 'ALERTS'} badge={pendingAlerts.length} />
            <NavItem onClick={() => setActiveTab('GUESTS')} icon={<Users />} label="Guests" active={activeTab === 'GUESTS'} badge={guests.length} />
            <NavItem onClick={() => setActiveTab('MAP')} icon={<RadioTower />} label="Live Map" active={activeTab === 'MAP'} />
            <div className="pt-4 border-t border-slate-800 mt-4">
               <NavItem icon={<Users />} label="Staff Online" badge={Object.keys(staffLocations).length} />
            </div>
          </nav>

          <div className="p-4 border-t border-slate-800 space-y-4">
             <div className="flex items-center gap-3 px-2">
               <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 border border-slate-700 flex-shrink-0">
                 <User size={18} />
               </div>
               <div className="overflow-hidden hidden lg:block text-left">
                 <p className="text-[11px] font-bold text-white truncate leading-tight">{staffProfile?.name || user?.email?.split('@')[0]}</p>
                 <p className="text-[9px] text-slate-500 uppercase font-black truncate tracking-tighter">
                   {staffProfile?.role ? `${staffProfile.role} @ ${staffProfile.hotelName}` : 'Duty Officer'}
                 </p>
               </div>
             </div>
             <div className="flex gap-2">
                <button 
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors"
                >
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button 
                  onClick={logout}
                  className="flex-1 flex items-center justify-center lg:justify-start gap-3 lg:px-4 py-3 rounded-xl text-slate-400 hover:bg-red-950/30 hover:text-red-500 transition-all border border-transparent hover:border-red-500/20 group"
                >
                  <LogOut size={20} className="group-hover:rotate-12 transition-transform" />
                  <span className="text-xs font-bold uppercase tracking-widest hidden lg:block">Logout</span>
                </button>
             </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        
        {/* SOS Alert Banner */}
        {pendingAlerts.length > 0 && (
          <div className="absolute top-16 left-0 right-0 z-[100] bg-red-600 p-3 flex items-center justify-between animate-pulse shadow-2xl">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                <AlertTriangle className="text-red-600 w-6 h-6" />
              </div>
              <div>
                <p className="text-white font-black text-sm uppercase tracking-tighter">CRITICAL: {pendingAlerts.length} Pending SOS Signal{pendingAlerts.length > 1 ? 's' : ''}</p>
                <p className="text-red-100 text-[10px] uppercase font-bold tracking-widest">Immediate response required in {pendingAlerts[0].hotelName}</p>
              </div>
            </div>
            <button 
              onClick={() => {
                setActiveTab('ALERTS');
                setSelectedAlert(pendingAlerts[0]);
              }}
              className="bg-white text-red-600 px-6 py-2 rounded-full font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-transform"
            >
              TAKE ACTION
            </button>
          </div>
        )}

        {/* Header (Top Navbar) */}
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur">
          <div className="flex items-center gap-3">
             <h1 className="text-sm font-bold uppercase tracking-widest text-slate-400">
               {activeTab} <span className="mx-2 opacity-30">|</span> <span className="text-white">{staffProfile?.hotelName}</span>
             </h1>
          </div>
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20">
               <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
               <span className="text-[10px] font-bold text-green-500 tracking-widest">HOTEL_SESSION_ACTIVE</span>
             </div>
             <div className="h-8 w-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs uppercase">
               {staffProfile?.name?.slice(0, 2) || 'SS'}
             </div>
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="flex-1 p-6 flex flex-col gap-6 overflow-hidden">
          
          {activeTab === 'DASHBOARD' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <StatCard title="Active Alerts" value={alerts.filter(a => a.status !== 'resolved').length} icon={<BellRing className="text-red-500" />} trend="+2 from last hour" />
              <StatCard title="Guests Checked In" value={guests.length} icon={<Users className="text-blue-500" />} trend="Live" />
              <StatCard title="Avg Response" value="4.2m" icon={<Clock className="text-yellow-500" />} trend="-30s improvement" />
              <StatCard title="Incident Status" value={pendingAlerts.length > 0 ? "Alert" : "Safe"} icon={<ShieldAlert className={pendingAlerts.length > 0 ? "text-red-500 animate-pulse" : "text-green-500"} />} trend={pendingAlerts.length > 0 ? "Emergency" : "All clear"} />
              
              <div className="md:col-span-2 lg:col-span-3 bg-slate-900/40 rounded-3xl border border-slate-800 p-6 flex flex-col gap-4">
                <div className="flex justify-between items-center">
                   <h3 className="font-bold text-slate-400 uppercase text-xs tracking-widest">Recent Activity</h3>
                   <Activity className="w-4 h-4 text-slate-600" />
                </div>
                <div className="space-y-4">
                   {alerts.length === 0 && <div className="text-center py-20 opacity-30 italic">No activity recorded for {staffProfile?.hotelName}</div>}
                   {alerts.slice(0, 3).map(alert => (
                     <div key={alert.id} className="flex items-center gap-4 p-4 bg-slate-800/30 rounded-2xl border border-slate-800/50">
                        <div className={`p-2 rounded-lg ${statusColors[alert.status]}`}>
                           {typeIcons[alert.type]}
                        </div>
                        <div className="flex-1">
                           <p className="text-sm font-bold text-white">{alert.type.toUpperCase()} Emergency</p>
                           <p className="text-[10px] text-slate-500">{alert.guestName} • Room {alert.room}</p>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {alert.timestamp?.toDate ? alert.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                        </span>
                     </div>
                   ))}
                </div>
              </div>

              <div className="bg-slate-900/40 rounded-3xl border border-slate-800 p-6">
                 <h3 className="font-bold text-slate-400 uppercase text-xs tracking-widest mb-4">Response Performance</h3>
                 <div className="h-32 flex items-end gap-2 px-2">
                    {[40, 70, 45, 90, 65, 80, 50].map((h, i) => (
                      <div key={i} style={{ height: `${h}%` }} className="flex-1 bg-red-500/20 border-t-2 border-red-500 rounded-t-sm"></div>
                    ))}
                 </div>
                 <div className="flex justify-between mt-4">
                    <span className="text-[8px] text-slate-600 font-bold uppercase">Mon</span>
                    <span className="text-[8px] text-slate-600 font-bold uppercase">Sun</span>
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'ALERTS' && (
            <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden animate-in fade-in slide-in-from-right-4 duration-500">
               {/* Left: Alerts List */}
               <section className="w-full lg:w-1/3 flex flex-col gap-4">
                <div className="flex justify-between items-center bg-slate-900/40 p-3 rounded-xl border border-slate-800/50">
                  <h2 className="text-sm font-bold text-slate-400 uppercase">Active Emergencies</h2>
                  <span className="text-[10px] font-bold bg-red-500 text-white px-2 py-0.5 rounded-full">{alerts.filter(a => a.status !== 'resolved').length} Alerts</span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                  {alerts.length === 0 && (
                    <div className="text-center py-20 opacity-30 italic">No alerts recorded for this hotel</div>
                  )}
                  {alerts.map(alert => (
                    <div 
                      key={alert.id}
                      onClick={() => setSelectedAlert(alert)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all duration-300 relative overflow-hidden group ${
                        selectedAlert?.id === alert.id ? 'border-red-500/50 bg-red-500/5 shadow-xl' : 'border-slate-800 bg-slate-900/50 hover:bg-slate-800'
                      }`}
                    >
                      {alert.status === 'pending' && <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 animate-ping"></span>}
                      
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                           {typeIcons[alert.type]}
                           <span className="text-xs font-bold uppercase tracking-wider text-slate-200">{alert.type} Alert</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {alert.timestamp?.toDate ? alert.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                         <div>
                           <p className="text-sm font-bold text-white mb-1">{alert.guestName || 'Unknown Guest'}</p>
                           <p className="text-[10px] text-slate-400 flex items-center gap-1"><MapPin className="w-3 h-3" /> {alert.room || 'Lobby'}</p>
                         </div>
                         <div className={`text-[10px] font-bold px-2 py-1 rounded-md border uppercase ${statusColors[alert.status]}`}>
                           {alert.status}
                         </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Right: Detail View */}
              <section className="flex-1 flex flex-col gap-6 overflow-hidden">
                {selectedAlert ? (
                  <div className="flex-1 flex flex-col lg:flex-row gap-6 overflow-hidden">
                    <div className="flex-1 flex flex-col gap-6">
                      <div className="bg-[#111827] rounded-3xl border border-slate-800 overflow-hidden flex flex-col h-full">
                        <div className="p-4 bg-slate-900/80 border-b border-slate-800 flex justify-between items-center">
                           <div>
                             <h3 className="font-bold text-lg text-white flex items-center gap-2">
                               {typeIcons[selectedAlert.type]} {selectedAlert.type.toUpperCase()} EMERGENCY
                             </h3>
                             <p className="text-xs text-slate-400">ID: {selectedAlert.id.slice(0, 8)} • {selectedAlert.guestName}</p>
                           </div>
                           <button onClick={openNavigation} className="bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-full flex items-center gap-2 transition-all shadow-lg shadow-red-500/20 scale-100 active:scale-95">
                             <Navigation className="w-4 h-4" /> NAVIGATE
                           </button>
                        </div>
                        <div className="flex-1 min-h-[300px] relative bg-slate-950">
                           <GoogleMapComponent 
                              isLoaded={isLoaded} 
                              center={center} 
                              staffLocations={staffLocations} 
                              user={user}
                              selectedAlert={selectedAlert}
                           />
                        </div>
                        <div className="p-4 grid grid-cols-3 gap-3 bg-slate-900/50">
                           {['pending', 'assigned', 'resolved'].map(status => (
                             <button key={status} onClick={() => handleStatusUpdate(status)} className={`p-3 rounded-xl text-[10px] font-bold border transition-all uppercase ${selectedAlert.status === status ? (status === 'resolved' ? 'bg-green-500 text-white border-green-500 shadow-lg shadow-green-500/20' : status === 'assigned' ? 'bg-yellow-500 text-white border-yellow-500 shadow-lg shadow-yellow-500/20' : 'bg-red-500 text-white border-red-500 shadow-lg shadow-red-500/20') : 'border-slate-800 text-slate-400 hover:bg-slate-800'}`}>
                                MARK {status}
                             </button>
                           ))}
                        </div>
                      </div>
                    </div>
                    <ChatPanel messages={messages} user={user} selectedAlert={selectedAlert} handleSendMessage={handleSendMessage} chatInput={chatInput} setChatInput={setChatInput} />
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center opacity-20">
                     <ShieldAlert className="w-20 h-20 mb-4" />
                     <p className="text-xl font-bold tracking-widest text-center">SELECT AN ALERT TO BEGIN RESPONDING</p>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'GUESTS' && (
            <div className="flex-1 bg-slate-900/40 rounded-3xl border border-slate-800 p-6 overflow-hidden animate-in fade-in slide-in-from-left-4 duration-500">
               <div className="flex justify-between items-center mb-6">
                 <h2 className="text-xl font-bold text-white tracking-widest uppercase italic">Checked In Guests</h2>
                 <span className="bg-blue-500/10 text-blue-500 border border-blue-500/20 px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest">{guests.length} Connected</span>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto pr-2 custom-scrollbar max-h-full">
                 {guests.length === 0 && <div className="col-span-full text-center py-20 opacity-30 italic">No guests currently checked in to {staffProfile?.hotelName}</div>}
                 {guests.map(guest => (
                   <div key={guest.id} className="bg-slate-800/40 p-4 rounded-2xl border border-slate-800 flex items-center justify-between group hover:border-blue-500/30 transition-colors">
                     <div className="flex items-center gap-4">
                       <div className="w-12 h-12 rounded-full bg-slate-700 flex items-center justify-center text-slate-400 border border-slate-600 font-bold group-hover:bg-blue-500/20 group-hover:text-blue-500 transition-colors uppercase">
                          {guest.guestName?.slice(0, 2) || 'G'}
                       </div>
                       <div>
                         <p className="font-bold text-white text-sm">{guest.guestName || 'Anonymous Guest'}</p>
                         <p className="text-[10px] text-slate-500 uppercase tracking-widest font-black">Room {guest.room || 'N/A'}</p>
                       </div>
                     </div>
                     <div className="flex flex-col items-end">
                       <span className={`w-2 h-2 rounded-full ${guest.activeAlertId ? 'bg-red-500 animate-ping' : 'bg-green-500'}`}></span>
                       <span className="text-[8px] text-slate-600 mt-2 font-mono">
                         {guest.lastSeen?.toDate ? `Seen ${guest.lastSeen.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Online'}
                       </span>
                     </div>
                   </div>
                 ))}
               </div>
            </div>
          )}

          {activeTab === 'MAP' && (
            <div className="flex-1 bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden relative animate-in zoom-in-95 duration-500">
               <GoogleMapComponent 
                  isLoaded={isLoaded} 
                  center={center} 
                  staffLocations={staffLocations} 
                  user={user}
                  selectedAlert={selectedAlert}
                  allAlerts={alerts}
               />
               <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
                  <div className="bg-slate-900/90 backdrop-blur p-3 rounded-xl border border-slate-700 shadow-2xl flex items-center gap-3">
                     <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                     <span className="text-[10px] font-bold text-white uppercase tracking-widest">Live Map Tracking</span>
                  </div>
                  <div className="bg-slate-900/90 backdrop-blur p-3 rounded-xl border border-slate-700 shadow-2xl flex flex-col gap-2">
                     <LegendItem color="#ef4444" label="Emergency" />
                     <LegendItem color="#22c55e" label="Staff On Duty" />
                     <LegendItem color="#3b82f6" label="You" />
                  </div>
               </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function StatCard({ title, value, icon, trend }) {
  return (
    <div className="bg-slate-900/40 p-6 rounded-3xl border border-slate-800 flex flex-col gap-2">
       <div className="flex justify-between items-center">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{title}</span>
          <div className="p-2 bg-slate-800/50 rounded-xl">
             {icon}
          </div>
       </div>
       <div className="flex items-baseline gap-2">
          <span className="text-3xl font-black text-white">{value}</span>
          <span className="text-[10px] text-slate-500 font-bold tracking-widest uppercase">{trend}</span>
       </div>
    </div>
  );
}

function LegendItem({ color, label }) {
  return (
    <div className="flex items-center gap-2">
       <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }}></div>
       <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">{label}</span>
    </div>
  );
}

function GoogleMapComponent({ isLoaded, center, staffLocations, user, selectedAlert, allAlerts = [] }) {
  return isLoaded ? (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      center={center}
      zoom={16}
      options={mapOptions}
    >
      {/* Target Alerts */}
      {(allAlerts.length > 0 ? allAlerts : (selectedAlert ? [selectedAlert] : [])).map(alert => (
        <Marker 
          key={alert.id}
          position={{ lat: alert.location.lat, lng: alert.location.lng }}
          icon={{
            path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z',
            fillColor: alert.status === 'pending' ? '#ef4444' : '#f59e0b',
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: '#ffffff',
            scale: 1.5,
          }}
        />
      ))}

      {/* Staff Markers */}
      {Object.values(staffLocations).map(staff => (
        <Marker 
          key={staff.staffId}
          position={{ lat: staff.lat, lng: staff.lng }}
          icon={{
            path: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
            fillColor: staff.staffId === user?.uid ? '#3b82f6' : '#22c55e',
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: '#ffffff',
            scale: 1.2,
          }}
          label={{
            text: staff.staffId === user?.uid ? 'YOU' : 'STAFF',
            color: '#ffffff',
            fontSize: '10px',
            fontWeight: 'bold',
            className: 'mt-8 text-shadow-lg'
          }}
        />
      ))}
    </GoogleMap>
  ) : (
    <div className="w-full h-full flex items-center justify-center text-slate-500 font-mono text-xs">
      LOADING_MAPS_ENGINE...
    </div>
  );
}

function ChatPanel({ messages, user, selectedAlert, handleSendMessage, chatInput, setChatInput }) {
  return (
    <div className="w-full lg:w-[350px] bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden flex flex-col shadow-2xl">
       <div className="p-4 border-b border-slate-800 bg-[#0f172a] flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-200 uppercase tracking-widest">Incident Comms</h4>
          <span className="w-2 h-2 bg-green-500 rounded-full shadow-[0_0_8px_#22c55e]"></span>
       </div>
       <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950/40">
           {messages.map(msg => (
             <div key={msg.id} className={`flex flex-col ${msg.senderId === user?.uid ? 'items-end' : 'items-start'}`}>
                <div className={`p-3 rounded-2xl text-xs max-w-[90%] shadow-sm ${
                  msg.senderId === user?.uid ? 'bg-blue-600 text-white rounded-tr-none border border-blue-500/20' : 'bg-slate-800 text-white border border-slate-700 rounded-tl-none'
                }`}>
                  {msg.text}
                </div>
                <span className="text-[8px] opacity-30 mt-1 px-1">{msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}</span>
             </div>
           ))}
        </div>

       <form onSubmit={handleSendMessage} className="p-3 bg-slate-900 border-t border-slate-800 flex gap-2">
          <input 
            type="text" 
            value={chatInput}
            onChange={e => setChatInput(e.target.value)}
            placeholder="Relay message..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-full px-4 py-2 text-xs focus:outline-none focus:border-red-500/50"
          />
          <button type="submit" className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center shadow shadow-red-500/20 active:scale-90 transition-transform hover:bg-red-400">
             <Send className="w-4 h-4 text-white" />
          </button>
       </form>
    </div>
  );
}

function NavItem({ icon, label, active, badge, onClick }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center p-3 rounded-xl transition-all relative group ${
        active 
          ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' 
          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
      }`}
    >
      <span className="flex-shrink-0">{icon}</span>
      <span className="ml-3 hidden lg:block font-bold text-xs uppercase tracking-widest flex-1 text-left">{label}</span>
      {badge > 0 && (
        <span className="absolute -top-1 -right-1 lg:static lg:ml-2 flex items-center justify-center bg-white text-red-500 text-[10px] font-black w-5 h-5 rounded-full shadow-md">
          {badge}
        </span>
      )}
    </button>
  );
}
