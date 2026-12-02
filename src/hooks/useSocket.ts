import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_ORIGIN } from '../services/api';

let socket: Socket;

export function useSocket() {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    socket = io(API_ORIGIN || undefined);

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return { socket, isConnected };
}
