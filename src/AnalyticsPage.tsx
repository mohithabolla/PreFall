import React from 'react';
import Analytics from './components/Analytics';
import { useTranslation } from 'react-i18next';

export default function AnalyticsPage() {
  const { t } = useTranslation();

  return (
    <div className="p-6 lg:p-10 h-full flex flex-col gap-6 bg-primary-bg overflow-y-auto">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-black text-primary-dark tracking-tight uppercase">{t('analytics')}</h1>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">{t('data_trends')}</p>
      </header>

      <div className="flex-1">
        <Analytics />
      </div>
    </div>
  );
}
