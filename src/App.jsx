import React, { useState, useEffect, useMemo } from 'react';
import { 
  MapPin, Navigation, PlusCircle, User, Clock, CheckCircle2, 
  ChevronRight, Search, Zap, Coffee, Trophy, 
  Activity, ShieldCheck, Map as MapIcon, CreditCard, Settings,
  LogOut, Star, TrendingUp, X, AlertTriangle
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { 
  getFirestore, collection, doc, setDoc, 
  onSnapshot, updateDoc, increment, serverTimestamp 
} from 'firebase/firestore';
import { 
  getAuth, signInAnonymously, onAuthStateChanged 
} from 'firebase/auth';

// --- PROJECT HAMSTER FIREBASE CONFIG ---
const firebaseConfig = {
  apiKey: "REPLACE_ME",
  authDomain: "REPLACE_ME.firebaseapp.com",
  projectId: "REPLACE_ME",
  storageBucket: "REPLACE_ME.appspot.com",
  messagingSenderId: "REPLACE_ME",
  appId: "REPLACE_ME"
};

// Initialize Firebase only if keys are provided
const isFirebaseConfigured = firebaseConfig.apiKey !== "REPLACE_ME" && firebaseConfig.apiKey !== "";
let app, auth, db;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (e) { console.error("Firebase Init Error:", e); }
}

const appId = 'parking-spot-pro';
const INITIAL_COINS = 500;
const REPORT_REWARD = 50;

// Mock data for Demo Mode
const MOCK_SPOTS = [
  { id: '1', type: 'Street', lat: 35, lng: 40, status: 'open', price: 'Free', trust: 98 },
  { id: '2', type: 'Garage', lat: 55, lng: 30, status: 'open', price: '$4/hr', trust: 85 },
  { id: '3', type: 'Driveway', lat: 42, lng: 60, status: 'closed', price: 'Free', trust: 92 },
];

