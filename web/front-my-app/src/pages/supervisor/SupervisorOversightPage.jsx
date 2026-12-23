import React, { useMemo } from 'react';
import { useSupervisor } from '../../context/SupervisorContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ClassSelector from '../../components/supervisor/ClassSelector';

export default function SupervisorOversightPage() {
  const { selectedClass, classSchedules = [], teacherAttendance = [], supervisedClasses, updateTeacherAttendance } =
    useSupervisor();
  const { addToast } = useToast();
  const { t } = useLanguage();

  const schedules = useMemo(
    () => (selectedClass ? classSchedules.filter((s) => s.class_id === selectedClass.id) : classSchedules),
    [classSchedules, selectedClass]
  );

  const teachers = useMemo(() => {
    if (!selectedClass) return teacherAttendance;
    return teacherAttendance.filter((ta) => ta.class_id === selectedClass.id);
  }, [teacherAttendance, selectedClass]);

  const scheduleCols = useMemo(() => [
    { key: 'day', label: t('supervisor.oversightPage.colDay') },
    { key: 'period', label: t('supervisor.oversightPage.colPeriod') },
    { key: 'subject', label: t('supervisor.oversightPage.colSubject') },
    { key: 'teacher', label: t('supervisor.oversightPage.colTeacher') },
    { key: 'room', label: t('supervisor.oversightPage.colRoom') },
  ], [t]);

  const teacherCols = useMemo(() => [
    { key: 'teacher_name', label: t('supervisor.oversightPage.colTeacherName') },
    { key: 'date', label: t('supervisor.oversightPage.colDate') },
    {
      key: 'status',
      label: t('supervisor.oversightPage.colPresence'),
      render: (r) => (
        <span className={`status-pill status-pill--${r.status === 'present' ? 'paid' : 'absent'}`}>
          {r.status === 'present' ? t('supervisor.oversightPage.present') : t('supervisor.oversightPage.absent')}
        </span>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <div className="table-actions">
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => {
              updateTeacherAttendance(r.id, 'present');
              addToast(t('supervisor.oversightPage.toastPresent'));
            }}
          >
            {t('supervisor.oversightPage.btnMarkPresent')}
          </button>
          <button
            type="button"
            className="btn btn--sm btn--danger"
            onClick={() => {
              updateTeacherAttendance(r.id, 'absent');
              addToast(t('supervisor.oversightPage.toastAbsent'));
            }}
          >
            {t('supervisor.oversightPage.btnMarkAbsent')}
          </button>
        </div>
      ),
    },
  ], [t, updateTeacherAttendance, addToast]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('supervisor.oversightPage.title')}</h1>
        <p className="page-header__sub">
          {t('supervisor.oversightPage.subtitle')}
        </p>
      </header>

      <ClassSelector className="child-selector--spaced" />

      <GlassCard>
        <h2 className="card-title">
          {t('supervisor.oversightPage.scheduleTitle').replace('{class}', selectedClass?.name || t('supervisor.oversightPage.scheduleAllClasses'))}
        </h2>
        <DataTable columns={scheduleCols} rows={schedules} emptyMessage={t('supervisor.oversightPage.emptySchedule')} />
      </GlassCard>

      <GlassCard style={{ marginTop: '1.5rem' }}>
        <h2 className="card-title">{t('supervisor.oversightPage.teacherPresenceTitle')}</h2>
        <DataTable columns={teacherCols} rows={teachers} emptyMessage={t('supervisor.oversightPage.emptyTeachers')} />
      </GlassCard>

      <p className="text-muted" style={{ marginTop: '1rem' }}>
        {t('supervisor.oversightPage.supervisedClasses').replace('{classes}', supervisedClasses.map((c) => c.name).join(', '))}
      </p>
    </div>
  );
}
