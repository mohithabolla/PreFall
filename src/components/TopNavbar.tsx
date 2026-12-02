import React, { useState, useEffect } from 'react';
import { Bell, ShieldAlert, Wifi, ChevronDown, Menu } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useSocket } from '../hooks/useSocket';
import { useGlobal } from '../context/GlobalContext';

interface TopNavbarProps {
  onMenuToggle: () => void;
}

export default function TopNavbar({ onMenuToggle }: TopNavbarProps) {
  const { notifications, addNotification, clearNotifications } = useGlobal();
  const [showNotifications, setShowNotifications] = useState(false);
  const [deviceConnected, setDeviceConnected] = useState(true);
  const [latestFall, setLatestFall] = useState<any>(null);
  const { socket } = useSocket();

  useEffect(() => {
    if (socket) {
      socket.on('new-alert', (alert) => {
        addNotification({
            title: 'Fall Detected',
            message: 'Fall detected via socket event.',
            timestamp: alert.timestamp,
            type: 'critical'
        });
        setLatestFall(alert);
        // Clear fall banner after 10s
        setTimeout(() => setLatestFall(null), 10000);
      });
      socket.on('connect', () => setDeviceConnected(true));
      socket.on('disconnect', () => setDeviceConnected(false));
    }
  }, [socket, addNotification]);

  return (
    <div className="relative z-40">
      <AnimatePresence>
        {latestFall && (
          <motion.div 
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            exit={{ y: -100 }}
            className="bg-alert-orange text-white py-3 px-6 flex items-center justify-center gap-4 font-black tracking-widest uppercase text-sm shadow-2xl"
          >
            <ShieldAlert className="animate-bounce" />
            CRITICAL ALERT: Fall Detected at {new Date(latestFall.timestamp).toLocaleTimeString()}
            <ShieldAlert className="animate-bounce" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 transition-smooth">
        <div className="flex items-center gap-4 lg:gap-6">
          <button 
            onClick={onMenuToggle}
            className="lg:hidden p-2 hover:bg-slate-100 rounded-xl transition-smooth text-slate-600"
          >
            <Menu size={24} />
          </button>
          
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full">
            <div className={`w-2 h-2 rounded-full ${deviceConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
              {deviceConnected ? 'System Online' : 'System Offline'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 lg:gap-6">
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 lg:p-3 hover:bg-slate-100 rounded-2xl transition-smooth relative text-slate-600"
            >
              <Bell size={22} />
              {notifications.length > 0 && (
                <span className="absolute top-2 right-2 w-5 h-5 bg-alert-orange text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white">
                  {notifications.length}
                </span>
              )}
            </button>
            
            <AnimatePresence>
              {showNotifications && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-4 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
                >
                  <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                    <span className="font-black text-xs uppercase tracking-widest">Notifications</span>
                    <button className="text-[10px] font-bold text-primary-blue" onClick={clearNotifications}>Clear All</button>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs font-bold">No new notifications</div>
                    ) : (
                      notifications.map((n, i) => (
                        <div key={i} className="p-4 border-b border-slate-100 hover:bg-slate-50 transition-smooth cursor-pointer">
                          <div className="flex gap-3">
                            <div className="w-8 h-8 bg-red-100 text-red-600 rounded-lg flex items-center justify-center shrink-0">
                              <ShieldAlert size={16} />
                            </div>
                            <div>
                              <p className="text-xs font-bold">{n.title}</p>
                              <p className="text-[10px] text-slate-500 mt-1">{n.message}</p>
                              <p className="text-[10px] text-slate-400 mt-1">{new Date(n.timestamp).toLocaleString()}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="hidden lg:block h-10 w-[1px] bg-slate-200" />

          <div className="flex items-center gap-3 cursor-pointer group">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-black text-primary-dark">Admin Panel</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Superuser</p>
            </div>
            <div className="w-10 h-10 bg-primary-dark rounded-xl flex items-center justify-center text-white font-black shadow-lg shadow-primary-dark/20 group-hover:scale-105 transition-smooth">
              A
            </div>
            <ChevronDown size={16} className="hidden sm:block text-slate-400 group-hover:text-primary-dark transition-smooth" />
          </div>
        </div>
      </div>
    </div>
  );
}