const App = () => {
  const [user, setUser] = useState(isFirebaseConfigured ? null : { uid: 'demo-user' });
  const [profile, setProfile] = useState(isFirebaseConfigured ? null : { coins: INITIAL_COINS, trust: 0.95, reportsCount: 5, username: 'DemoDriver' });
  const [spots, setSpots] = useState(isFirebaseConfigured ? [] : MOCK_SPOTS);
  const [view, setView] = useState('map'); 
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [isReporting, setIsReporting] = useState(false);
  const [passiveAlert, setPassiveAlert] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState(null);

  // Auth & Data Sync
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const unsubscribeAuth = onAuthStateChanged(auth, (u) => {
      if (!u) signInAnonymously(auth);
      setUser(u);
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user || !isFirebaseConfigured || user.uid === 'demo-user') return;

    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'userData');
    const spotsRef = collection(db, 'artifacts', appId, 'public', 'data', 'spots');

    const unsubProfile = onSnapshot(profileRef, (snap) => {
      if (snap.exists()) setProfile(snap.data());
      else setDoc(profileRef, { coins: INITIAL_COINS, trust: 0.95, reportsCount: 0, joinedAt: serverTimestamp(), username: `Driver_${user.uid.slice(0, 4)}` });
    });

    const unsubSpots = onSnapshot(spotsRef, (snap) => {
      setSpots(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    return () => { unsubProfile(); unsubSpots(); };
  }, [user]);

  // Demo behavior for reporting
  const handleReportSpot = async (type) => {
    setIsReporting(true);
    setTimeout(() => {
      if (!isFirebaseConfigured) {
        setProfile(prev => ({ ...prev, coins: prev.coins + REPORT_REWARD, reportsCount: prev.reportsCount + 1 }));
      }
      setStatusMsg(`Success! +${REPORT_REWARD} SpotCoins earned.`);
      setIsReporting(false);
      setView('map');
      setPassiveAlert(false);
      setTimeout(() => setStatusMsg(null), 3000);
    }, 1500);
  };

  const filteredSpots = useMemo(() => {
    return spots.filter(s => s.type.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [spots, searchQuery]);

  if (!user || !profile) return <div className="h-screen bg-slate-950 flex items-center justify-center font-black italic text-blue-500 animate-pulse uppercase tracking-widest">Loading...</div>;

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-white font-sans overflow-hidden select-none">
      {!isFirebaseConfigured && (
        <div className="bg-amber-500 text-black text-[10px] font-black uppercase tracking-widest py-1 text-center z-[300]">
          Running in Demo Mode (Offline)
        </div>
      )}

      {statusMsg && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[200] w-[90%] max-w-sm">
          <div className="bg-emerald-500 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border border-white/20">
            <CheckCircle2 size={20} className="shrink-0" />
            <span className="font-black text-xs uppercase tracking-widest">{statusMsg}</span>
          </div>
        </div>
      )}

      <header className="px-6 py-5 bg-slate-900/50 backdrop-blur-2xl border-b border-white/5 flex justify-between items-center z-50">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-600/30">
            <Navigation size={24} fill="white" className="transform rotate-45" />
          </div>
          <h1 className="text-xl font-black tracking-tighter uppercase italic">ParkingSpot</h1>
        </div>
        <button onClick={() => setView('profile')} className="flex items-center gap-3 bg-slate-800/80 px-5 py-2.5 rounded-full border border-white/5">
          <Trophy size={16} className="text-yellow-500" />
          <span className="text-sm font-black">{profile.coins.toLocaleString()}</span>
        </button>
      </header>

      <main className="flex-1 relative">
        {view === 'map' && (
          <>
            <div className="absolute inset-0 bg-slate-950">
              <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: `linear-gradient(#475569 1px, transparent 1px), linear-gradient(90deg, #475569 1px, transparent 1px)`, backgroundSize: '40px 40px' }}></div>
              {filteredSpots.map(spot => (
                <button key={spot.id} onClick={() => setSelectedSpot(spot)} className={`absolute p-3 rounded-[1.2rem] transform transition-all ${spot.status === 'open' ? 'bg-emerald-500' : 'bg-slate-700'}`} style={{ top: `${spot.lat}%`, left: `${spot.lng}%` }}>
                  <MapPin size={26} fill="white" />
                </button>
              ))}
              <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2">
                <div className="w-12 h-12 bg-blue-600 rounded-full border-[4px] border-white flex items-center justify-center shadow-[0_0_40px_rgba(37,99,235,0.6)]"><Navigation size={22} fill="white" /></div>
              </div>
            </div>

            <div className="absolute top-8 left-6 right-6 z-10">
              <div className="bg-slate-900/95 backdrop-blur-2xl rounded-[2rem] flex items-center p-5 border border-white/10">
                <Search size={22} className="text-slate-500 mr-4" />
                <input type="text" placeholder="Search spots..." className="bg-transparent border-none outline-none flex-1 font-black" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
            </div>

            {selectedSpot && (
              <div className="absolute bottom-10 left-6 right-6 bg-slate-900/95 backdrop-blur-3xl border border-white/10 rounded-[3rem] p-8 shadow-2xl">
                <div className="flex justify-between items-start mb-8">
                  <h3 className="text-3xl font-black italic tracking-tighter">{selectedSpot.type}</h3>
                  <span className="text-3xl font-black">{selectedSpot.price}</span>
                </div>
                <div className="flex gap-4">
                  <button onClick={() => { setStatusMsg("Navigation started!"); setSelectedSpot(null); }} className="flex-1 bg-blue-600 py-5 rounded-2xl font-black uppercase tracking-widest shadow-2xl flex justify-center gap-3"><Navigation size={20} fill="white" /> Navigate</button>
                  <button onClick={() => setSelectedSpot(null)} className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center"><X size={28} /></button>
                </div>
              </div>
            )}
          </>
        )}

        {view === 'report' && (
          <div className="p-8 h-full bg-slate-950">
            <h2 className="text-5xl font-black tracking-tighter mb-4 italic">Share & Earn</h2>
            <div className="space-y-5 mt-12">
              <button onClick={() => handleReportSpot('leaving')} disabled={isReporting} className="w-full bg-emerald-600/10 border border-emerald-500/30 p-10 rounded-[3rem] flex items-center justify-between group">
                <div className="flex items-center gap-8">
                  <div className="w-20 h-20 bg-emerald-500 rounded-[2rem] flex items-center justify-center"><LogOut size={36} /></div>
                  <div className="text-left"><p className="font-black text-3xl italic">I'm Leaving</p><p className="text-sm font-black text-emerald-500 uppercase">+50 pts</p></div>
                </div>
                <ChevronRight size={28} />
              </button>
            </div>
          </div>
        )}

        {view === 'profile' && (
          <div className="p-8 h-full bg-slate-950">
            <div className="flex items-center gap-8 mb-14 mt-4">
              <div className="w-28 h-28 bg-gradient-to-br from-indigo-500 to-blue-700 rounded-[2.5rem] flex items-center justify-center border-4 border-slate-900 shadow-2xl"><User size={56} /></div>
              <div><h2 className="text-4xl font-black italic">{profile.username}</h2><p className="text-blue-400 font-black text-xs uppercase tracking-[0.3em]">Elite Driver</p></div>
            </div>
            <div className="grid grid-cols-2 gap-5 mb-14">
              <div className="bg-slate-900 p-7 rounded-[2.5rem] border border-white/5">
                <p className="text-slate-500 text-[10px] font-black uppercase mb-3">Reports</p>
                <p className="text-4xl font-black">{profile.reportsCount}</p>
              </div>
              <div className="bg-slate-900 p-7 rounded-[2.5rem] border border-white/5">
                <p className="text-slate-500 text-[10px] font-black uppercase mb-3">Coins</p>
                <p className="text-4xl font-black text-blue-400">{profile.coins}</p>
              </div>
            </div>
          </div>
        )}

        {isReporting && (
          <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-3xl flex flex-col items-center justify-center z-[200]">
            <div className="relative mb-10">
              <div className="w-32 h-32 border-8 border-blue-600/20 rounded-full animate-pulse"></div>
              <div className="absolute top-0 left-0 w-32 h-32 border-t-8 border-blue-500 rounded-full animate-spin"></div>
            </div>
            <p className="text-2xl font-black italic uppercase animate-pulse">Syncing Signal</p>
          </div>
        )}
      </main>

      <nav className="p-8 bg-slate-900/90 backdrop-blur-3xl border-t border-white/5 flex justify-around items-center z-50">
        <button onClick={() => setView('map')} className={`flex flex-col items-center gap-2 ${view === 'map' ? 'text-blue-500' : 'text-slate-500'}`}>
          <MapIcon size={28} fill={view === 'map' ? 'currentColor' : 'none'} />
          <span className="text-[10px] font-black uppercase">Network</span>
        </button>
        <button onClick={() => setView('report')} className={`relative -top-14 w-24 h-24 bg-blue-600 rounded-[2.5rem] flex items-center justify-center shadow-2xl border-[8px] border-slate-950 ${view === 'report' ? 'bg-emerald-500' : ''}`}>
          <PlusCircle size={44} className="text-white" />
        </button>
        <button onClick={() => setView('profile')} className={`flex flex-col items-center gap-2 ${view === 'profile' ? 'text-blue-500' : 'text-slate-500'}`}>
          <User size={28} fill={view === 'profile' ? 'currentColor' : 'none'} />
          <span className="text-[10px] font-black uppercase">Account</span>
        </button>
      </nav>
    </div>
  );
};

export default App;
