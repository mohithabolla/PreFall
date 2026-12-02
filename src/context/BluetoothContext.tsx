import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

const SERVICE_UUID = '4fafc201-1fb5-459e-8fcc-c5c9c331914b';
const CHARACTERISTIC_UUID = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';

export interface SensorData {
  ax: number;
  ay: number;
  az: number;
  gx: number;
  gy: number;
  gz: number;
  magnitude: number;
  timestamp: number;
  fall: number;
}

export interface BluetoothDevice {
  id: string;
  name: string;
  nativeDevice: any;
}

export type DeviceStatus = "DISCONNECTED" | "SCANNING" | "CONNECTING" | "CONNECTED" | "RECONNECTING";

interface BluetoothContextType {
  isConnected: boolean;
  isScanning: boolean;
  status: DeviceStatus;
  sensorData: SensorData;
  availableDevices: BluetoothDevice[];
  connectToDevice: (device: BluetoothDevice) => Promise<void>;
  scan: () => Promise<void>;
  disconnect: () => void;
  error: string | null;
}

const BluetoothContext = createContext<BluetoothContextType | undefined>(undefined);

export const BluetoothProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<DeviceStatus>("DISCONNECTED");
  const [availableDevices, setAvailableDevices] = useState<BluetoothDevice[]>([]);
  const [sensorData, setSensorData] = useState<SensorData>({
    ax: 0, ay: 0, az: 0,
    gx: 0, gy: 0, gz: 0,
    magnitude: 0,
    timestamp: 0,
    fall: 0
  });
  const [error, setError] = useState<string | null>(null);
  
  const deviceRef = useRef<any>(null);
  const characteristicRef = useRef<any>(null);
  const bufferRef = useRef<string>("");
  const lastProcessedTime = useRef<number>(0);

  const handleData = useCallback(async (event: any) => {
    try {
      if (!event?.target?.value) return;

      const decoder = new TextDecoder();
      const chunk = decoder.decode(event.target.value);
      console.log("RAW BLE:", chunk);

      bufferRef.current += chunk;

      // Robust newline handling
      while (bufferRef.current.includes("\n")) {
        const newlineIndex = bufferRef.current.indexOf("\n");
        const line = bufferRef.current.slice(0, newlineIndex).trim();
        bufferRef.current = bufferRef.current.slice(newlineIndex + 1);

        if (!line) continue;

        try {
          const data = JSON.parse(line);
          console.log("PARSED:", data);

          // Functional state update to prevent stale closures
          setSensorData(prev => ({
            ...prev,
            ...data,
            // Ensure numbers
            ax: Number(data.ax || 0),
            ay: Number(data.ay || 0),
            az: Number(data.az || 0),
            gx: Number(data.gx || 0),
            gy: Number(data.gy || 0),
            gz: Number(data.gz || 0),
            magnitude: Number(data.magnitude || 0),
            fall: Number(data.fall || 0)
          }));

          // Send to backend API for sync and broadcasting
          // Throttle backend updates to ~10Hz
          const now = Date.now();
          if (now - lastProcessedTime.current > 100) {
             axios.post('/api/sensor', data).catch(err => {});
             lastProcessedTime.current = now;
          }

        } catch (parseError) {
          console.warn("Partial JSON or Parse Error:", line);
        }
      }
    } catch (error) {
      console.error('BLE Stream Error:', error);
    }
  }, []);

  const disconnect = useCallback(() => {
    if (deviceRef.current && deviceRef.current.gatt.connected) {
      deviceRef.current.gatt.disconnect();
    }
    setStatus("DISCONNECTED");
    characteristicRef.current = null;
    deviceRef.current = null;
    bufferRef.current = "";
  }, []);

  const connectToDevice = useCallback(async (device: BluetoothDevice) => {
    try {
      setStatus("CONNECTING");
      setError(null);
      
      const gatt = await device.nativeDevice.gatt.connect();
      const service = await gatt.getPrimaryService(SERVICE_UUID);
      const characteristic = await service.getCharacteristic(CHARACTERISTIC_UUID);
      
      characteristicRef.current = characteristic;
      deviceRef.current = device.nativeDevice;

      await characteristic.startNotifications();
      characteristic.addEventListener('characteristicvaluechanged', handleData);
      
      setStatus("CONNECTED");
      console.log("✅ CONNECTED TO ESP32");
      
      device.nativeDevice.addEventListener('gattserverdisconnected', () => {
        console.log('❌ BLE Disconnected');
        setStatus("DISCONNECTED");
        characteristicRef.current = null;
        deviceRef.current = null;
        bufferRef.current = "";
      });

    } catch (err: any) {
      console.error("BLE Connection Error:", err);
      setError(err.message || 'Connection failed');
      setStatus("DISCONNECTED");
    }
  }, [handleData]);

  const scan = useCallback(async () => {
    try {
      setStatus("SCANNING");
      setError(null);
      
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: 'ESP32' }],
        optionalServices: [SERVICE_UUID]
      });

      const bleDevice: BluetoothDevice = {
        id: device.id,
        name: device.name || 'ESP32 Device',
        nativeDevice: device
      };

      setAvailableDevices([bleDevice]);
      await connectToDevice(bleDevice);
      
    } catch (err: any) {
      setError(err.message || 'Scan failed');
      setStatus("DISCONNECTED");
    }
  }, [connectToDevice]);

  return (
    <BluetoothContext.Provider value={{
      isConnected: status === "CONNECTED",
      isScanning: status === "SCANNING",
      status,
      sensorData,
      availableDevices,
      connectToDevice,
      scan,
      disconnect,
      error
    }}>
      {children}
    </BluetoothContext.Provider>
  );
};

export const useBluetooth = () => {
  const context = useContext(BluetoothContext);
  if (context === undefined) {
    throw new Error('useBluetooth must be used within a BluetoothProvider');
  }
  return context;
};

