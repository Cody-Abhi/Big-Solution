import React, { useState, useRef, useEffect } from 'react';
import { useEmergencyStore } from '../store/emergencyStore';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';
import { useLocation } from 'react-router-dom';

const mapContainerStyle = {
  width: '100%',
  height: '100%'
};

const mapOptions = {
  disableDefaultUI: true,
  zoomControl: false,
  styles: [
    { elementType: 'geometry', stylers: [{ color: '#f5f5f5' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#616161' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#e9e9e9' }] },
  ]
};

export default function GuestHome() {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY
  });

  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  
  // Scoping data from URL
  const hotelName = queryParams.get('hotel') || 'Grand SafeStay Plaza';
  const guestNameParam = queryParams.get('name') || 'Guest 402';
  const roomParam = queryParams.get('room') || '402';
  // Use a stable guest ID (either from params or a random one for the session)
  const [guestId] = useState(() => queryParams.get('id') || `guest-${Math.random().toString(36).slice(2, 9)}`);

  const { 
    activeEmergency, 
    triggerEmergency, 
    resolveEmergency,
    subscribeToEmergency, 
    messages, 
    subscribeToMessages, 
    sendMessage,
    staffLocations,
    checkInGuest
  } = useEmergencyStore();
  
  const assignedStaff = activeEmergency?.assignedStaffId ? staffLocations[activeEmergency.assignedStaffId] : null;

  const center = activeEmergency?.location || { lat: 34.0522, lng: -118.2437 };
  
  const [sosStatus, setSosStatus] = useState('IDLE'); // IDLE, HOLDING, ACTIVE
  const [holdProgress, setHoldProgress] = useState(0);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");

  const holdTimerRef = useRef(null);
  const progressIntervalRef = useRef(null);

  // 1. Initial Guest Check-in
  useEffect(() => {
    checkInGuest({
      guestId,
      guestName: guestNameParam,
      room: roomParam,
      hotelName
    });
  }, [checkInGuest, guestId, guestNameParam, roomParam, hotelName]);

  // 2. Subscribe to real-time updates when an emergency is active
  useEffect(() => {
    if (activeEmergency?.id) {
      const unsub = subscribeToEmergency(activeEmergency.id);
      const unsubMsgs = subscribeToMessages(activeEmergency.id);
      return () => {
        unsub();
        unsubMsgs();
      };
    }
  }, [activeEmergency?.id, subscribeToEmergency, subscribeToMessages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeEmergency) return;
    sendMessage(activeEmergency.id, chatInput, guestId);
    setChatInput("");
  };

  // Sync local status...
  useEffect(() => {
    if (activeEmergency) {
      setSosStatus(activeEmergency.status.toUpperCase());
    } else if (sosStatus !== 'HOLDING') {
      setSosStatus('IDLE');
      setIsChatOpen(false);
    }
  }, [activeEmergency?.status]);

  const startSosHold = () => {
    if (sosStatus !== 'IDLE') return;
    setSosStatus('HOLDING');
    
    progressIntervalRef.current = setInterval(() => {
      setHoldProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressIntervalRef.current);
          return 100;
        }
        return prev + 2;
      });
    }, 60);

    holdTimerRef.current = setTimeout(() => {
      triggerSOS();
    }, 3000);
  };

  const cancelSosHold = () => {
    if (sosStatus === 'HOLDING') {
      clearTimeout(holdTimerRef.current);
      clearInterval(progressIntervalRef.current);
      setSosStatus('IDLE');
      setHoldProgress(0);
    }
  };

  const triggerSOS = async (type = 'other') => {
    clearTimeout(holdTimerRef.current);
    clearInterval(progressIntervalRef.current);
    
    await triggerEmergency({
      userId: guestId,
      guestName: guestNameParam,
      room: roomParam,
      hotelName: hotelName,
      type: type, // fire, medical, security, other
      location: { lat: 34.0522, lng: -118.2437 },
    });
    
    setHoldProgress(100);
  };

  return (
    <div className="bg-surface font-body text-on-surface min-h-screen flex flex-col overflow-x-hidden md:max-w-md md:mx-auto md:shadow-2xl relative">
      <style>{`
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
            display: inline-block;
            line-height: 1;
            text-transform: none;
            letter-spacing: normal;
        }
        .bg-emergency-gradient {
            background: linear-gradient(135deg, #bb1b1b 0%, #fb4b41 100%);
        }
      `}</style>

      {/* Chat Overlay */}
      {isChatOpen && activeEmergency && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-end p-4">
          <div className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[80vh]">
            <header className="p-4 bg-primary text-on-primary flex justify-between items-center">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined font-black">chat_bubble</span>
                <h3 className="font-bold uppercase tracking-widest text-xs">Security Comms</h3>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center">
                <span className="material-symbols-outlined">close</span>
              </button>
            </header>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.senderId === guestId ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl text-sm shadow-sm ${
                    msg.senderId === guestId 
                      ? 'bg-primary text-on-primary rounded-tr-none' 
                      : 'bg-white text-on-surface rounded-tl-none border border-slate-200'
                  }`}>
                    <p>{msg.text}</p>
                    <span className="text-[10px] opacity-60 mt-1 block font-mono">
                      {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-100 flex gap-2">
              <input 
                type="text" 
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                placeholder="Message security..."
                className="flex-1 bg-slate-100 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button 
                type="submit"
                className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined">send</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {sosStatus === 'IDLE' || sosStatus === 'HOLDING' ? (
        <>
          {/* TopAppBar for IDLE */}
          <header className="fixed md:absolute top-0 w-full md:w-[28rem] z-50 bg-slate-50/80 backdrop-blur-xl shadow-sm flex items-center justify-between px-6 h-16">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-700 font-black">shield_with_heart</span>
              <h1 className="text-xl font-bold text-blue-900 font-headline tracking-tighter">SafeStay</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-[8px] font-black uppercase text-blue-700 tracking-widest">{hotelName}</p>
                <p className="text-[10px] font-bold text-slate-500">Room {roomParam}</p>
              </div>
            </div>
          </header>

          <main className="flex-1 flex flex-col items-center justify-center px-6 pt-20 pb-32">
            <section className="text-center mb-10">
              <h2 className="text-4xl font-black font-headline text-on-surface tracking-tighter mb-3 uppercase">Need Help?</h2>
              <p className="text-on-surface-variant text-sm font-medium max-w-xs mx-auto uppercase tracking-wide">Press and hold for 3 seconds to alert {hotelName} security</p>
            </section>

            {/* SOS Trigger Component */}
            <div className="relative group flex items-center justify-center">
              <div className="absolute inset-0 bg-tertiary-container/20 rounded-full scale-125 blur-3xl opacity-50"></div>
              
              {/* Progress Ring */}
              <svg className="absolute w-72 h-72 -rotate-90 pointer-events-none z-10">
                <circle
                  cx="144" cy="144" r="130"
                  className="stroke-surface-container-high"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="144" cy="144" r="130"
                  className="stroke-tertiary transition-all duration-75 ease-linear"
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 130}
                  strokeDashoffset={2 * Math.PI * 130 * (1 - holdProgress / 100)}
                />
              </svg>

              <button 
                onMouseDown={startSosHold}
                onMouseUp={cancelSosHold}
                onMouseLeave={cancelSosHold}
                onTouchStart={startSosHold}
                onTouchEnd={cancelSosHold}
                className={`
                  relative z-20 w-64 h-64 rounded-full bg-emergency-gradient shadow-[0px_0px_48px_rgba(187,27,27,0.3)] 
                  flex flex-col items-center justify-center border-[8px] border-surface
                  transition-transform duration-300 ease-in-out
                  ${sosStatus === 'HOLDING' ? 'scale-95 shadow-[0px_0px_80px_rgba(187,27,27,0.7)]' : 'hover:scale-[1.02]'}
                `}
              >
                <span className="text-on-tertiary font-headline font-black text-6xl tracking-tighter">SOS</span>
                <span className="text-on-tertiary/80 font-label text-[10px] mt-2 font-black uppercase tracking-[0.3em]">Hold to Alert</span>
              </button>
            </div>

            <section className="mt-16 w-full max-w-sm">
              <div className="grid grid-cols-3 gap-4">
                <button 
                  onClick={() => triggerSOS('fire')}
                  className="flex flex-col items-center justify-center bg-surface-container-low rounded-xl p-4 hover:bg-surface-container-highest transition-colors active:scale-95 duration-300 border border-slate-100"
                >
                  <div className="w-12 h-12 bg-surface-container-lowest rounded-full flex items-center justify-center mb-2 shadow-sm">
                    <span className="material-symbols-outlined text-tertiary">local_fire_department</span>
                  </div>
                  <span className="font-black text-[10px] uppercase tracking-widest text-on-surface">Fire</span>
                </button>
                <button 
                  onClick={() => triggerSOS('medical')}
                  className="flex flex-col items-center justify-center bg-surface-container-low rounded-xl p-4 hover:bg-surface-container-highest transition-colors active:scale-95 duration-300 border border-slate-100"
                >
                  <div className="w-12 h-12 bg-surface-container-lowest rounded-full flex items-center justify-center mb-2 shadow-sm">
                    <span className="material-symbols-outlined text-primary">medical_services</span>
                  </div>
                  <span className="font-black text-[10px] uppercase tracking-widest text-on-surface">Medical</span>
                </button>
                <button 
                  onClick={() => triggerSOS('security')}
                  className="flex flex-col items-center justify-center bg-surface-container-low rounded-xl p-4 hover:bg-surface-container-highest transition-colors active:scale-95 duration-300 border border-slate-100"
                >
                  <div className="w-12 h-12 bg-surface-container-lowest rounded-full flex items-center justify-center mb-2 shadow-sm">
                    <span className="material-symbols-outlined text-on-surface">gpp_maybe</span>
                  </div>
                  <span className="font-black text-[10px] uppercase tracking-widest text-on-surface">Safety</span>
                </button>
              </div>
            </section>
          </main>
        </>
      ) : (
        <>
          {/* TopAppBar for ACTIVE */}
          <header className="fixed md:absolute top-0 w-full z-50 bg-slate-50/80 backdrop-blur-xl flex items-center justify-between px-6 py-4 md:w-[28rem] border-b border-slate-100">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setSosStatus('IDLE')}
                className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-slate-200/50 transition-colors active:scale-95 duration-300"
              >
                <span className="material-symbols-outlined text-primary">arrow_back</span>
              </button>
              <h1 className="font-headline font-black text-xs uppercase tracking-widest text-on-primary-fixed-variant">Rescure Status</h1>
            </div>
            <div className="font-headline font-black text-primary text-sm opacity-30 uppercase tracking-tighter">SafeStay</div>
          </header>

          <main className="pt-24 pb-32 px-6 max-w-lg mx-auto min-h-screen">
            <div className="mb-10 relative">
              <div className="w-full h-56 rounded-3xl overflow-hidden bg-slate-900 relative border border-slate-200 shadow-2xl">
                 {isLoaded ? (
                   <GoogleMap
                     mapContainerStyle={mapContainerStyle}
                     center={center}
                     zoom={17}
                     options={mapOptions}
                   >
                     {/* Guest Marker */}
                     <Marker 
                       position={center}
                       icon={{
                         path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z',
                         fillColor: '#ef4444',
                         fillOpacity: 1,
                         strokeWeight: 2,
                         strokeColor: '#ffffff',
                         scale: 1.2,
                       }}
                     />
                     
                     {/* Assigned Staff Marker */}
                     {assignedStaff && (
                       <Marker 
                         position={{ lat: assignedStaff.lat, lng: assignedStaff.lng }}
                         icon={{
                           path: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
                           fillColor: '#22c55e',
                           fillOpacity: 1,
                           strokeWeight: 2,
                           strokeColor: '#ffffff',
                           scale: 1,
                         }}
                         label={{
                           text: 'RESPONDER',
                           color: '#ffffff',
                           fontSize: '8px',
                           fontWeight: 'bold',
                           className: 'mt-6 bg-green-500/80 px-2 py-0.5 rounded-full'
                         }}
                       />
                     )}
                   </GoogleMap>
                 ) : (
                   <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400 font-mono text-[10px] uppercase tracking-widest">
                      Initializing Maps...
                   </div>
                 )}
              </div>
              <div className="mt-6 text-center">
                <p className="font-black text-[10px] uppercase tracking-[0.3em] text-primary mb-2">Signal Sent</p>
                <h2 className="text-3xl font-black text-on-surface tracking-tighter uppercase leading-none">Security is deploying</h2>
              </div>
            </div>

            <div className="bg-surface-container-lowest rounded-3xl p-8 shadow-[0_32px_64px_rgba(0,0,0,0.05)] border border-surface-container-low">
              <div className="relative space-y-12">
                <div className="absolute left-[19px] top-2 bottom-2 w-0.5 bg-surface-container-high/30"></div>
                <div className="absolute left-[19px] top-2 h-1/2 w-1.5 bg-primary rounded-full -ml-[2px]"></div>

                <div className="relative flex gap-6 items-start group">
                  <div className="z-10 flex-shrink-0 w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white ring-8 ring-surface-container-lowest shadow-lg">
                    <span className="material-symbols-outlined text-lg">check</span>
                  </div>
                  <div>
                    <h3 className="font-black text-lg text-on-surface leading-tight uppercase tracking-widest">Alert Received</h3>
                    <p className="font-bold text-[10px] text-outline mt-1 uppercase opacity-50">Grand Plaza Central Command</p>
                  </div>
                </div>

                <div className="relative flex gap-6 items-start group">
                  <div className={`z-10 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ring-8 ring-surface-container-lowest shadow-lg ${activeEmergency?.assignedStaffId ? 'bg-primary text-white' : 'bg-primary-container text-primary animate-pulse'}`}>
                    <span className="material-symbols-outlined text-lg" style={{fontVariationSettings: "'FILL' 1"}}>person</span>
                  </div>
                  <div className="flex-grow">
                    <h3 className="font-black text-lg text-on-surface leading-tight uppercase tracking-widest">
                      {activeEmergency?.assignedStaffId ? 'Team En Route' : 'Deploying Team...'}
                    </h3>
                    {activeEmergency?.assignedStaffId && (
                      <div className="mt-4 flex items-center gap-3 bg-primary-container/20 p-4 rounded-2xl border border-primary-container/30">
                        <div className="w-12 h-12 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center overflow-hidden">
                          <span className="material-symbols-outlined text-slate-500">local_police</span>
                        </div>
                        <div>
                          <p className="text-xs font-black text-primary uppercase tracking-widest">Responder Unit</p>
                          <p className="text-sm font-bold text-slate-800">Unit {activeEmergency.assignedStaffId.slice(-4).toUpperCase()}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className={`relative flex gap-6 items-start group ${!activeEmergency?.assignedStaffId ? 'opacity-30' : ''}`}>
                  <div className="z-10 flex-shrink-0 w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-outline ring-8 ring-surface-container-lowest">
                    <span className="material-symbols-outlined text-lg">medical_services</span>
                  </div>
                  <div>
                    <h3 className="font-black text-lg text-on-surface leading-tight uppercase tracking-widest">Resolve</h3>
                    <p className="font-bold text-[10px] text-outline mt-1 italic uppercase">ETA 2-4 mins</p>
                  </div>
                </div>
              </div>

              <div className="mt-12 space-y-4">
                <button 
                  onClick={() => setIsChatOpen(true)}
                  className="w-full bg-primary text-on-primary py-5 px-6 rounded-2xl font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl shadow-primary/30 hover:bg-primary-dim"
                >
                    <span className="material-symbols-outlined font-black">chat_bubble</span>
                    Message Security
                </button>
                <button 
                  onClick={() => resolveEmergency(activeEmergency.id)}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-500 py-4 px-6 rounded-2xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                    Cancel Signal
                </button>
              </div>
            </div>

            <div className="mt-8 p-6 bg-red-50 rounded-3xl border border-red-100 flex gap-4 items-center">
              <span className="material-symbols-outlined text-red-600 font-black">shield</span>
              <div className="text-[11px]">
                <p className="font-black text-red-900 uppercase tracking-widest">Stay Calm & Visible</p>
                <p className="text-red-800 font-medium leading-relaxed">Security is moving to your exact GPS coordinates. Keep this screen active.</p>
              </div>
            </div>
          </main>
        </>
      )}

      {/* Bottom Navbar */}
      <nav className="fixed md:absolute bottom-0 left-0 w-full flex justify-around items-center px-4 pb-4 pt-2 bg-white/90 backdrop-blur-2xl shadow-[0_-8px_32px_rgba(0,0,0,0.1)] z-50 rounded-t-[3rem] border-t border-slate-50">
        <button className="flex flex-col items-center justify-center bg-primary-container/50 text-primary rounded-3xl px-8 py-3 transition-all active:scale-90 shadow-sm" >
          <span className="material-symbols-outlined mb-1 font-black" style={{fontVariationSettings: "'FILL' 1"}}>home</span>
          <span className="font-headline text-[9px] font-black uppercase tracking-widest">Home</span>
        </button>
        <button className="flex flex-col items-center justify-center text-slate-400 px-6 py-2 hover:bg-slate-50 rounded-3xl transition-all active:scale-90">
          <span className="material-symbols-outlined mb-1">notifications</span>
          <span className="font-headline text-[9px] font-black uppercase tracking-widest">Alerts</span>
        </button>
        <button className="flex flex-col items-center justify-center text-slate-400 px-6 py-2 hover:bg-slate-50 rounded-3xl transition-all active:scale-90">
          <span className="material-symbols-outlined mb-1">person</span>
          <span className="font-headline text-[9px] font-black uppercase tracking-widest">Profile</span>
        </button>
      </nav>
    </div>
  );
}
