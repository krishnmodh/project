import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { apiRequest, getToken } from '../services/api';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveToast, setLiveToast] = useState(null);
  const [lastNotification, setLastNotification] = useState(null);

  const refreshUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await apiRequest('/notifications', { params: { limit: 1 } });
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore transient polling failures
    }
  }, [user]);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  useEffect(() => {
    if (!user) return undefined;
    const token = getToken();
    if (!token) return undefined;

    const socketUrl = import.meta.env.VITE_SOCKET_URL || window.location.origin;
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (notification) => {
      setUnreadCount((c) => c + 1);
      setLastNotification(notification);
      setLiveToast(notification);
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  useEffect(() => {
    if (!liveToast) return undefined;
    const timer = setTimeout(() => setLiveToast(null), 6000);
    return () => clearTimeout(timer);
  }, [liveToast]);

  return (
    <SocketContext.Provider
      value={{
        unreadCount,
        setUnreadCount,
        refreshUnreadCount,
        lastNotification,
        liveToast,
        dismissToast: () => setLiveToast(null),
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
