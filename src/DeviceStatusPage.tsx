import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button } from './components/UI';
import { RefreshCw, Bluetooth, CheckCircle2, Search } from 'lucide-react';
import { useGlobal } from './context/GlobalContext';
import { useTranslation } from 'react-i18next';

export default function DeviceStatusPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { bluetoothStatus, bluetoothError, deviceName, availableDevices, connectBluetooth, disconnectBluetooth } = useGlobal();

  const handleConnect = async () => {
    try {
      await connectBluetooth();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-6 lg:p-10 h-full flex flex-col gap-8 bg-primary-bg overflow-y-auto">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-black text-[#333A73] tracking-tight uppercase">{t('sensor_management')}</h1>
          <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{t('manage_ble')}</p>
        </div>
      </header>

      <div className="max-w-2xl">
        <Card className="p-8 bg-white border-slate-200 shadow-xl rounded-2xl overflow-hidden relative">
          <div className="absolute top-0 right-0 p-6">
            <div className={`w-3 h-3 rounded-full ${bluetoothStatus === 'CONNECTED' ? 'bg-green-500 animate-pulse' : 'bg-slate-200'}`} />
          </div>

          <div className="flex flex-col items-center text-center gap-6">
            <div className={`w-20 h-20 rounded-3xl flex items-center justify-center shadow-lg ${bluetoothStatus === 'CONNECTED' ? 'bg-green-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
               {bluetoothStatus === 'CONNECTED' ? <CheckCircle2 size={40} /> : <Bluetooth size={40} />}
            </div>

            <div>
              <h2 className="text-2xl font-black text-[#333A73] uppercase tracking-tight">
                {bluetoothStatus === 'CONNECTED' ? t('device_connected') : t('connect_esp32_desc')}
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                {bluetoothStatus === 'CONNECTED' ? `${deviceName} ${t('streaming_data')}` : t('scan_instructions')}
              </p>
            </div>

            {bluetoothError && (
              <div className="w-full rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-left text-sm font-bold text-red-600">
                {bluetoothError}
              </div>
            )}

            <div className="w-full space-y-3">
              <Button 
                className="w-full h-14 rounded-2xl text-lg font-black shadow-lg"
                onClick={bluetoothStatus === 'CONNECTED' ? disconnectBluetooth : handleConnect}
                variant={bluetoothStatus === 'CONNECTED' ? 'secondary' : 'primary'}
                disabled={bluetoothStatus === 'CONNECTING' || bluetoothStatus === 'SCANNING'}
              >
                {bluetoothStatus === 'CONNECTING' || bluetoothStatus === 'SCANNING' ? (
                  <RefreshCw className="animate-spin mr-2" />
                ) : bluetoothStatus === 'CONNECTED' ? null : (
                  <Search className="mr-2" />
                )}
                {bluetoothStatus === 'CONNECTED' ? t('disconnect_device_btn') : t('scan_for_devices_btn')}
              </Button>
              
              {bluetoothStatus === 'CONNECTED' && (
                <Button 
                  variant="ghost" 
                  className="w-full text-slate-400 font-bold"
                  onClick={() => navigate('/dashboard')}
                >
                  {t('open_dashboard_btn')}
                </Button>
              )}
            </div>

            <div className="w-full rounded-xl border border-slate-100 bg-slate-50 p-4 text-left">
              <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-slate-400">{t('available_devices')}</p>
              {availableDevices.length > 0 ? (
                availableDevices.map((device) => (
                  <div key={device.id} className="flex items-center justify-between rounded-lg bg-white px-4 py-3 shadow-sm">
                    <div>
                      <p className="text-sm font-black text-slate-800">{device.name}</p>
                      <p className="text-[10px] font-mono text-slate-400">{device.id}</p>
                    </div>
                    <CheckCircle2 size={18} className="text-green-500" />
                  </div>
                ))
              ) : (
                <p className="text-sm font-medium text-slate-500">{t('chrome_instructions')}</p>
              )}
            </div>
          </div>
        </Card>

        <div className="mt-8 p-6 bg-slate-900 text-white rounded-2xl shadow-2xl">
           <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">{t('hardware_info')}</h3>
           <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-[9px] font-black uppercase text-slate-500">{t('firmware')}</p>
                <p className="text-sm font-bold">ESP32 BLE JSON</p>
              </div>
              <div className="space-y-1">
                <p className="text-[9px] font-black uppercase text-slate-500">{t('service_uuid')}</p>
                <p className="text-[10px] font-mono text-slate-300 break-all">4fafc201-1fb5-459e-8fcc-c5c9c331914b</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
