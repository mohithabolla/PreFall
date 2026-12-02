import React, { useState, useEffect } from 'react';
import { Bluetooth, RefreshCw, Smartphone, CheckCircle2, XCircle, ChevronRight, Signal } from 'lucide-react';
import { Button, Card } from './components/UI';
import { useBluetooth } from './context/BluetoothContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';

export default function BluetoothConnectPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { 
    isConnected, 
    availableDevices, 
    isScanning, 
    scan, 
    connectToDevice, 
    error 
  } = useBluetooth();

  const [connectingId, setConnectingId] = useState<string | null>(null);

  useEffect(() => {
    if (isConnected) {
      const timer = setTimeout(() => navigate('/dashboard'), 1500);
      return () => clearTimeout(timer);
    }
  }, [isConnected, navigate]);

  const handleConnect = async (device: any) => {
    setConnectingId(device.id);
    await connectToDevice(device);
    setConnectingId(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-6 transition-smooth">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full space-y-8"
      >
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-[32px] bg-primary-blue text-white shadow-2xl shadow-primary-blue/30 mb-4">
            <Bluetooth size={40} className={isScanning ? 'animate-pulse' : ''} />
          </div>
          <h1 className="text-3xl font-black text-primary-dark dark:text-white tracking-tight uppercase">
            {isConnected ? t('device_connected') : t('connect_device')}
          </h1>
          <p className="text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest text-[10px]">
            {isConnected ? t('redirecting_to_dashboard') : t('scan_for_esp32')}
          </p>
        </div>

        <Card className="p-0 overflow-hidden border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xl shadow-slate-200/50 dark:shadow-none">
          <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              {isScanning ? t('scanning') : t('available_devices')}
            </span>
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={scan} 
                disabled={isScanning || isConnected}
                className="h-8 text-[10px] font-black uppercase tracking-widest hover:bg-primary-blue/5 text-primary-blue"
              >
                <RefreshCw size={14} className={`mr-2 ${isScanning ? 'animate-spin' : ''}`} />
                {t('refresh')}
              </Button>
              <Button 
                variant="primary" 
                size="sm" 
                onClick={scan} 
                disabled={isScanning || isConnected}
                className="h-8 text-[10px] font-black uppercase tracking-widest px-4"
              >
                {t('start_scan')}
              </Button>
            </div>
          </div>

          <div className="divide-y divide-slate-50 dark:divide-slate-700 max-h-[400px] overflow-y-auto">
            <AnimatePresence mode="popLayout">
              {availableDevices.length === 0 && !isScanning ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-12 text-center space-y-4"
                >
                  <div className="w-16 h-16 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center mx-auto text-slate-300">
                    <Smartphone size={32} />
                  </div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    {t('no_devices_found')}
                  </p>
                </motion.div>
              ) : (
                availableDevices.map((device) => (
                  <motion.div
                    key={device.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700 transition-smooth group cursor-pointer"
                    onClick={() => !isConnected && handleConnect(device)}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-smooth ${
                        isConnected ? 'bg-green-50 text-green-500' : 'bg-primary-blue/5 text-primary-blue group-hover:bg-primary-blue group-hover:text-white'
                      }`}>
                        <Smartphone size={24} />
                      </div>
                      <div>
                        <h3 className="font-black text-primary-dark dark:text-white tracking-tight">{device.name}</h3>
                        <div className="flex flex-col gap-1 mt-1">
                          <div className="flex items-center gap-2">
                            <Signal size={10} className="text-slate-300" />
                            <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                              Selected via Web Bluetooth
                            </span>
                          </div>
                          <span className="text-[7px] font-bold text-slate-300 uppercase tracking-tight">
                            ID: {device.id}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {isConnected ? (
                      <CheckCircle2 className="text-green-500" size={24} />
                    ) : (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        disabled={connectingId !== null}
                        className="opacity-0 group-hover:opacity-100 transition-smooth"
                      >
                        {connectingId === device.id ? (
                          <RefreshCw size={16} className="animate-spin" />
                        ) : (
                          <ChevronRight size={20} />
                        )}
                      </Button>
                    )}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </Card>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400"
          >
            <XCircle size={20} />
            <p className="text-xs font-bold uppercase tracking-tight">{error}</p>
          </motion.div>
        )}

        <div className="flex justify-center">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/device')}
            className="text-slate-400 hover:text-primary-dark dark:hover:text-white text-[10px] font-black uppercase tracking-widest"
          >
            Back to device status
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
