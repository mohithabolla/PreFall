import React from 'react';
import { 
  Moon, 
  Sun, 
  Globe, 
  Lock, 
  Bluetooth, 
  LogOut, 
  ChevronRight,
  User,
  Bell,
  Shield
} from 'lucide-react';
import { Button, Card, Input } from './components/UI';
import { useAuth } from './context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useTheme } from './hooks/useTheme';

export default function SettingsPage() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const isDarkMode = theme === 'dark';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const SettingItem = ({ icon: Icon, title, desc, action }: any) => (
    <div className="flex items-center justify-between p-4 hover:bg-slate-50 transition-smooth cursor-pointer group">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-primary-blue/10 text-primary-blue rounded-xl flex items-center justify-center shadow-inner">
          <Icon size={20} />
        </div>
        <div>
          <h3 className="font-black text-primary-dark text-sm tracking-tight">{title}</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{desc}</p>
        </div>
      </div>
      {action ? action : <ChevronRight size={18} className="text-slate-300 group-hover:text-primary-blue transition-smooth" />}
    </div>
  );

  return (
    <div className="p-6 lg:p-10 max-w-4xl mx-auto w-full h-full overflow-y-auto bg-primary-bg">
      <header className="mb-10">
        <h1 className="text-3xl font-black text-primary-dark tracking-tight uppercase">{t('settings')}</h1>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">{t('settings_desc')}</p>
      </header>

      <div className="flex flex-col gap-8">
        {/* Profile Section */}
        <section>
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 px-4">{t('account_profile')}</h2>
          <Card className="p-0 overflow-hidden divide-y divide-slate-100 border-slate-200">
            <div className="p-6 flex items-center gap-4">
              <div className="w-16 h-16 rounded-[24px] bg-primary-blue flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-primary-blue/20">
                {user?.name?.[0]?.toUpperCase()}
              </div>
              <div>
                <h3 className="text-xl font-black text-primary-dark tracking-tight">{user?.name}</h3>
                <p className="text-slate-400 text-sm font-bold">{user?.email}</p>
              </div>
              <Button variant="secondary" size="sm" className="ml-auto rounded-full px-6">{t('edit')}</Button>
            </div>
            <SettingItem icon={User} title={t('personal_info')} desc={t('personal_info_desc')} />
            <SettingItem icon={Lock} title={t('security')} desc={t('security_desc')} />
          </Card>
        </section>

        {/* System Preferences */}
        <section>
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 px-4">{t('system_preferences')}</h2>
          <Card className="p-0 overflow-hidden divide-y divide-slate-100 border-slate-200">
            <SettingItem 
              icon={isDarkMode ? Moon : Sun} 
              title={t('appearance')} 
              desc={t('appearance_desc')} 
              action={
                <button 
                  onClick={toggleTheme}
                  className={`w-12 h-6 rounded-full transition-smooth relative ${isDarkMode ? 'bg-primary-blue' : 'bg-slate-200'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-smooth shadow-sm ${isDarkMode ? 'left-7' : 'left-1'}`} />
                </button>
              }
            />
            <SettingItem 
              icon={Globe} 
              title={t('language')} 
              desc={t('language_desc')} 
              action={
                <select 
                  value={i18n.language}
                  onChange={(e) => i18n.changeLanguage(e.target.value)}
                  className="bg-transparent text-xs font-black text-primary-blue outline-none cursor-pointer uppercase tracking-widest"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు</option>
                  <option value="hi">हिन्दी</option>
                </select>
              }
            />
            <SettingItem icon={Bell} title={t('alerts')} desc={t('notifications_desc')} />
          </Card>
        </section>

        {/* Device Settings */}
        <section>
          <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 px-4">{t('device_safety')}</h2>
          <Card className="p-0 overflow-hidden divide-y divide-slate-100 border-slate-200">
            <SettingItem 
              icon={Bluetooth} 
              title={t('bluetooth_device')} 
              desc={t('bluetooth_connected')} 
              action={<span className="text-[10px] font-mono font-bold text-slate-400">ID: 4F:2A:91:0B</span>}
            />
            <SettingItem icon={Shield} title={t('safety_protocol')} desc={t('safety_protocol_desc')} />
          </Card>
        </section>

        {/* Danger Zone */}
        <section className="mt-4">
          <Button 
            variant="ghost" 
            className="w-full justify-start text-red-500 hover:bg-red-50 p-4 h-auto rounded-[24px]"
            onClick={handleLogout}
          >
            <div className="w-10 h-10 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shadow-inner mr-4">
              <LogOut size={20} />
            </div>
            <div className="text-left">
              <p className="font-black text-sm tracking-tight uppercase">{t('logout')}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('logout_desc')}</p>
            </div>
          </Button>
        </section>
      </div>
    </div>
  );
}
