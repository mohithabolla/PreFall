import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Bell, 
  Settings, 
  ShieldAlert,
  Activity,
  MapPin,
  BarChart3,
  Smartphone
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from 'react-i18next';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { t } = useTranslation();

  const navItems = [
    { icon: LayoutDashboard, label: t('dashboard'), path: '/dashboard', desc: t('main_control') },
    { icon: Users, label: t('sos_contacts'), path: '/contacts', desc: t('emergency') },
    { icon: Bell, label: t('alerts'), path: '/alerts', desc: t('history') },
    { icon: MapPin, label: t('location_tracking'), path: '/location', desc: t('gps_map') },
    { icon: BarChart3, label: t('analytics'), path: '/analytics', desc: t('data_trends') },
    { icon: Smartphone, label: t('device_status'), path: '/device', desc: t('hardware') },
    { icon: Settings, label: t('settings'), path: '/settings', desc: t('preferences') },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-primary-dark/60 backdrop-blur-sm z-[60] lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside className={`
        fixed lg:sticky top-0 left-0 h-screen bg-primary-dark text-white p-6 gap-8 z-[70] overflow-y-auto transition-all duration-500 ease-in-out
        ${isOpen ? 'w-72 translate-x-0' : 'w-72 -translate-x-full lg:translate-x-0 lg:flex flex-col'}
      `}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 bg-primary-blue rounded-xl flex items-center justify-center shadow-lg shadow-primary-blue/30">
              <ShieldAlert className="text-white w-6 h-6" />
            </div>
            <h1 className="font-black text-lg leading-tight tracking-tight uppercase">
              {t('fall_protection_title')}<br/>
              <span className="text-secondary-blue font-bold text-xs">{t('enterprise_v2')}</span>
            </h1>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 hover:bg-white/10 rounded-xl">
            <Settings size={20} className="rotate-45" />
          </button>
        </div>

        <nav className="flex flex-col gap-3">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => {
                if (window.innerWidth < 1024) onClose();
              }}
              className={({ isActive }) => `
                group flex items-center gap-4 p-4 rounded-2xl transition-smooth relative overflow-hidden
                ${isActive 
                  ? 'bg-primary-blue text-white shadow-xl shadow-primary-blue/20 glow-blue' 
                  : 'hover:bg-white/5 text-white/60 hover:text-white'}
              `}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-smooth bg-white/5 group-hover:bg-white/10">
                <item.icon size={20} />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-sm tracking-tight">{item.label}</span>
                <span className="text-[10px] opacity-50 font-medium uppercase tracking-widest">{item.desc}</span>
              </div>
              
              <motion.div 
                className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/5 to-white/0"
                initial={{ x: '-100%' }}
                whileHover={{ x: '100%' }}
                transition={{ duration: 0.6 }}
              />
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-white/10">
          <div className="bg-white/5 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-secondary-blue/20 flex items-center justify-center text-secondary-blue font-black">
              MB
            </div>
            <div className="overflow-hidden">
              <p className="font-bold text-sm truncate">Mohitha Bolla</p>
              <p className="text-[10px] text-white/40 uppercase font-bold tracking-wider">{t('admin')}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
