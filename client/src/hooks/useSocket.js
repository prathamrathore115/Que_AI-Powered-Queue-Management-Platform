import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

let socketInstance = null;
const activeRooms = new Set();

function getSocket() {
  if (!socketInstance) {
    socketInstance = io(window.location.origin, {
      addTrailingSlash: false,
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    socketInstance.on('disconnect', reason => {
      if (reason === 'io server disconnect') socketInstance.connect();
    });

    // Re-join tracked rooms upon reconnect
    socketInstance.on('connect', () => {
      activeRooms.forEach((room) => {
        if (room.startsWith('business:')) {
          socketInstance.emit('join:business', room.replace('business:', ''));
        } else if (room.startsWith('queue:')) {
          socketInstance.emit('join:queue', room.replace('queue:', ''));
        } else if (room.startsWith('ticket:')) {
          socketInstance.emit('join:ticket', room.replace('ticket:', ''));
        }
      });
    });
  }
  return socketInstance;
}

export function reconnectSocket() {
  if (socketInstance) socketInstance.disconnect().connect();
}

export function useSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    const s = getSocket();
    socketRef.current = s;

    setIsConnected(s.connected);

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
    };
  }, []);

  const joinBusinessRoom = useCallback((businessId) => {
    if (!businessId) return;
    const roomKey = `business:${businessId}`;
    activeRooms.add(roomKey);
    const s = getSocket();
    s.emit('join:business', businessId);
  }, []);

  const leaveBusinessRoom = useCallback((businessId) => {
    if (!businessId) return;
    const roomKey = `business:${businessId}`;
    activeRooms.delete(roomKey);
    const s = getSocket();
    s.emit('leave:room', `business:${businessId}:ops`);
  }, []);

  const joinQueueRoom = useCallback((queueId) => {
    if (!queueId) return;
    const roomKey = `queue:${queueId}`;
    activeRooms.add(roomKey);
    const s = getSocket();
    s.emit('join:queue', queueId);
  }, []);

  const leaveQueueRoom = useCallback((queueId) => {
    if (!queueId) return;
    const roomKey = `queue:${queueId}`;
    activeRooms.delete(roomKey);
    const s = getSocket();
    s.emit('leave:room', `queue:${queueId}:public`);
  }, []);

  const joinTicketRoom = useCallback((tokenOrId) => {
    if (!tokenOrId) return;
    const roomKey = `ticket:${tokenOrId}`;
    activeRooms.add(roomKey);
    const s = getSocket();
    s.emit('join:ticket', tokenOrId);
  }, []);

  const leaveTicketRoom = useCallback((tokenOrId) => {
    if (!tokenOrId) return;
    const roomKey = `ticket:${tokenOrId}`;
    activeRooms.delete(roomKey);
    const s = getSocket();
    s.emit('leave:room', `ticket:${tokenOrId}`);
  }, []);

  const on = useCallback((event, callback) => {
    const s = getSocket();
    s.on(event, callback);
    return () => {
      s.off(event, callback);
    };
  }, []);

  return {
    socket: getSocket(),
    isConnected,
    joinBusinessRoom,
    leaveBusinessRoom,
    joinQueueRoom,
    leaveQueueRoom,
    joinTicketRoom,
    leaveTicketRoom,
    on,
  };
}
