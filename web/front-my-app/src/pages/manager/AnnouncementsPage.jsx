import React, { useMemo, useState } from 'react';
import { useManager } from '../../context/ManagerContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import DataTable from '../../components/DataTable';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton } from '../../components/actions/RowActionButtons';

export default function AnnouncementsPage() {
  const { t } = useLanguage();
  const { school, sentAnnouncements, sections, addAnnouncement, updateAnnouncement, deleteAnnouncement } = useManager();
  const { addToast } = useToast();

  const isUniversity = school?.type === 'university';

  const AUDIENCE_OPTIONS = useMemo(() => [
    { value: 'parents',  label: t('manager.announcementsPage.audienceParents') },
    { value: 'students', label: t('manager.announcementsPage.audienceStudents') },
    { value: 'both',     label: t('manager.announcementsPage.audienceBoth') },
  ], [t]);

  const [form, setForm] = useState({
    title: '',
    body: '',
    audience: 'parents',
    school_class: '',
    level: '',
    department: '',
    specialty: '',
  });
  const [editId, setEditId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const resetForm = () => setForm({ title: '', body: '', audience: 'parents', school_class: '', level: '', department: '', specialty: '' });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) {
      addToast(t('manager.announcementsPage.required'), 'error');
      return;
    }
    try {
      const payload = {
        title: form.title,
        body: form.body,
        audience: form.audience,
        ...(form.school_class ? { school_class: form.school_class } : {}),
        ...(form.level ? { level: form.level } : {}),
        ...(isUniversity && form.department ? { department: form.department } : {}),
        ...(isUniversity && form.specialty ? { specialty: form.specialty } : {}),
      };
      if (editId) {
        await updateAnnouncement(editId, payload);
        addToast(t('manager.announcementsPage.updated'));
        setEditId(null);
      } else {
        await addAnnouncement(payload);
        addToast(t('manager.announcementsPage.sent'));
      }
      resetForm();
    } catch (err) {
      addToast(err.message || t('manager.announcementsPage.sendError'), 'error');
    }
  };

  const columns = useMemo(() => [
    { key: 'title', label: t('manager.announcementsPage.colTitle') },
    {
      key: 'audience',
      label: t('manager.announcementsPage.colAudience'),
      render: (r) => AUDIENCE_OPTIONS.find((o) => o.value === (r.target_audience || r.audience))?.label || r.target_audience || r.audience,
    },
    {
      key: 'date',
      label: t('manager.announcementsPage.colDate'),
      render: (r) =>
        r.published_at
          ? new Date(r.published_at).toLocaleDateString()
          : r.created_at
          ? new Date(r.created_at).toLocaleDateString()
          : '—',
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (r) => (
        <div className="table-actions">
          <EditIconButton
            onClick={() => {
              setEditId(r.id);
              setForm({
                title: r.title,
                body: r.message || r.body || '',
                audience: r.target_audience || r.audience || 'parents',
                school_class: '',
                level: '',
                department: '',
                specialty: '',
              });
            }}
          />
          <DeleteIconButton onClick={() => setDeleteId(r.id)} />
        </div>
      ),
    },
  ], [t, AUDIENCE_OPTIONS]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('manager.announcementsPage.title')}</h1>
        <p className="page-header__sub">{t('manager.announcementsPage.subtitle')}</p>
      </header>

      <GlassCard className="form-card">
        <h2>{editId ? t('manager.announcementsPage.editAnnouncement') : t('manager.announcementsPage.newAnnouncement')}</h2>
        <form onSubmit={submit}>
          <label className="field">
            <span>{t('manager.announcementsPage.titleLabel')}</span>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('manager.announcementsPage.messageLabel')}</span>
            <textarea rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>{t('manager.announcementsPage.audienceLabel')}</span>
              <select value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
                {AUDIENCE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
            {!isUniversity && (
              <label className="field">
                <span>{t('manager.announcementsPage.targetClass')}</span>
                <select value={form.school_class} onChange={(e) => setForm({ ...form, school_class: e.target.value })}>
                  <option value="">{t('manager.announcementsPage.wholeSchool')}</option>
                  {(sections || []).map((sec) => (
                    <option key={sec.id} value={sec.id}>{sec.name}</option>
                  ))}
                </select>
              </label>
            )}
            {isUniversity && (
              <>
                <label className="field">
                  <span>{t('manager.announcementsPage.deptOptional')}</span>
                  <input
                    type="number"
                    placeholder={t('manager.announcementsPage.deptPlaceholder')}
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>{t('manager.announcementsPage.specialtyOptional')}</span>
                  <input
                    type="number"
                    placeholder={t('manager.announcementsPage.specialtyPlaceholder')}
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  />
                </label>
              </>
            )}
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary">
              {editId ? t('common.save') : t('manager.announcementsPage.sendBtn')}
            </button>
            {editId && (
              <button type="button" className="btn btn--ghost" onClick={() => { setEditId(null); resetForm(); }}>
                {t('common.cancel')}
              </button>
            )}
          </div>
        </form>
      </GlassCard>

      <DataTable
        columns={columns}
        rows={sentAnnouncements || []}
        emptyMessage={t('manager.announcementsPage.noAnnouncements')}
      />

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={t('manager.announcementsPage.deleteTitle')}
        message={t('manager.announcementsPage.deleteMsg')}
        onConfirm={async () => {
          try {
            await deleteAnnouncement(deleteId);
            addToast(t('manager.announcementsPage.deleted'));
          } catch (err) {
            addToast(err.message || t('common.error'), 'error');
          }
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
