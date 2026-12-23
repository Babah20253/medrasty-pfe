import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSecretary } from '../../context/SecretaryContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiGet, apiDelete, apiUpload } from '../../utils/api';
import GlassCard from '../../components/GlassCard';
import ConfirmDialog from '../../components/ConfirmDialog';
import { DeleteIconButton, RowActions } from '../../components/actions/RowActionButtons';

const DOC_TYPE_KEYS = {
  acte_naissance:       'typeActeNaissance',
  certificat_scolarite: 'typeCertificatScolarite',
  carte_identite:       'typeCarteIdentite',
  certificat_medical:   'typeCertificatMedical',
  photo:                'typePhoto',
  other:                'typeOther',
};

export default function SecretaryElevesDocumentsPage() {
  const { id } = useParams();
  const { students } = useSecretary();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const student = students.find((s) => String(s.id) === String(id));

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  // Pending files: [{ file: File, docType: string, label: string }]
  const [pending, setPending] = useState([]);
  const fileInputRef = useRef(null);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet(`/api/academics/student-documents/?student_id=${id}`);
      setDocs(Array.isArray(data) ? data : (data?.results ?? []));
    } catch {
      addToast(t('secretary.elevesDocumentsPage.errorLoad'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const handleFilesPick = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setPending((prev) => [
      ...prev,
      ...files.map((file) => ({ file, docType: 'acte_naissance', label: '' })),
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
    if (!pending.length) { addToast(t('secretary.elevesDocumentsPage.fileRequired'), 'error'); return; }
    const fd = new FormData();
    fd.append('student', id);
    pending.forEach(({ file, docType, label }) => {
      fd.append('files', file);
      fd.append('document_types', docType);
      fd.append('labels', label);
    });
    setUploading(true);
    try {
      const created = await apiUpload('/api/academics/student-documents/bulk-upload/', fd, 'POST');
      const newDocs = Array.isArray(created) ? created : [];
      setDocs((prev) => [...newDocs, ...prev]);
      setPending([]);
      addToast(t('secretary.elevesDocumentsPage.successUpload'));
    } catch (err) {
      addToast(err?.message || t('secretary.elevesDocumentsPage.errorUpload'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await apiDelete(`/api/academics/student-documents/${deleteId}/`);
      setDocs((prev) => prev.filter((d) => d.id !== deleteId));
      addToast(t('secretary.elevesDocumentsPage.successDelete'));
    } catch (err) {
      addToast(err?.message || t('secretary.elevesDocumentsPage.errorDelete'), 'error');
    } finally {
      setDeleteId(null);
    }
  };

  const docTypeLabel = (type) => {
    const key = DOC_TYPE_KEYS[type];
    return key ? t(`secretary.elevesDocumentsPage.${key}`) : type;
  };

  const docTypeOptions = Object.keys(DOC_TYPE_KEYS);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t('secretary.elevesDocumentsPage.title')}</h1>
          {student && <p className="page-header__sub">{student.full_name}</p>}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn btn--ghost" onClick={() => navigate(`/secretary/eleves/${id}/modifier`)}>
            <span className="dir-flip">←</span> {t('common.back')}
          </button>
        </div>
      </header>

      {/* Upload panel */}
      <GlassCard style={{ maxWidth: 700, marginBottom: '1.5rem' }}>
        <h3 style={{ margin: '0 0 1rem' }}>{t('secretary.elevesDocumentsPage.uploadSection')}</h3>

        {/* File picker */}
        <div style={{ marginBottom: '1rem' }}>
          <input
            type="file"
            multiple
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleFilesPick}
          />
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => fileInputRef.current?.click()}
          >
            + {t('secretary.elevesDocumentsPage.addFiles')}
          </button>
        </div>

        {/* Pending file rows */}
        {pending.length > 0 && (
          <form onSubmit={handleUpload}>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem' }}>
              <thead>
                <tr style={{ fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                  <th style={{ textAlign: 'start', paddingBottom: '0.4rem' }}>{t('secretary.elevesDocumentsPage.colFileName')}</th>
                  <th style={{ textAlign: 'start', paddingBottom: '0.4rem' }}>{t('secretary.elevesDocumentsPage.docType')}</th>
                  <th style={{ textAlign: 'start', paddingBottom: '0.4rem' }}>{t('secretary.elevesDocumentsPage.label')}</th>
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
                        placeholder={t('secretary.elevesDocumentsPage.labelPlaceholder')}
                        onChange={(e) => updatePending(i, 'label', e.target.value)}
                      />
                    </td>
                    <td style={{ padding: '0.4rem 0' }}>
                      <button
                        type="button"
                        className="btn-icon btn-icon--delete"
                        onClick={() => removePending(i)}
                        title={t('common.delete')}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="submit" className="btn btn--primary" disabled={uploading}>
                {uploading ? t('secretary.elevesDocumentsPage.uploading') : t('secretary.elevesDocumentsPage.uploadBtn')}
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setPending([])} disabled={uploading}>
                {t('common.cancel')}
              </button>
            </div>
          </form>
        )}
      </GlassCard>

      {/* Existing documents */}
      <GlassCard>
        {loading ? (
          <p style={{ color: 'var(--color-muted)' }}>{t('common.loading')}</p>
        ) : docs.length === 0 ? (
          <p style={{ color: 'var(--color-muted)' }}>{t('secretary.elevesDocumentsPage.noDocuments')}</p>
        ) : (
          <table className="data-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: 40 }} />
                <th>{t('secretary.elevesDocumentsPage.colType')}</th>
                <th>{t('secretary.elevesDocumentsPage.colLabel')}</th>
                <th>{t('secretary.elevesDocumentsPage.colDate')}</th>
                <th>{t('secretary.elevesDocumentsPage.colFile')}</th>
                <th>{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((doc) => (
                <tr key={doc.id}>
                  <td style={{ width: 40 }}>
                    <img src="/images/logo/DOC-ICON.gif" alt="doc" style={{ width: 32, height: 32, objectFit: 'contain' }} />
                  </td>
                  <td>{doc.document_type_display || docTypeLabel(doc.document_type)}</td>
                  <td>{doc.label || '—'}</td>
                  <td>{doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : '—'}</td>
                  <td>
                    {doc.file ? (
                      <a href={doc.file} target="_blank" rel="noopener noreferrer" className="btn btn--ghost" style={{ fontSize: '0.8rem', padding: '0.2rem 0.6rem' }}>
                        {t('secretary.elevesDocumentsPage.viewFile')}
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
        title={t('secretary.elevesDocumentsPage.confirmDeleteTitle')}
        message={t('secretary.elevesDocumentsPage.confirmDeleteMsg')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
