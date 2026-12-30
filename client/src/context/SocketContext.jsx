import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { connectSocket, disconnectSocket } from '../services/socket';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      setSocket(null);
      setConnected(false);
      return undefined;
    }

    const s = connectSocket();
    setSocket(s);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onConnectError = () => setConnected(false);

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);
    s.on('connect_error', onConnectError);

    if (s.connected) setConnected(true);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      s.off('connect_error', onConnectError);
    };
  }, [user, token]);

  const joinServiceRoom = useCallback(
    (serviceId, queueDate) => {
      if (!socket || !serviceId) return;
      socket.emit('join:service', { serviceId, queueDate });
    },
    [socket]
  );

  const leaveServiceRoom = useCallback(
    (serviceId, queueDate) => {
      if (!socket || !serviceId) return;
      socket.emit('leave:service', { serviceId, queueDate });
    },
    [socket]
  );

  return (
    <SocketContext.Provider value={{ socket, connected, joinServiceRoom, leaveServiceRoom }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
