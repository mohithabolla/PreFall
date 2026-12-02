import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { API_ORIGIN } from '../services/api';

export const FALLGUARD_SERVICE_UUID = '4fafc201-1fb5-459e-8fcc-c5c9c331914b';
export const FALLGUARD_CHARACTERISTIC_UUID = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';

declare global {
  interface Navigator {
    bluetooth?: {
      requestDevice(options: {
        filters?: Array<{ services?: string[]; namePrefix?: string; name?: string }>;
        optionalServices?: string[];
      }): Promise<WebBluetoothDevice>;
    };
  }

  interface WebBluetoothDevice extends EventTarget {
    id: string;
    name?: string;
    gatt?: {
      connected: boolean;
      connect(): Promise<WebBluetoothRemoteGATTServer>;
      disconnect(): void;
    };
  }

  interface WebBluetoothRemoteGATTServer {
    getPrimaryService(uuid: string): Promise<WebBluetoothRemoteGATTService>;
  }

  interface WebBluetoothRemoteGATTService {
    getCharacteristic(uuid: string): Promise<WebBluetoothRemoteGATTCharacteristic>;
  }

  interface WebBluetoothRemoteGATTCharacteristic extends EventTarget {
    value?: DataView;
    startNotifications(): Promise<WebBluetoothRemoteGATTCharacteristic>;
    stopNotifications(): Promise<WebBluetoothRemoteGATTCharacteristic>;
  }
}

export interface SensorData {
  ax: number;
  ay: number;
  az: number;
  gx: number;
  gy: number;
  gz: number;
  gyro: number;
  magnitude: number;
  fall_detected: boolean;
  fall: number;
  timestamp: number;
}

export type DeviceStatus = 'DISCONNECTED' | 'SCANNING' | 'CONNECTING' | 'CONNECTED' | 'ERROR' | 'UNSUPPORTED';

export interface ScannedDevice {
  id: string;
  name: string;
}

function toNumber(value: unknown, fallback = 0) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function normalizeSensorPacket(raw: any): SensorData {
  const ax = toNumber(raw.ax);
  const ay = toNumber(raw.ay);
  const az = toNumber(raw.az);
  const gx = toNumber(raw.gx);
  const gy = toNumber(raw.gy);
  const gz = toNumber(raw.gz);
  const magnitude = toNumber(raw.magnitude, Math.sqrt(ax * ax + ay * ay + az * az));
  const gyro = toNumber(raw.gyro, Math.sqrt(gx * gx + gy * gy + gz * gz));
  const fallDetected = raw.fall_detected === true || raw.fall === true || raw.fall === 1 || raw.fall === '1';

  return {
    ax,
    ay,
    az,
    gx,
    gy,
    gz,
    gyro,
    magnitude,
    fall_detected: fallDetected,
    fall: fallDetected ? 1 : 0,
    timestamp: Date.now(),
  };
}

export const useBluetooth = (onDataReceived: (data: SensorData) => void) => {
  const [status, setStatus] = useState<DeviceStatus>('DISCONNECTED');
  const [error, setError] = useState<string | null>(null);
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [devices, setDevices] = useState<ScannedDevice[]>([]);

  const deviceRef = useRef<WebBluetoothDevice | null>(null);
  const characteristicRef = useRef<WebBluetoothRemoteGATTCharacteristic | null>(null);
  const bufferRef = useRef('');
  const lastBackendSyncRef = useRef(0);
  const onDataReceivedRef = useRef(onDataReceived);

  useEffect(() => {
    onDataReceivedRef.current = onDataReceived;
  }, [onDataReceived]);

  const parseLine = useCallback((line: string) => {
    const raw = JSON.parse(line);
    const packet = normalizeSensorPacket(raw);
    onDataReceivedRef.current(packet);

    const now = Date.now();
    if (now - lastBackendSyncRef.current > 250) {
      lastBackendSyncRef.current = now;
      axios.post(`${API_ORIGIN}/api/sensor`, packet).catch(() => {});
    }
  }, []);

  const handleNotifications = useCallback((event: Event) => {
    const characteristic = event.target as WebBluetoothRemoteGATTCharacteristic;
    if (!characteristic.value) return;

    const chunk = new TextDecoder().decode(characteristic.value);
    bufferRef.current += chunk;

    while (bufferRef.current.includes('\n')) {
      const newlineIndex = bufferRef.current.indexOf('\n');
      const line = bufferRef.current.slice(0, newlineIndex).trim();
      bufferRef.current = bufferRef.current.slice(newlineIndex + 1);
      if (!line) continue;

      try {
        parseLine(line);
      } catch (err) {
        console.warn('[BLE] Ignored malformed ESP32 packet:', line, err);
      }
    }
  }, [parseLine]);

  const disconnect = useCallback(() => {
    characteristicRef.current?.removeEventListener('characteristicvaluechanged', handleNotifications);
    if (deviceRef.current?.gatt?.connected) {
      deviceRef.current.gatt.disconnect();
    }
    characteristicRef.current = null;
    deviceRef.current = null;
    bufferRef.current = '';
    setStatus('DISCONNECTED');
  }, [handleNotifications]);

  const connectDevice = useCallback(async (device: WebBluetoothDevice) => {
    if (!device.gatt) throw new Error('Selected device does not expose a GATT server.');

    setStatus('CONNECTING');
    setError(null);

    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(FALLGUARD_SERVICE_UUID);
    const characteristic = await service.getCharacteristic(FALLGUARD_CHARACTERISTIC_UUID);

    characteristicRef.current = characteristic;
    deviceRef.current = device;
    bufferRef.current = '';

    await characteristic.startNotifications();
    characteristic.addEventListener('characteristicvaluechanged', handleNotifications);

    device.addEventListener('gattserverdisconnected', () => {
      characteristicRef.current = null;
      deviceRef.current = null;
      bufferRef.current = '';
      setStatus('DISCONNECTED');
    });

    setDeviceName(device.name || 'FallGuard ESP32');
    setDevices([{ id: device.id, name: device.name || 'FallGuard ESP32' }]);
    setStatus('CONNECTED');
  }, [handleNotifications]);

  const scanAndConnect = useCallback(async () => {
    if (!navigator.bluetooth) {
      setStatus('UNSUPPORTED');
      setError('Web Bluetooth is available only in supported browsers such as Chrome over HTTPS or localhost.');
      return;
    }

    try {
      setStatus('SCANNING');
      setError(null);

      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: [FALLGUARD_SERVICE_UUID] }],
      });

      setDevices([{ id: device.id, name: device.name || 'FallGuard ESP32' }]);
      await connectDevice(device);
    } catch (err: any) {
      const cancelled = err?.name === 'NotFoundError';
      setError(cancelled ? 'No ESP32 device was selected.' : err?.message || 'Bluetooth connection failed.');
      setStatus('DISCONNECTED');
    }
  }, [connectDevice]);

  return {
    connect: scanAndConnect,
    disconnect,
    status,
    error,
    deviceName,
    devices,
    serviceUuid: FALLGUARD_SERVICE_UUID,
    characteristicUuid: FALLGUARD_CHARACTERISTIC_UUID,
  };
};
