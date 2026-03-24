import { create } from 'zustand';
import { db, auth } from '../services/firebase';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  doc, 
  onSnapshot, 
  query, 
  where,
  orderBy,
  serverTimestamp,
  setDoc,
  getDoc,
  deleteDoc
} from 'firebase/firestore';

export const useEmergencyStore = create((set, get) => ({
  activeEmergency: null,
  alerts: [],
  messages: [],
  staffLocations: {},
  guests: [],
  user: null,
  staffProfile: null,

  setUser: (user) => set({ user }),

  setStaffProfile: (profile) => set({ staffProfile: profile }),

  loginWithGoogle: async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      return result.user;
    } catch (error) {
      console.error("Google Sign-In Error:", error);
      throw error;
    }
  },

  fetchStaffProfile: async (uid) => {
    const docRef = doc(db, 'staff', uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const profile = docSnap.data();
      set({ staffProfile: profile });
      return profile;
    }
    set({ staffProfile: null });
    return null;
  },

  saveStaffProfile: async (uid, details) => {
    const docRef = doc(db, 'staff', uid);
    const profile = {
      uid,
      name: details.name,
      role: details.role,
      hotelName: details.hotelName,
      email: details.email,
      updatedAt: serverTimestamp()
    };
    await setDoc(docRef, profile, { merge: true });
    set({ staffProfile: profile });
  },

  logout: async () => {
    await auth.signOut();
    set({ user: null, staffProfile: null, alerts: [], guests: [] });
  },

  resolveEmergency: async (alertId) => {
    const docRef = doc(db, 'alerts', alertId);
    await updateDoc(docRef, { 
      status: 'resolved',
      resolvedAt: serverTimestamp() 
    });
    set({ activeEmergency: null });
  },

  saveFcmToken: async (userId, token) => {
    try {
      await setDoc(doc(db, 'staffLocations', userId), {
        fcmToken: token,
        lastUpdated: serverTimestamp()
      }, { merge: true });
    } catch (err) {
      console.error("Error saving FCM token:", err);
    }
  },
  
  // ─── Alerts (hotel-scoped) ───────────────────────────────────────────────
  subscribeToAlerts: (hotelName) => {
    let q;
    if (hotelName) {
      q = query(
        collection(db, 'alerts'),
        where('hotelName', '==', hotelName),
        where('status', 'in', ['pending', 'assigned', 'resolved']),
        orderBy('timestamp', 'desc')
      );
    } else {
      // Fallback: all alerts (for admins without a hotel filter)
      q = query(
        collection(db, 'alerts'),
        where('status', 'in', ['pending', 'assigned', 'resolved']),
        orderBy('timestamp', 'desc')
      );
    }
    
    return onSnapshot(q, (snapshot) => {
      const alerts = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      set({ alerts });
    });
  },

  triggerEmergency: async (details) => {
    try {
      const docRef = await addDoc(collection(db, 'alerts'), {
        userId: details.userId || 'guest-1',
        type: details.type || 'other',
        location: details.location,
        room: details.room || 'Unknown',
        guestName: details.guestName || 'Guest',
        hotelName: details.hotelName || 'Unknown Hotel',
        status: 'pending',
        timestamp: serverTimestamp(),
      });

      // Also track/update guest record so dashboard Guests tab stays live
      if (details.hotelName && details.userId) {
        await setDoc(doc(db, 'guests', details.userId), {
          userId: details.userId,
          guestName: details.guestName || 'Guest',
          room: details.room || 'Unknown',
          hotelName: details.hotelName,
          lastSeen: serverTimestamp(),
          activeAlertId: docRef.id,
        }, { merge: true });
      }

      set({ activeEmergency: { id: docRef.id, ...details, status: 'pending' } });
      return docRef.id;
    } catch (error) {
      console.error("Error triggering emergency:", error);
    }
  },

  updateAlertStatus: async (alertId, status, staffId = null) => {
    const docRef = doc(db, 'alerts', alertId);
    const updates = { status };
    if (staffId) updates.assignedStaffId = staffId;
    await updateDoc(docRef, updates);
  },

  // ─── Guests (hotel-scoped) ───────────────────────────────────────────────
  subscribeToGuests: (hotelName) => {
    if (!hotelName) return () => {};
    const q = query(
      collection(db, 'guests'),
      where('hotelName', '==', hotelName),
      orderBy('lastSeen', 'desc')
    );

    return onSnapshot(q, (snapshot) => {
      const guests = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      set({ guests });
    });
  },

  // Register a guest checkin (called on GuestHome mount when URL params exist)
  checkInGuest: async (details) => {
    if (!details.guestId || !details.hotelName) return;
    await setDoc(doc(db, 'guests', details.guestId), {
      userId: details.guestId,
      guestName: details.guestName || 'Guest',
      room: details.room || 'Unknown',
      hotelName: details.hotelName,
      lastSeen: serverTimestamp(),
      activeAlertId: null,
    }, { merge: true });
  },

  // ─── Real-time Chat (Firestore) ──────────────────────────────────────────
  subscribeToMessages: (alertId) => {
    const q = query(
      collection(db, 'messages'),
      where('alertId', '==', alertId),
      orderBy('timestamp', 'asc')
    );

    return onSnapshot(q, (snapshot) => {
      const messages = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      set({ messages });
    });
  },

  sendMessage: async (alertId, text, senderId) => {
    await addDoc(collection(db, 'messages'), {
      alertId,
      text,
      senderId,
      timestamp: serverTimestamp()
    });
  },

  // ─── Staff Tracking (Firestore) ──────────────────────────────────────────
  updateStaffLocation: async (staffId, location) => {
    const docRef = doc(db, 'staffLocations', staffId);
    await setDoc(docRef, {
      staffId,
      ...location,
      lastUpdated: serverTimestamp()
    }, { merge: true });
  },

  subscribeToStaff: () => {
    return onSnapshot(collection(db, 'staffLocations'), (snapshot) => {
      const locations = {};
      snapshot.forEach(d => {
        locations[d.id] = d.data();
      });
      set({ staffLocations: locations });
    });
  },

  // ─── Legacy/Compatibility for Guest View ─────────────────────────────────
  subscribeToEmergency: (id) => {
    return onSnapshot(doc(db, 'alerts', id), (d) => {
      if (d.exists()) {
        set({ activeEmergency: { id: d.id, ...d.data() } });
      } else {
        set({ activeEmergency: null });
      }
    });
  },
}));
