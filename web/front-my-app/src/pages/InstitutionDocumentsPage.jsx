import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useMedrasty } from '../context/MedrastyContext';
import { useToast } from '../context/ToastContext';
import { apiGet, apiDelete, apiUpload } from '../utils/api';
import GlassCard from '../components/GlassCard';
import ConfirmDialog from '../components/ConfirmDialog';
import { DeleteIconButton, RowActions } from '../components/actions/RowActionButtons';

const DOC_TYPE_KEYS = {
  accreditation:     'typeAccreditation',
  autorisation:      'typeAutorisation',
  courrier_officiel: 'typeCourrierOfficiel',
  convention:        'typeConvention',
  rapport:           'typeRapport',
  other:             'typeOther',
};

export default function InstitutionDocumentsPage() {
  const { id } = useParams();
  const { institutions } = useMedrasty();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const inst = institutions.find((i) => String(i.id) === String(id));

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [pending, setPending] = useState([]);
  const fileInputRef = useRef(null);

  const fetchDocs = useCallback(async (signal) => {
    setLoading(true);
    setLoadError(false);
    try {
      const data = await apiGet(`/api/schools/documents/?school_id=${id}`);
      if (signal?.aborted) return;
      setDocs(Array.isArray(data) ? data : (data?.results ?? []));
    } catch {
      if (signal?.aborted) return;
      setLoadError(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const controller = new AbortController();
    fetchDocs(controller.signal);
    return () => controller.abort();
  }, [fetchDocs]);

  const handleFilesPick = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setPending((prev) => [
      ...prev,
      ...files.map((file) => ({ file, docType: 'accreditation', label: '' })),
    ]);
    e.target.value = '';
  };

  const updatePending = (index, field, value) => {
    setPending((prev) => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const removePending = (index) => {
    setPending((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!pending.length) { addToast(t('instDocuments.fileRequired'), 'error'); return; }
    const fd = new FormData();
    fd.append('school', id);
    pending.forEach(({ file, docType, label }) => {
      fd.append('files', file);
      fd.append('document_types', docType);
      fd.append('labels', label);
    });
    setUploading(true);
    try {
      const created = await apiUpload('/api/schools/documents/bulk-upload/', fd, 'POST');
      const newDocs = Array.isArray(created) ? created : [];
      setDocs((prev) => [...newDocs, ...prev]);
      setPending([]);
      addToast(t('instDocuments.successUpload'));
    } catch (err) {
      addToast(err?.message || t('instDocuments.errorUpload'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await apiDelete(`/api/schools/documents/${deleteId}/`);
      setDocs((prev) => prev.filter((d) => d.id !== deleteId));
      addToast(t('instDocuments.successDelete'));
    } catch (err) {
      addToast(err?.message || t('instDocuments.errorDelete'), 'error');
    } finally {
      setDeleteId(null);
    }
  };

  const docTypeLabel = (type) => {
    const key = DOC_TYPE_KEYS[type];
    return key ? t(`instDocuments.${key}`) : type;
  };

  const fileLabel = (doc) =>
    doc.label?.trim() ||
    (doc.file ? doc.file.split('/').pop() : '—');

  const docTypeOptions = Object.keys(DOC_TYPE_KEYS);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('instDocuments.title')}</h1>
          {inst && <p className="page-header__sub">{inst.name}</p>}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn btn--ghost" onClick={() => navigate('/admin/institutions')}>
            <span className="dir-flip">←</span> {t('instDocuments.backToList')}
          </button>
        </div>
      </header>

      {/* Upload panel */}
      <GlassCard style={{ maxWidth: 740, marginBottom: '1.5rem' }}>
        <h3 style={{ margin: '0 0 1rem' }}>{t('instDocuments.uploadSection')}</h3>

        <div style={{ marginBottom: '1rem' }}>
          <input
            type="file"
            multiple
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleFilesPick}
          />
          <button type="button" className="btn btn--ghost" onClick={() => fileInputRef.current?.click()}>
            + {t('instDocuments.addFiles')}
          </button>
        </div>

        {pending.length > 0 && (
          <form onSubmit={handleUpload}>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem' }}>
              <thead>
                <tr style={{ fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                  <th style={{ textAlign: 'start', paddingBottom: '0.4rem' }}>{t('instDocuments.colFileName')}</th>
                  <th style={{ textAlign: 'start', paddingBottom: '0.4rem' }}>{t('instDocuments.docType')}</th>
                  <th style={{ textAlign: 'start', paddingBottom: '0.4rem' }}>{t('instDocuments.label')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pending.map((item, i) => (
                  <tr key={i} style={{ borderTop: '1px solid var(--color-border, #e5e7eb)' }}>
                    <td style={{ padding: '0.4rem 0.5rem 0.4rem 0', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
                      {item.file.name}
                    </td>
                    <td style={{ padding: '0.4rem 0.5rem' }}>
                      <select
                        className="search-input"
                        style={{ fontSize: '0.85rem' }}
                        value={item.docType}
                        onChange={(e) => updatePending(i, 'docType', e.target.value)}
                      >
                        {docTypeOptions.map((v) => (
                          <option key={v} value={v}>{docTypeLabel(v)}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: '0.4rem 0.5rem' }}>
                      <input
                        className="search-input"
                        style={{ fontSize: '0.85rem' }}
                        value={item.label}
                        placeholder={t('instDocuments.labelPlaceholder')}
                        onChange={(e) => updatePending(i, 'label', e.target.value)}
                      />
                    </td>
                    <td style={{ padding: '0.4rem 0' }}>
                      <button type="button" className="btn-icon btn-icon--delete" onClick={() => removePending(i)} title={t('common.delete')}>×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" className="btn btn--primary" disabled={uploading}>
                {uploading ? t('instDocuments.uploading') : t('instDocuments.uploadBtn')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setPending([])} disabled={uploading}>
                {t('common.cancel')}
              </button>
            </div>
          </form>
        )}
      </GlassCard>

      {/* Document list */}
      <GlassCard>
        {loading ? (
          <p style={{ color: 'var(--color-muted)' }}>{t('common.loading')}</p>
        ) : loadError ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <p style={{ color: 'var(--color-danger, #dc2626)' }}>{t('instDocuments.errorLoad')}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => fetchDocs()}>
              {t('common.reset')}
            </button>
          </div>
        ) : docs.length === 0 ? (
          <p style={{ color: 'var(--color-muted)' }}>{t('instDocuments.noDocuments')}</p>
        ) : (
          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: 40 }} />
                <th>{t('instDocuments.colLabel')}</th>
                <th>{t('instDocuments.colType')}</th>
                <th>{t('instDocuments.colDate')}</th>
                <th>{t('instDocuments.colFile')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((doc) => (
                <tr key={doc.id}>
                  <td style={{ width: 40 }}>
                    <img src="/images/logo/DOC-ICON.gif" alt="doc" style={{ width: 32, height: 32, objectFit: 'contain' }} />
                  </td>
                  <td>{fileLabel(doc)}</td>
                  <td>{doc.document_type_display || docTypeLabel(doc.document_type)}</td>
                  <td>{doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : '—'}</td>
                  <td>
                    {doc.file ? (
                      <a href={doc.file} target="_blank" rel="noopener noreferrer" className="btn btn--ghost" style={{ fontSize: '0.8rem', padding: '0.2rem 0.6rem' }}>
                        {t('instDocuments.viewFile')}
                      </a>
                    ) : '—'}
                  </td>
                  <td>
                    <RowActions>
                      <DeleteIconButton onClick={() => setDeleteId(doc.id)} />
                    </RowActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </GlassCard>

      <ConfirmDialog
        open={!!deleteId}
        title={t('instDocuments.confirmDeleteTitle')}
        message={t('instDocuments.confirmDeleteMsg')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
