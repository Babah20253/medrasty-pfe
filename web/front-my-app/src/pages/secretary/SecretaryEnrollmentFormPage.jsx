import React, { useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { apiGet, apiPost, apiDelete } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, EditIconButton, RowActions } from '../../components/actions/RowActionButtons';

const BASE_URL = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

const ALL_FIELD_KEYS = [
  'full_name', 'gender', 'birth_date', 'photo', 'nni',
  'parent_name', 'parent_phone', 'document',
];

function FieldModal({ formId, field, usedKeys, onClose, onSaved, t }) {
  const isEdit = !!field;
  const nextOrder = 0;

  const [fieldKey, setFieldKey] = useState(field?.field_key || '');
  const [label, setLabel] = useState(field?.label || '');
  const [isRequired, setIsRequired] = useState(field?.is_required ?? true);
  const [order, setOrder] = useState(field?.order ?? nextOrder);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const availableKeys = ALL_FIELD_KEYS.filter(
    (k) => !usedKeys.includes(k) || k === field?.field_key
  );

  const save = async () => {
    if (!label.trim()) { setError(t('secretary.enrollmentFormPage.fieldLabelPlaceholder')); return; }
    if (!isEdit && !fieldKey) { setError(t('secretary.enrollmentFormPage.fieldKey')); return; }
    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        const res = await fetch(
          `${BASE_URL}/api/enrollment/form/${formId}/fields/${field.id}/edit/`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${localStorage.getItem('medrasty_access')}`,
            },
            body: JSON.stringify({ label: label.trim(), is_required: isRequired, order }),
          }
        );
        if (!res.ok) throw new Error();
        const updated = await res.json();
        onSaved(updated, true);
      } else {
        const data = await apiPost('/api/enrollment/form/fields/', {
          field_key: fieldKey,
          label: label.trim(),
          is_required: isRequired,
          order,
        });
        onSaved(data, false);
      }
    } catch {
      setError(isEdit ? t('secretary.enrollmentFormPage.errorUpdateField') : t('secretary.enrollmentFormPage.errorAddField'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: 'var(--color-surface, #fff)', borderRadius: 12, padding: '1.5rem', width: '100%', maxWidth: 460, boxShadow: '0 20px 60px rgba(0,0,0,0.15)' }}>
        <h3 style={{ margin: '0 0 1.25rem' }}>
          {isEdit ? t('secretary.enrollmentFormPage.editField') : t('secretary.enrollmentFormPage.addField')}
        </h3>

        {!isEdit && (
          <label className="field" style={{ marginBottom: '0.75rem' }}>
            <span>{t('secretary.enrollmentFormPage.fieldKey')}</span>
            <select className="search-input" value={fieldKey} onChange={(e) => setFieldKey(e.target.value)}>
              <option value="">—</option>
              {availableKeys.map((k) => (
                <option key={k} value={k}>{t(`secretary.enrollmentFormPage.key_${k}`)}</option>
              ))}
            </select>
          </label>
        )}

        <label className="field" style={{ marginBottom: '0.75rem' }}>
          <span>{t('secretary.enrollmentFormPage.fieldLabel')}</span>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t('secretary.enrollmentFormPage.fieldLabelPlaceholder')}
          />
        </label>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.75rem' }}>
          <label className="field" style={{ flex: 1 }}>
            <span>{t('secretary.enrollmentFormPage.fieldOrder')}</span>
            <input type="number" min={0} value={order} onChange={(e) => setOrder(Number(e.target.value))} />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '1.4rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={isRequired} onChange={(e) => setIsRequired(e.target.checked)} />
            <span style={{ fontSize: '0.88rem' }}>{t('secretary.enrollmentFormPage.fieldRequired')}</span>
          </label>
        </div>

        {error && <p style={{ color: 'var(--color-danger, #dc2626)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{error}</p>}

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>{t('common.cancel')}</button>
          <button type="button" className="btn btn--primary" onClick={save} disabled={saving}>
            {saving ? t('secretary.enrollmentFormPage.saving') : t('secretary.enrollmentFormPage.saveField')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SecretaryEnrollmentFormPage() {
  const { t } = useLanguage();
  const { addToast } = useToast();

  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [deleteFieldId, setDeleteFieldId] = useState(null);
  const [modalField, setModalField] = useState(undefined); // undefined=closed, null=add, object=edit
  const [copied, setCopied] = useState(false);

  const fetchForm = useCallback(async () => {
    try {
      const data = await apiGet('/api/enrollment/form/my-form/');
      // If the API returns fields nested under a different key or separately
      if (!data.fields && data.id) {
        try {
          const fieldsData = await apiGet(`/api/enrollment/form/${data.id}/fields/`);
          data.fields = Array.isArray(fieldsData) ? fieldsData : (fieldsData?.results ?? []);
        } catch {
          data.fields = [];
        }
      }
      setForm(data);
    } catch {
      addToast(t('secretary.enrollmentFormPage.errorLoad'), 'error');
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchForm(); }, [fetchForm]);

  const toggle = async () => {
    if (!form) return;
    setToggling(true);
    try {
      const endpoint = form.is_active ? '/api/enrollment/form/deactivate/' : '/api/enrollment/form/activate/';
      await apiPost(endpoint, {});
      await fetchForm();
    } catch {
      addToast(t('secretary.enrollmentFormPage.errorToggle'), 'error');
    } finally {
      setToggling(false);
    }
  };

  const handleFieldSaved = (savedField, isEdit) => {
    if (isEdit) {
      setForm((f) => ({ ...f, fields: f.fields.map((fi) => fi.id === savedField.id ? savedField : fi) }));
      addToast(t('secretary.enrollmentFormPage.fieldUpdated'));
    } else {
      setForm((f) => ({ ...f, fields: [...(f.fields || []), savedField] }));
      addToast(t('secretary.enrollmentFormPage.fieldAdded'));
    }
    setModalField(undefined);
  };

  const handleDeleteField = async () => {
    if (!deleteFieldId || !form) return;
    try {
      await apiDelete(`/api/enrollment/form/${form.id}/fields/${deleteFieldId}/remove/`);
      setForm((f) => ({ ...f, fields: f.fields.filter((fi) => fi.id !== deleteFieldId) }));
      addToast(t('secretary.enrollmentFormPage.fieldDeleted'));
    } catch {
      addToast(t('secretary.enrollmentFormPage.errorDeleteField'), 'error');
    } finally {
      setDeleteFieldId(null);
    }
  };

  const copyLink = () => {
    if (!form?.enrollment_link) return;
    const fullUrl = `${window.location.origin}/enroll/${form.school_code}`;
    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const sortedFields = [...(form?.fields || [])].sort((a, b) => a.order - b.order);
  const usedKeys = sortedFields.map((f) => f.field_key);

  if (loading) return <div className="page"><p style={{ padding: '2rem', color: 'var(--color-muted)' }}>{t('common.loading')}</p></div>;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.enrollmentFormPage.title')}</h1>
          <p className="page-header__sub">{t('secretary.enrollmentFormPage.subtitle')}</p>
        </div>
      </header>

      {/* ——— Statut du lien ——— */}
      <GlassCard style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
            padding: '0.3rem 0.8rem', borderRadius: 99, fontSize: '0.85rem', fontWeight: 600,
            background: form?.is_active ? '#dcfce7' : '#fee2e2',
            color: form?.is_active ? '#15803d' : '#dc2626',
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
            {form?.is_active ? t('secretary.enrollmentFormPage.statusActive') : t('secretary.enrollmentFormPage.statusInactive')}
          </span>

          <button type="button" className="btn btn--primary" onClick={toggle} disabled={toggling} style={{ fontSize: '0.85rem' }}>
            {toggling
              ? (form?.is_active ? t('secretary.enrollmentFormPage.deactivating') : t('secretary.enrollmentFormPage.activating'))
              : (form?.is_active ? t('secretary.enrollmentFormPage.deactivateBtn') : t('secretary.enrollmentFormPage.activateBtn'))
            }
          </button>
        </div>

        {form?.is_active ? (
          <div style={{ marginTop: '1rem' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-muted)', marginBottom: '0.4rem' }}>
              {t('secretary.enrollmentFormPage.statusActiveDesc')}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <a
                href={`/enroll/${form.school_code}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--color-primary, #4f46e5)', wordBreak: 'break-all' }}
              >
                {window.location.origin}/enroll/{form.school_code}
              </a>
              <button type="button" className="btn btn--ghost btn--sm" onClick={copyLink}>
                {copied ? t('secretary.enrollmentFormPage.linkCopied') : t('secretary.enrollmentFormPage.copyLink')}
              </button>
            </div>
          </div>
        ) : (
          <p style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--color-muted)' }}>
            {t('secretary.enrollmentFormPage.statusInactiveDesc')}
          </p>
        )}
      </GlassCard>

      {/* ——— Champs ——— */}
      <GlassCard>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h3 style={{ margin: 0 }}>{t('secretary.enrollmentFormPage.fieldsTitle')}</h3>
          {usedKeys.length < ALL_FIELD_KEYS.length && (
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setModalField(null)}>
              {t('secretary.enrollmentFormPage.addFieldBtn')}
            </button>
          )}
        </div>

        {sortedFields.length === 0 ? (
          <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem' }}>{t('secretary.enrollmentFormPage.noFields')}</p>
        ) : (
          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: 36 }}>#</th>
                <th>{t('secretary.enrollmentFormPage.colLabel')}</th>
                <th>{t('secretary.enrollmentFormPage.colType')}</th>
                <th>{t('secretary.enrollmentFormPage.colRequired')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {sortedFields.map((f) => (
                <tr key={f.id}>
                  <td style={{ color: 'var(--color-muted)', fontSize: '0.82rem' }}>{f.order}</td>
                  <td style={{ fontWeight: 500 }}>{f.label}</td>
                  <td style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
                    {f.field_key_display || t(`secretary.enrollmentFormPage.key_${f.field_key}`)}
                  </td>
                  <td>
                    <span style={{
                      fontSize: '0.78rem', fontWeight: 600, padding: '0.15rem 0.5rem', borderRadius: 99,
                      background: f.is_required ? '#dbeafe' : '#f3f4f6',
                      color: f.is_required ? '#1d4ed8' : '#6b7280',
                    }}>
                      {f.is_required ? t('secretary.enrollmentFormPage.required') : t('secretary.enrollmentFormPage.optional')}
                    </span>
                  </td>
                  <td>
                    <RowActions>
                      <EditIconButton onClick={() => setModalField(f)} />
                      <DeleteIconButton onClick={() => setDeleteFieldId(f.id)} />
                    </RowActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </GlassCard>

      {modalField !== undefined && (
        <FieldModal
          formId={form?.id}
          field={modalField}
          usedKeys={usedKeys}
          onClose={() => setModalField(undefined)}
          onSaved={handleFieldSaved}
          t={t}
        />
      )}

      <ConfirmDialog
        open={!!deleteFieldId}
        title={t('secretary.enrollmentFormPage.confirmDeleteField')}
        message={t('secretary.enrollmentFormPage.confirmDeleteFieldMsg')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleDeleteField}
        onCancel={() => setDeleteFieldId(null)}
      />
    </div>
  );
}
