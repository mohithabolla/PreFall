import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bluetooth, Loader2, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { Button, Card } from './components/UI';
import { useGlobal } from './context/GlobalContext';

export default function BluetoothScanPage() {
  const navigate = useNavigate();
  const { connectBluetooth, bluetoothStatus, bluetoothError, deviceName } = useGlobal();

  const handleConnect = async () => {
    try {
      await connectBluetooth();
    } catch (error) {
      console.error('Connection failed', error);
    }
  };

  React.useEffect(() => {
    if (bluetoothStatus === 'CONNECTED') {
      setTimeout(() => navigate('/dashboard'), 1500);
    }
  }, [bluetoothStatus, navigate]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-600/20">
            <Bluetooth className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">Connect Sensor</h1>
          <p className="text-slate-500 font-medium mt-2">Pair your ESP32 FallGuard wearable to start live monitoring</p>
        </div>

        {bluetoothError && (
          <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm font-bold rounded-xl border border-red-100">
            {bluetoothError}
          </div>
        )}

        <Card className="p-8 text-center space-y-6 border-0 shadow-2xl">
          <div className="flex flex-col items-center gap-4">
             {bluetoothStatus === 'CONNECTED' ? (
               <div className="flex flex-col items-center gap-2">
                 <CheckCircle2 size={48} className="text-green-500" />
                 <p className="font-black text-slate-900 uppercase">Connected to {deviceName}</p>
                 <p className="text-xs text-slate-500">Redirecting to dashboard...</p>
               </div>
             ) : bluetoothStatus === 'CONNECTING' ? (
               <div className="flex flex-col items-center gap-2">
                 <Loader2 size={48} className="text-blue-600 animate-spin" />
                 <p className="font-black text-slate-900 uppercase tracking-widest">Waiting for Device...</p>
               </div>
             ) : (
               <div className="flex flex-col items-center gap-2">
                 <Bluetooth size={48} className="text-slate-200" />
                 <p className="font-bold text-slate-400">Ready to Pair</p>
               </div>
             )}
          </div>

          <Button
            size="lg"
            className="w-full h-14 rounded-2xl text-lg font-black"
            onClick={handleConnect}
            disabled={bluetoothStatus === 'CONNECTING' || bluetoothStatus === 'CONNECTED'}
          >
            {bluetoothStatus === 'CONNECTED' ? 'CONNECTED' : bluetoothStatus === 'CONNECTING' ? 'CONNECTING...' : 'CONNECT NOW'}
          </Button>

          <Button variant="ghost" className="w-full text-slate-400" onClick={() => navigate('/device')}>
             Back to Device Status
          </Button>
        </Card>
      </motion.div>
    </div>
  );
}
