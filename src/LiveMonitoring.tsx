import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows } from '@react-three/drei';
import { Card, Button } from './components/UI';
import { Activity, ShieldAlert, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';
import HumanModel from './components/HumanModel';
import { useGlobal } from './context/GlobalContext';

export default function LiveMonitoring() {
  const { t } = useTranslation();
  const { motionState, isFalling, triggerFall, bluetoothStatus } = useGlobal();

  return (
    <div className="p-6 lg:p-10 h-[calc(100vh-64px)] flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">{t('live_monitoring')}</h1>
          <p className="text-text-main/60">{t('real_time_analysis', 'Real-time 3D movement analysis')}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-accent/10 text-accent rounded-xl font-bold flex items-center gap-2">
            <Activity size={18} className="animate-pulse" />
            {motionState}
          </div>
        </div>
      </header>

      <div className="flex-1 grid lg:grid-cols-4 gap-6 min-h-0">
        <Card className="lg:col-span-3 p-0 overflow-hidden relative bg-slate-100 dark:bg-zinc-900 border-none">
          <AnimatePresence>
            {isFalling && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-10 pointer-events-none border-8 border-red-500 animate-pulse flex items-center justify-center"
              >
                <div className="bg-red-600 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-4">
                  <ShieldAlert size={32} />
                  <div>
                    <p className="font-black text-2xl uppercase">{t('fall_detected_title')}</p>
                    <p className="text-sm opacity-80">{t('triggering_sos')}</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <Canvas shadows>
            <PerspectiveCamera makeDefault position={[0, 1, 4]} />
            <OrbitControls minPolarAngle={0} maxPolarAngle={Math.PI / 2.1} />
            <ambientLight intensity={0.5} />
            <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />
            <pointLight position={[-10, -10, -10]} />
            
            <Suspense fallback={null}>
              <HumanModel />
              <ContactShadows position={[0, -1, 0]} opacity={0.4} scale={10} blur={2} far={4.5} />
              <gridHelper args={[20, 20, 0x578E7E, 0xcccccc]} position={[0, -1, 0]} />
              <Environment preset="city" />
            </Suspense>
          </Canvas>

          <div className="absolute bottom-6 left-6 flex flex-col gap-2">
            <div className="bg-white/80 dark:bg-black/80 backdrop-blur-md p-3 rounded-xl border border-black/5 dark:border-white/10 flex items-center gap-3">
              <div className="w-3 h-3 bg-accent rounded-full animate-ping" />
              <span className="text-xs font-bold uppercase tracking-wider">{bluetoothStatus === 'CONNECTED' ? t('streaming_data') : t('awaiting_data')}</span>
            </div>
          </div>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="flex-1">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Info size={18} className="text-accent" />
              {t('system_metrics', 'System Metrics')}
            </h3>
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-xs font-bold mb-2">
                  <span>{t('device_status')}</span>
                  <span className="text-accent">{bluetoothStatus}</span>
                </div>
                <div className="h-2 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: bluetoothStatus === 'CONNECTED' ? '100%' : '0%' }}
                    className="h-full bg-accent"
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold mb-2">
                  <span>{t('fall_status')}</span>
                  <span className="text-accent">{isFalling ? t('fall') : t('safe')}</span>
                </div>
                <div className="h-2 bg-black/5 dark:bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: isFalling ? '100%' : '0%' }}
                    className="h-full bg-accent"
                  />
                </div>
              </div>
              <div className="pt-4 border-t border-black/5 dark:border-white/10">
                <p className="text-xs text-text-main/50 leading-relaxed">
                  {t('monitoring_desc', 'This view reflects live BLE packets from the connected ESP32. Connect the device from Device Status to begin monitoring.')}
                </p>
              </div>
            </div>
          </Card>
          
          <Button variant="danger" className="w-full py-4 font-bold uppercase" onClick={triggerFall}>
            {t('force_sos')}
          </Button>
        </div>
      </div>
    </div>
  );
}
