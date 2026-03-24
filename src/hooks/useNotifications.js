import { useEffect, useState } from 'react';
import { getToken, onMessage } from 'firebase/messaging';
import { messaging } from '../services/firebase';
import { useEmergencyStore } from '../store/emergencyStore';

export function useNotifications() {
  const [token, setToken] = useState(null);
  const { user, saveFcmToken } = useEmergencyStore();

  useEffect(() => {
    if (!user) return;

    const requestPermission = async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          const currentToken = await getToken(messaging, {
            vapidKey: 'BIs9...Your_VAPID_Key_Here...' // TODO: Replace with real VAPID key if provided
          });
          if (currentToken) {
            setToken(currentToken);
            saveFcmToken(user.uid, currentToken);
          } else {
            console.log('No registration token available. Request permission to generate one.');
          }
        }
      } catch (err) {
        console.error('An error occurred while retrieving token. ', err);
      }
    };

    requestPermission();

    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('Message received. ', payload);
      // You can trigger a local notification here or update UI
    });

    return () => unsubscribe();
  }, [user, saveFcmToken]);

  return token;
}
