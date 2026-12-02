import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Card, Button } from './components/UI';
import { Navigation, Share2, ShieldAlert, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from './services/api';
import { motion } from 'motion/react';

// Fix for default marker icons in Leaflet
const markerIcon = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const markerShadow = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export default function LocationTracking() {
  const { t } = useTranslation();
  const cachedLocation = localStorage.getItem('lastKnownLocation');
  const [userLocation, setUserLocation] = useState<[number, number] | null>(cachedLocation ? JSON.parse(cachedLocation) : null);
  const [lastFallLocation, setLastFallLocation] = useState<[number, number] | null>(null);
  const [contacts, setContacts] = useState<any[]>([]);
  const [isSharing, setIsSharing] = useState(true);
  const [isLocating, setIsLocating] = useState(!cachedLocation);

  useEffect(() => {
    fetchData();
    if (!isSharing || !navigator.geolocation) return;

    setIsLocating(!userLocation);
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const nextLocation: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(nextLocation);
        localStorage.setItem('lastKnownLocation', JSON.stringify(nextLocation));
        setIsLocating(false);
      },
      () => setIsLocating(false),
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isSharing]);

  const fetchData = async () => {
    try {
      const [contactsRes, alertsRes] = await Promise.all([
        api.get('/contacts'),
        api.get('/alerts')
      ]);
      setContacts(contactsRes.data);
      if (alertsRes.data.length > 0) {
        const lastFall = alertsRes.data[0];
        if (lastFall.latitude != null && lastFall.longitude != null) {
          setLastFallLocation([lastFall.latitude, lastFall.longitude]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-6 lg:p-10 h-full flex flex-col gap-6 bg-primary-bg overflow-hidden">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-[#333A73] tracking-tight uppercase">{t('location_tracking')}</h1>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Real-time GPS monitoring and safety zones</p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant={isSharing ? 'primary' : 'secondary'}
            onClick={() => setIsSharing(!isSharing)}
            className="gap-2 rounded-full"
          >
            <Share2 size={18} />
            {isSharing ? 'Sharing Location' : 'Location Hidden'}
          </Button>
        </div>
      </header>

      <div className="flex-1 grid lg:grid-cols-4 gap-6 min-h-0">
        <Card className="lg:col-span-3 p-0 overflow-hidden relative border-slate-200 shadow-sm">
          {userLocation ? <MapContainer 
            center={userLocation}
            zoom={13} 
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapUpdater center={userLocation} />
            
            {/* User Marker */}
            <Marker position={userLocation}>
              <Popup>
                <div className="text-center">
                  <p className="font-bold">Current Location</p>
                  <p className="text-xs text-slate-500">Last updated: Just now</p>
                </div>
              </Popup>
            </Marker>
            <Circle center={userLocation} radius={500} pathOptions={{ color: '#387ADF', fillColor: '#387ADF', fillOpacity: 0.1 }} />

            {/* Last Fall Marker */}
            {lastFallLocation && (
              <Marker position={lastFallLocation} icon={L.divIcon({
                className: 'custom-div-icon',
                html: `<div style="background-color: #FBA834; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; display: flex; items-center; justify-center; color: white; box-shadow: 0 0 15px rgba(251, 168, 52, 0.5);"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg></div>`,
                iconSize: [30, 30],
                iconAnchor: [15, 15]
              })}>
                <Popup>
                  <div className="text-center">
                    <p className="font-bold text-[#FBA834]">Last Fall Location</p>
                    <p className="text-xs">Emergency services were notified here.</p>
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer> : (
            <div className="flex h-full items-center justify-center text-sm font-black uppercase tracking-widest text-slate-400">
              {isLocating ? 'Getting live location...' : 'Location unavailable'}
            </div>
          )}

          <div className="absolute top-6 right-6 z-[1000] flex flex-col gap-2">
            <Button variant="secondary" size="sm" className="bg-white/90 backdrop-blur-md shadow-xl rounded-full" onClick={() => setIsSharing(true)}>
              <Navigation size={18} />
            </Button>
          </div>
        </Card>

        <div className="flex flex-col gap-6 overflow-y-auto pr-2">
          <Card className="flex flex-col bg-white border-slate-200">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
              <Users size={16} className="text-[#387ADF]" />
              Safety Network
            </h3>
            <div className="space-y-3">
              {contacts.map((contact) => (
                <div key={contact.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div>
                    <p className="text-sm font-bold text-[#333A73]">{contact.name}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{contact.relation}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Online</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="bg-[#FBA834]/5 border-[#FBA834]/20">
            <h3 className="text-xs font-black text-[#FBA834] mb-3 flex items-center gap-2 uppercase tracking-widest">
              <ShieldAlert size={16} />
              Emergency Mode
            </h3>
            <p className="text-[10px] font-bold text-slate-500 leading-relaxed mb-4">
              When a fall is detected, your location is automatically shared with all emergency contacts and local authorities.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
