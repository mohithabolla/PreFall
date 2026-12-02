import React, { Suspense } from 'react';
import { 
  Bluetooth, 
  Activity, 
  ShieldAlert, 
  Wifi, 
  WifiOff, 
  RefreshCw,
  X,
  AlertTriangle,
  Clock,
  Search,
  Zap,
  PhoneCall,
  Bell
} from 'lucide-react';
import { Button, Card } from './components/UI';
import { motion, AnimatePresence } from 'motion/react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows } from '@react-three/drei';
import HumanModel from './components/HumanModel';
import { useGlobal } from './context/GlobalContext';
import { useTranslation } from 'react-i18next';

export default function Dashboard() {
  const { t } = useTranslation();
  const { 
    isFalling, 
    triggerFall, 
    resetFall,
    sensorData,
    motionState,
    bluetoothStatus,
    bluetoothError,
    deviceName,
    connectBluetooth,
    disconnectBluetooth,
    alertError
  } = useGlobal();

  return (
    <div className={`flex flex-col h-full bg-slate-50 transition-all duration-500 ${isFalling ? 'ring-[8px] ring-inset ring-red-600' : ''}`}>
      
      {/* Emergency Global Banner (Compact & Non-Blocking) */}
      <AnimatePresence>
        {isFalling && (
          <motion.div 
            initial={{ y: -50, opacity: 0 }} 
            animate={{ y: 0, opacity: 1 }} 
            exit={{ y: -50, opacity: 0 }}
            className="absolute top-0 left-0 right-0 h-1 bg-red-600 z-[100] animate-pulse"
          />
        )}
      </AnimatePresence>

      <div className="flex flex-1 overflow-hidden relative">
        
        {/* Main 3D Stage (ALWAYS VISIBLE) */}
        <div className="flex-1 relative overflow-hidden bg-slate-100">
          
          {/* Top Control Cluster */}
          <div className="absolute top-6 left-6 z-10 space-y-4">
            <div className="bg-white/90 backdrop-blur-md p-5 rounded-[1.5rem] shadow-xl border border-white/50">
              <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase leading-none mb-1">
                FALLGUARD <span className="text-blue-600">PRO</span>
              </h1>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${bluetoothStatus === 'CONNECTED' ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
                <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                  {bluetoothStatus === 'CONNECTED' ? `LIVE: ${deviceName}` : 'DISCONNECTED'}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button 
                variant={bluetoothStatus === 'CONNECTED' ? 'secondary' : 'primary'}
                className="rounded-xl h-10 px-5 shadow-lg font-black uppercase text-[10px] tracking-widest"
                onClick={bluetoothStatus === 'CONNECTED' ? disconnectBluetooth : connectBluetooth}
              >
                {bluetoothStatus === 'CONNECTED' ? <WifiOff size={14} className="mr-2" /> : <Wifi size={14} className="mr-2" />}
                {bluetoothStatus === 'CONNECTED' ? 'STOP' : 'CONNECT'}
              </Button>

              {bluetoothStatus !== 'CONNECTED' && (
                <Button variant="secondary" className="rounded-xl h-10 px-3 shadow-lg" onClick={connectBluetooth}>
                    <RefreshCw size={14} />
                </Button>
              )}
            </div>
          </div>

          {/* COMPACT ALERT CARD (NON-BLOCKING) */}
          <div className="absolute top-6 right-6 z-50 w-80 space-y-3 pointer-events-none">
            <AnimatePresence>
              {isFalling && (
                <motion.div 
                  initial={{ x: 100, opacity: 0 }} 
                  animate={{ x: 0, opacity: 1 }} 
                  exit={{ x: 100, opacity: 0 }}
                  className="bg-white rounded-2xl shadow-[0_20px_50px_rgba(220,38,38,0.2)] border-l-8 border-red-600 p-5 pointer-events-auto relative overflow-hidden"
                >
                   <div className="absolute top-0 right-0 p-2">
                      <button onClick={resetFall} className="text-slate-400 hover:text-red-600 transition-colors">
                        <X size={16} />
                      </button>
                   </div>
                   <div className="flex items-start gap-4">
                      <div className="bg-red-50 p-2 rounded-xl text-red-600 animate-bounce">
                         <ShieldAlert size={24} />
                      </div>
                      <div>
                         <p className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-1">{t('fall_detected_title')}</p>
                         <h4 className="text-sm font-black text-slate-900 leading-tight uppercase">{t('fall_detected_desc')}</h4>
                         <p className="text-[10px] font-bold text-slate-500 mt-2 leading-relaxed">{t('triggering_sos')}</p>
                         {alertError && <p className="text-[10px] font-black text-red-600 mt-2">{alertError}</p>}
                      </div>
                   </div>
                   <div className="mt-4 flex gap-2">
                      <Button onClick={resetFall} size="sm" className="flex-1 bg-slate-900 text-white rounded-lg h-8 text-[9px] font-black uppercase">
                        {t('reset_fall')}
                      </Button>
                   </div>
                </motion.div>
              )}

              {bluetoothStatus === 'ERROR' && bluetoothError && (
                 <motion.div initial={{ x: 100, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="bg-white rounded-2xl shadow-xl border-l-8 border-amber-500 p-4 pointer-events-auto">
                    <div className="flex items-center gap-3">
                       <AlertTriangle size={18} className="text-amber-500" />
                       <p className="text-[10px] font-bold text-slate-700 uppercase tracking-tight">{bluetoothError}</p>
                    </div>
                 </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3D Scene Viewport (REMAINS VISIBLE DURING ALERT) */}
          <div className="w-full h-full">
            <Canvas shadows dpr={[1, 2]}>
              <PerspectiveCamera makeDefault position={[0, 1.5, 4]} fov={45} />
              <OrbitControls minPolarAngle={0} maxPolarAngle={Math.PI / 2.1} makeDefault />
              <ambientLight intensity={1} />
              <spotLight position={[5, 10, 5]} angle={0.15} penumbra={1} intensity={2} castShadow />
              <Suspense fallback={null}>
                <HumanModel />
                <ContactShadows position={[0, -1, 0]} opacity={0.4} scale={10} blur={2} far={4.5} />
                <gridHelper args={[20, 20, 0x387ADF, 0xd1d5db]} position={[0, -1, 0]} />
                <Environment preset="city" />
              </Suspense>
            </Canvas>
          </div>

          {/* SOS BUTTON (RESTORED & IMPROVED) */}
          <div className="absolute bottom-8 right-8 z-10">
             <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={triggerFall}
                disabled={isFalling}
                className={`flex flex-col items-center justify-center w-24 h-24 rounded-3xl shadow-2xl transition-all duration-300 ${isFalling ? 'bg-slate-200 text-slate-400' : 'bg-red-600 text-white hover:bg-red-500'}`}
             >
                <Zap size={24} className={isFalling ? '' : 'animate-pulse'} />
                <span className="text-[9px] font-black uppercase mt-1">{t('force_sos')}</span>
             </motion.button>
          </div>
        </div>

        {/* Side Panel: Telemetry & Log (VISIBLE DURING ALERT) */}
        <aside className="w-[380px] border-l bg-white flex flex-col p-8 gap-8 overflow-y-auto shadow-[-10px_0_30px_rgba(0,0,0,0.02)]">
          
          <section>
            <h3 className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">{t('real_time_activity')}</h3>
            <div className={`p-6 rounded-[1.5rem] flex items-center justify-between shadow-xl transition-all duration-500 ${isFalling ? 'bg-red-600 text-white shadow-red-200' : 'bg-slate-900 text-white shadow-slate-200'}`}>
              <div className="flex items-center gap-4">
                <Activity size={20} className={isFalling ? 'animate-bounce' : 'animate-pulse'} />
                <span className="text-lg font-black tracking-tighter uppercase">{motionState}</span>
              </div>
              <div className={`w-2 h-2 rounded-full bg-current ${isFalling ? 'animate-ping' : ''}`} />
            </div>
          </section>

          <section className="space-y-6">
            <h3 className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">{t('live_telemetry')}</h3>
            
            <div className="space-y-4">
              <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest mb-3">{t('accelerometer')} (g)</p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center">
                    <p className="text-[7px] font-bold text-slate-400 uppercase">AX</p>
                    <p className="font-mono text-lg font-black text-slate-900">{sensorData.ax.toFixed(2)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[7px] font-bold text-slate-400 uppercase">AY</p>
                    <p className="font-mono text-lg font-black text-slate-900">{sensorData.ay.toFixed(2)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[7px] font-bold text-slate-400 uppercase">AZ</p>
                    <p className="font-mono text-lg font-black text-slate-900">{sensorData.az.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest mb-3">{t('gyroscope')} (dps)</p>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center">
                    <p className="text-[7px] font-bold text-slate-400 uppercase">GX</p>
                    <p className="font-mono text-lg font-black text-slate-900">{sensorData.gx.toFixed(0)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[7px] font-bold text-slate-400 uppercase">GY</p>
                    <p className="font-mono text-lg font-black text-slate-900">{sensorData.gy.toFixed(0)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[7px] font-bold text-slate-400 uppercase">GZ</p>
                    <p className="font-mono text-lg font-black text-slate-900">{sensorData.gz.toFixed(0)}</p>
                  </div>
                </div>
              </div>

              <Card className="p-4 border-slate-100 bg-slate-50/70 rounded-2xl flex justify-between items-center">
                <div>
                  <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">{t('magnitude')}</p>
                  <p className="font-mono text-xl font-black text-slate-900 mt-1">{sensorData.magnitude.toFixed(3)} <span className="text-[9px] font-black uppercase text-slate-400 ml-1">g</span></p>
                </div>
                <Activity size={20} className="text-blue-500 opacity-30" />
              </Card>
            </div>
            <Card className={`p-5 shadow-xl rounded-2xl ${isFalling ? 'bg-red-600 text-white shadow-red-100' : 'bg-green-600 text-white shadow-green-100'}`}>
              <p className="text-[8px] font-black uppercase tracking-[0.2em] opacity-70 mb-1">{t('fall_status')}</p>
              <div className="flex items-center justify-between gap-3">
                <p className="text-2xl font-black tracking-tight">{isFalling ? t('fall') : t('safe')}</p>
                {isFalling && <Button onClick={resetFall} size="sm" className="bg-white text-red-600 rounded-lg text-[10px]">{t('reset_fall')}</Button>}
              </div>
            </Card>
          </section>

          <section className="flex-1 flex flex-col min-h-0">
             <h3 className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-4">{t('event_history')}</h3>
             <div className="flex-1 overflow-y-auto space-y-4 scrollbar-hide pr-1">
                <AnimatePresence initial={false}>
                   {bluetoothStatus === 'CONNECTED' ? (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                       <div className="p-4 bg-green-50 border-l-4 border-green-500 rounded-xl">
                          <p className="text-[9px] font-black uppercase text-green-600 mb-1">{t('system_healthy')}</p>
                       <p className="text-[10px] font-bold text-slate-700">{t('streaming_data')}</p>
                       </div>
                       {isFalling && (
                         <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="p-4 bg-red-50 border-l-4 border-red-600 rounded-xl shadow-sm">
                           <p className="text-[9px] font-black uppercase text-red-600 mb-1">{t('critical_event')}</p>
                           <p className="text-[10px] font-bold text-red-800">{t('sos_triggered')}</p>
                         </motion.div>
                       )}
                    </motion.div>
                   ) : (
                    <div className="h-40 flex flex-col items-center justify-center opacity-30 text-slate-400">
                       <Bell size={32} strokeWidth={1} />
                       <p className="text-[9px] font-black uppercase mt-3 tracking-widest">{t('awaiting_data')}</p>
                    </div>
                   )}
                </AnimatePresence>
             </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
