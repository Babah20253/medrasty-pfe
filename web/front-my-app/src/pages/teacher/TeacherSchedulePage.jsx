import React, { useMemo } from 'react';
import { useTeacher } from '../../context/TeacherContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';

const DAY_ORDER = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export default function TeacherSchedulePage() {
  const { schedule, profile } = useTeacher();
  const { t } = useLanguage();

  const sorted = [...schedule].sort(
    (a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day) || a.period.localeCompare(b.period)
  );

  const columns = useMemo(() => [
    { key: 'day', label: t('teacher.schedulePage.colDay') },
    { key: 'period', label: t('teacher.schedulePage.colPeriod') },
    { key: 'class_name', label: t('teacher.schedulePage.colClass') },
    { key: 'subject', label: t('teacher.schedulePage.colSubject') },
    { key: 'room', label: t('teacher.schedulePage.colRoom') },
  ], [t]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('teacher.schedulePage.title')}</h1>
        <p className="page-header__sub">
          {t('teacher.schedulePage.subtitle').replace('{name}', profile.name)}
        </p>
      </header>

      <GlassCard>
        <DataTable columns={columns} rows={sorted} emptyMessage={t('teacher.schedulePage.emptyMessage')} />
      </GlassCard>
    </div>
  );
}
