import React, { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { DeviceStatus, SensorData, useBluetooth } from '../hooks/useBluetooth';
import { API_ORIGIN } from '../services/api';
import { classifyMovement, MotionSample, MotionState } from '../utils/motionEngine';

interface Alert {
  id: string;
  type: string;
  status: string;
  timestamp: string;
  latitude: number | null;
  longitude: number | null;
}

interface Notification {
  title: string;
  message: string;
  timestamp: string;
  type: 'critical' | 'warning' | 'info';
}

interface GlobalContextType {
  alerts: Alert[];
  notifications: Notification[];
  isFalling: boolean;
  isEmergencyPopupOpen: boolean;
  sensorData: SensorData;
  motionState: MotionState;
  bluetoothStatus: DeviceStatus;
  bluetoothError: string | null;
  deviceName: string | null;
  availableDevices: { id: string; name: string }[];
  alertError: string | null;
  modelResetCounter: number;
  addNotification: (notification: Notification) => void;
  clearNotifications: () => void;
  triggerFall: () => void;
  resetFall: () => void;
  closeEmergencyPopup: () => void;
  connectBluetooth: () => void;
  disconnectBluetooth: () => void;
}

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

const INITIAL_SENSOR_DATA: SensorData = {
  ax: 0,
  ay: 0,
  az: 0,
  gx: 0,
  gy: 0,
  gz: 0,
  gyro: 0,
  magnitude: 0,
  fall_detected: false,
  fall: 0,
  timestamp: Date.now(),
};

export function GlobalProvider({ children }: { children: ReactNode }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isFalling, setIsFalling] = useState(false);
  const [isEmergencyPopupOpen, setIsEmergencyPopupOpen] = useState(false);
  const [motionState, setMotionState] = useState<MotionState>('IDLE');
  const [sensorData, setSensorData] = useState<SensorData>(INITIAL_SENSOR_DATA);
  const [alertError, setAlertError] = useState<string | null>(null);
  const [modelResetCounter, setModelResetCounter] = useState(0);

  const historyRef = useRef<MotionSample[]>([]);
  const lastStateRef = useRef<MotionState>('IDLE');
  const isFallingRef = useRef(false);
  const lastAlertSentAtRef = useRef(0);
  const candidateImpactAtRef = useRef<number | null>(null);
  const lastBackendTimestampRef = useRef(Date.now());

  const triggerFall = useCallback(() => {
    const now = Date.now();
    if (isFallingRef.current && now - lastAlertSentAtRef.current < 15000) return;

    isFallingRef.current = true;
    lastAlertSentAtRef.current = now;
    setIsFalling(true);
    setIsEmergencyPopupOpen(true);
    setAlertError(null);

    const timestamp = new Date().toISOString();

    const sendAlert = (latitude: number | null, longitude: number | null) => {
      const locationLink =
        latitude !== null && longitude !== null
          ? `https://maps.google.com/?q=${latitude},${longitude}`
          : 'Location unavailable';
      
      const message = `🚨 Fall detected!\nLocation: ${locationLink}\nTime: ${timestamp}`;


      axios
        .post(`${API_ORIGIN}/send-alert`, {
          phone: '8688113450',
          message,
          latitude,
          longitude,
          sensorData,
          movementType: lastStateRef.current,
          name: 'Fall detected',
        })
        .then((res) => {
          if (res.data?.alert) {
            setAlerts((prev) => [res.data.alert, ...prev]);
          }
        })
        .catch((err) => {
          setAlertError(err.response?.data?.error || 'SOS SMS failed. Check backend SMS credentials.');
        });
    };


    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => sendAlert(position.coords.latitude, position.coords.longitude),
        () => sendAlert(null, null),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
      );
    } else {
      sendAlert(null, null);
    }

    setNotifications((prev) => [
      {
        title: 'FALL DETECTED',
        message: 'Impact detected. Sending emergency SMS with live location.',
        timestamp,
        type: 'critical',
      },
      ...prev,
    ]);
  }, [sensorData]);

  const pendingStateRef = useRef<{ state: MotionState; since: number } | null>(null);

  const processNewData = useCallback(
    (data: SensorData) => {
      setSensorData({ ...data });

      historyRef.current.push({ magnitude: data.magnitude, gyro: data.gyro, timestamp: data.timestamp });
      if (historyRef.current.length > 20) historyRef.current.shift();
      
      const classification = classifyMovement(data, historyRef.current, candidateImpactAtRef.current);
      candidateImpactAtRef.current = classification.candidateImpactAt;
      
      // If we are currently in a fall state, force the label to stay as 'FALL_DETECTED'
      if (isFallingRef.current) {
        if (motionState !== 'FALL_DETECTED') {
          setMotionState('FALL_DETECTED');
          lastStateRef.current = 'FALL_DETECTED';
        }
        return;
      }

      if (classification.fallDetected) {
        setMotionState('FALL_DETECTED');
        lastStateRef.current = 'FALL_DETECTED';
        triggerFall();
        return;
      }

      // Debounce logic for IDLE <-> WALKING <-> RUNNING etc.
      const nextState = classification.state;
      if (nextState !== lastStateRef.current) {
        const now = Date.now();
        if (!pendingStateRef.current || pendingStateRef.current.state !== nextState) {
          pendingStateRef.current = { state: nextState, since: now };
        } else if (now - pendingStateRef.current.since > 1500) { // 1.5 second stability required
          setMotionState(nextState);
          lastStateRef.current = nextState;
          pendingStateRef.current = null;
        }
      } else {
        pendingStateRef.current = null;
      }
    },
    [triggerFall, motionState],
  );

  const {
    connect: connectBluetooth,
    disconnect: disconnectBluetooth,
    status: bluetoothStatus,
    error: bluetoothError,
    deviceName,
    devices: availableDevices,
  } = useBluetooth(processNewData);

  useEffect(() => {
    if (bluetoothStatus === 'CONNECTED') return;

    const interval = window.setInterval(() => {
      axios
        .get(`${API_ORIGIN}/api/sensor/latest`)
        .then((res) => {
          const latest = res.data as SensorData;
          if (typeof latest.timestamp === 'number' && latest.timestamp > lastBackendTimestampRef.current) {
            lastBackendTimestampRef.current = latest.timestamp;
            processNewData(latest);
          }
        })
        .catch(() => {});
    }, 100);

    return () => window.clearInterval(interval);
  }, [bluetoothStatus, processNewData]);

  const resetFall = useCallback(() => {
    isFallingRef.current = false;
    setIsFalling(false);
    setIsEmergencyPopupOpen(false);
    setMotionState('IDLE');
    lastStateRef.current = 'IDLE';
    candidateImpactAtRef.current = null;
    setModelResetCounter((value) => value + 1);
  }, []);

  const addNotification = useCallback((notification: Notification) => {
    setNotifications((prev) => [notification, ...prev]);
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return (
    <GlobalContext.Provider
      value={{
        alerts,
        notifications,
        isFalling,
        isEmergencyPopupOpen,
        sensorData,
        motionState,
        bluetoothStatus,
        bluetoothError,
        deviceName,
        availableDevices,
        alertError,
        modelResetCounter,
        addNotification,
        clearNotifications,
        triggerFall,
        resetFall,
        closeEmergencyPopup: () => setIsEmergencyPopupOpen(false),
        connectBluetooth,
        disconnectBluetooth,
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
}

export function useGlobal() {
  const context = useContext(GlobalContext);
  if (context === undefined) throw new Error('useGlobal must be used within a GlobalProvider');
  return context;
}
