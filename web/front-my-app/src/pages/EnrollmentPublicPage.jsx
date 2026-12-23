import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';

const BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

const TEXTS = {
  fr: {
    loading: 'Chargement du formulaire...',
    closed_title: 'Inscriptions fermées',
    closed_desc: 'Les inscriptions sont actuellement fermées. Contactez l\'établissement pour plus d\'informations.',
    notfound_title: 'Lien invalide',
    notfound_desc: 'Ce lien d\'inscription est invalide ou a expiré.',
    success_title: 'Demande envoyée !',
    success_desc: 'Votre demande d\'inscription a été soumise avec succès.',
    success_contact: 'L\'école vous contactera au',
    success_ref: 'Référence',
    subtitle: 'Remplissez ce formulaire pour soumettre une demande d\'inscription.',
    no_fields: 'Aucun champ disponible pour le moment.',
    submit: 'Soumettre la demande',
    submitting: 'Envoi en cours...',
    required_note: 'Les champs marqués * sont obligatoires',
    optional: 'optionnel',
    photo_click: 'Cliquez pour choisir une photo',
    photo_hint: 'JPG, PNG, WEBP — Max 5 Mo',
    photo_remove: '✕ Supprimer la photo',
    doc_click: 'Cliquez pour joindre des fichiers',
    doc_add: 'Ajouter d\'autres fichiers',
    doc_hint: 'PDF, images, Word — plusieurs fichiers acceptés',
    preview: 'Voir',
    male: 'Masculin',
    female: 'Féminin',
    error_submit: 'Erreur lors de la soumission. Veuillez réessayer.',
    phone_placeholder: 'ex: 22000000',
  },
  en: {
    loading: 'Loading form...',
    closed_title: 'Enrollment closed',
    closed_desc: 'Enrollment is currently closed. Contact the school for more information.',
    notfound_title: 'Invalid link',
    notfound_desc: 'This enrollment link is invalid or has expired.',
    success_title: 'Request submitted!',
    success_desc: 'Your enrollment request has been submitted successfully.',
    success_contact: 'The school will contact you at',
    success_ref: 'Reference',
    subtitle: 'Fill out this form to submit an enrollment request.',
    no_fields: 'No fields available at the moment.',
    submit: 'Submit request',
    submitting: 'Submitting...',
    required_note: 'Fields marked * are required',
    optional: 'optional',
    photo_click: 'Click to choose a photo',
    photo_hint: 'JPG, PNG, WEBP — Max 5 MB',
    photo_remove: '✕ Remove photo',
    doc_click: 'Click to attach files',
    doc_add: 'Add more files',
    doc_hint: 'PDF, images, Word — multiple files accepted',
    preview: 'View',
    male: 'Male',
    female: 'Female',
    error_submit: 'Submission error. Please try again.',
    phone_placeholder: 'e.g.: 22000000',
  },
  ar: {
    loading: 'جاري تحميل النموذج...',
    closed_title: 'التسجيل مغلق',
    closed_desc: 'التسجيلات مغلقة حاليًا. تواصل مع المؤسسة للمزيد من المعلومات.',
    notfound_title: 'رابط غير صالح',
    notfound_desc: 'رابط التسجيل هذا غير صالح أو انتهت صلاحيته.',
    success_title: 'تم إرسال الطلب !',
    success_desc: 'تم إرسال طلب التسجيل بنجاح.',
    success_contact: 'ستتواصل معك المدرسة على الرقم',
    success_ref: 'المرجع',
    subtitle: 'املأ هذا النموذج لتقديم طلب تسجيل.',
    no_fields: 'لا توجد حقول متاحة حاليًا.',
    submit: 'إرسال الطلب',
    submitting: 'جاري الإرسال...',
    required_note: 'الحقول المميزة بـ * إلزامية',
    optional: 'اختياري',
    photo_click: 'انقر لاختيار صورة',
    photo_hint: 'JPG, PNG, WEBP — الحد الأقصى 5 ميغابايت',
    photo_remove: '✕ حذف الصورة',
    doc_click: 'انقر لإرفاق ملفات',
    doc_add: 'إضافة ملفات أخرى',
    doc_hint: 'PDF، صور، Word — يُقبل عدة ملفات',
    preview: 'عرض',
    male: 'ذكر',
    female: 'أنثى',
    error_submit: 'خطأ أثناء الإرسال. حاول مجدداً.',
    phone_placeholder: 'مثال: 22000000',
  },
};

const LANG_OPTIONS = [
  { code: 'fr', label: 'Français' },
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
];

async function publicGet(url) {
  const res = await fetch(`${BASE}${url}`);
  if (!res.ok) throw Object.assign(new Error('failed'), { status: res.status });
  return res.json();
}

async function publicPost(url, formData) {
  const res = await fetch(`${BASE}${url}`, { method: 'POST', body: formData });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || body.error || 'Erreur.');
  }
  return res.json();
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

/* ——— Sélecteur de langue ——— */
function LangSwitcher({ lang, setLang }) {
  return (
    <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'center', marginBottom: '1.5rem' }}>
      {LANG_OPTIONS.map((opt) => (
        <button
          key={opt.code}
          type="button"
          onClick={() => setLang(opt.code)}
          style={{
            padding: '0.35rem 0.9rem', borderRadius: 99, border: 'none', cursor: 'pointer',
            fontSize: '0.82rem', fontWeight: 700,
            background: lang === opt.code ? '#6366f1' : '#f3f4f6',
            color: lang === opt.code ? '#fff' : '#6b7280',
            transition: 'all 0.15s',
            fontFamily: opt.code === 'ar' ? "'Segoe UI', Tahoma, Arial, sans-serif" : 'inherit',
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/* ——— Champ Photo ——— */
function PhotoField({ value, onChange, txt }) {
  const inputRef = useRef();
  const previewUrl = value ? URL.createObjectURL(value) : null;

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }}
        onChange={(e) => onChange(e.target.files?.[0] || null)} />
      <div
        onClick={() => inputRef.current.click()}
        style={{
          border: '2px dashed #c7d2fe', borderRadius: 16, padding: '1.5rem',
          textAlign: 'center', cursor: 'pointer',
          background: previewUrl ? '#f0f4ff' : '#f8faff', transition: 'all 0.2s',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.background = '#eef2ff'; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#c7d2fe'; e.currentTarget.style.background = previewUrl ? '#f0f4ff' : '#f8faff'; }}
      >
        {previewUrl ? (
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <img src={previewUrl} alt="preview"
              style={{ width: 120, height: 120, borderRadius: '50%', objectFit: 'cover', border: '3px solid #6366f1', display: 'block' }} />
            <div style={{ position: 'absolute', bottom: 4, insetInlineEnd: 4, background: '#6366f1', borderRadius: '50%', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/>
              </svg>
            </div>
          </div>
        ) : (
          <>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📷</div>
            <p style={{ color: '#6366f1', fontWeight: 600, margin: '0 0 0.2rem', fontSize: '0.92rem' }}>{txt.photo_click}</p>
            <p style={{ color: '#9ca3af', fontSize: '0.78rem', margin: 0 }}>{txt.photo_hint}</p>
          </>
        )}
      </div>
      {previewUrl && (
        <button type="button" onClick={() => { onChange(null); inputRef.current.value = ''; }}
          style={{ marginTop: '0.5rem', background: 'none', border: 'none', color: '#dc2626', fontSize: '0.82rem', cursor: 'pointer', padding: 0 }}>
          {txt.photo_remove}
        </button>
      )}
    </div>
  );
}

/* ——— Preview d'un fichier (image ou PDF) ——— */
function FilePreviewItem({ file, onRemove, txt }) {
  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf';
  const previewUrl = (isImage || isPdf) ? URL.createObjectURL(file) : null;
  const [open, setOpen] = useState(false);

  return (
    <>
      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.75rem',
        background: '#f8faff', border: '1px solid #e0e7ff',
        borderRadius: 10, padding: '0.6rem 0.75rem', marginTop: '0.5rem',
      }}>
        {/* Vignette */}
        {isImage ? (
          <img src={previewUrl} alt={file.name}
            style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', flexShrink: 0, border: '1px solid #c7d2fe' }} />
        ) : isPdf ? (
          <div style={{ width: 48, height: 48, borderRadius: 8, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="9" y1="13" x2="15" y2="13"/>
              <line x1="9" y1="17" x2="12" y2="17"/>
            </svg>
          </div>
        ) : (
          <div style={{ width: 48, height: 48, borderRadius: 8, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
          </div>
        )}

        {/* Nom + taille */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 600, color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</p>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#9ca3af' }}>{formatSize(file.size)}</p>
        </div>

        {/* Boutons */}
        <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
          {(isImage || isPdf) && (
            <button type="button" onClick={() => setOpen(true)}
              style={{ background: '#eef2ff', border: 'none', borderRadius: 6, padding: '0.3rem 0.65rem', color: '#6366f1', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
              {txt.preview}
            </button>
          )}
          <button type="button" onClick={onRemove}
            style={{ background: '#fee2e2', border: 'none', borderRadius: 6, padding: '0.3rem 0.65rem', color: '#dc2626', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}>
            ✕
          </button>
        </div>
      </div>

      {/* Lightbox */}
      {open && (
        <div onClick={() => setOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <button type="button" onClick={() => setOpen(false)}
            style={{ position: 'absolute', top: '1rem', insetInlineEnd: '1rem', background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: 40, height: 40, color: '#fff', fontSize: '1.2rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            ✕
          </button>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem', marginBottom: '0.75rem', maxWidth: 500, textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</p>
          <div onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: 820, maxHeight: '82vh', borderRadius: 14, overflow: 'hidden', background: '#fff' }}>
            {isImage
              ? <img src={previewUrl} alt={file.name} style={{ width: '100%', height: 'auto', maxHeight: '82vh', objectFit: 'contain', display: 'block' }} />
              : <iframe src={previewUrl} title={file.name} style={{ width: '100%', height: '82vh', border: 'none', display: 'block' }} />
            }
          </div>
        </div>
      )}
    </>
  );
}

/* ——— Champ Documents ——— */
function DocumentField({ value, onChange, txt }) {
  const inputRef = useRef();
  const files = Array.isArray(value) ? value : [];

  const handleAdd = (e) => {
    const newFiles = Array.from(e.target.files || []);
    onChange([...files, ...newFiles]);
    e.target.value = '';
  };

  return (
    <div>
      <input ref={inputRef} type="file" multiple style={{ display: 'none' }} onChange={handleAdd} />
      <div
        onClick={() => inputRef.current.click()}
        style={{
          border: '2px dashed #c7d2fe', borderRadius: 16, padding: '1.25rem',
          textAlign: 'center', cursor: 'pointer', background: '#f8faff', transition: 'all 0.2s',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#6366f1'; e.currentTarget.style.background = '#eef2ff'; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#c7d2fe'; e.currentTarget.style.background = '#f8faff'; }}
      >
        <div style={{ fontSize: '1.75rem', marginBottom: '0.35rem' }}>📎</div>
        <p style={{ color: '#6366f1', fontWeight: 600, margin: '0 0 0.2rem', fontSize: '0.9rem' }}>
          {files.length > 0 ? txt.doc_add : txt.doc_click}
        </p>
        <p style={{ color: '#9ca3af', fontSize: '0.78rem', margin: 0 }}>{txt.doc_hint}</p>
      </div>
      {files.map((file, i) => (
        <FilePreviewItem key={`${file.name}-${i}`} file={file} onRemove={() => onChange(files.filter((_, j) => j !== i))} txt={txt} />
      ))}
    </div>
  );
}

/* ——— Champ générique ——— */
function FieldInput({ field, value, onChange, txt }) {
  const { field_key, is_required } = field;

  if (field_key === 'photo')    return <PhotoField value={value} onChange={onChange} txt={txt} />;
  if (field_key === 'document') return <DocumentField value={value} onChange={onChange} txt={txt} />;

  if (field_key === 'gender') {
    return (
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        {[{ v: 'male', l: txt.male, i: '👦' }, { v: 'female', l: txt.female, i: '👧' }].map((opt) => (
          <label key={opt.v} style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
            padding: '0.65rem', borderRadius: 10, cursor: 'pointer', fontWeight: 600, fontSize: '0.92rem',
            border: `2px solid ${value === opt.v ? '#6366f1' : '#e5e7eb'}`,
            background: value === opt.v ? '#eef2ff' : '#fff',
            color: value === opt.v ? '#4338ca' : '#6b7280',
            transition: 'all 0.15s',
          }}>
            <input type="radio" name={`field_${field_key}`} value={opt.v} checked={value === opt.v}
              onChange={() => onChange(opt.v)} required={is_required} style={{ display: 'none' }} />
            <span>{opt.i}</span>{opt.l}
          </label>
        ))}
      </div>
    );
  }

  const inputStyle = {
    width: '100%', padding: '0.65rem 0.9rem',
    border: '1.5px solid #e5e7eb', borderRadius: 10,
    fontSize: '0.95rem', outline: 'none', background: '#fff',
    boxSizing: 'border-box', fontFamily: 'inherit', transition: 'border-color 0.2s',
  };
  const focus = (e) => { e.target.style.borderColor = '#6366f1'; };
  const blur  = (e) => { e.target.style.borderColor = '#e5e7eb'; };

  if (field_key === 'birth_date') return <input type="date" value={value} onChange={(e) => onChange(e.target.value)} required={is_required} style={inputStyle} onFocus={focus} onBlur={blur} />;
  if (field_key === 'parent_phone') return <input type="tel" value={value} onChange={(e) => onChange(e.target.value)} required={is_required} placeholder={txt.phone_placeholder} style={inputStyle} onFocus={focus} onBlur={blur} />;
  return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} required={is_required} style={inputStyle} onFocus={focus} onBlur={blur} />;
}

/* ——— Page principale ——— */
export default function EnrollmentPublicPage() {
  const { school_code } = useParams();
  const [lang, setLang] = useState('fr');
  const [formData, setFormData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [submitted, setSubmitted] = useState(null);
  const [values, setValues] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const txt = TEXTS[lang];
  const isRtl = lang === 'ar';

  useEffect(() => {
    publicGet(`/api/enrollment/public/${school_code}/form/`)
      .then((data) => { setFormData(data); setStatus('form'); })
      .catch((err) => {
        if (err.status === 403) setStatus('closed');
        else if (err.status === 404) setStatus('notfound');
        else setStatus('error');
      });
  }, [school_code]);

  const setValue = (key, val) => setValues((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    const fd = new FormData();
    for (const field of formData.fields) {
      const val = values[field.field_key];
      if (field.field_key === 'photo' && val instanceof File) {
        fd.append('photo', val);
      } else if (field.field_key === 'document' && Array.isArray(val)) {
        val.forEach((file) => { fd.append('documents', file); fd.append('document_labels', file.name); });
      } else if (val !== undefined && val !== null && val !== '') {
        fd.append(field.field_key, val);
      }
    }
    try {
      const res = await publicPost(`/api/enrollment/public/${school_code}/submit/`, fd);
      setSubmitted(res);
      setStatus('success');
    } catch (err) {
      setSubmitError(err.message || txt.error_submit);
    } finally {
      setSubmitting(false);
    }
  };

  const wrapStyle = { ...pageStyle, direction: isRtl ? 'rtl' : 'ltr', fontFamily: isRtl ? "'Segoe UI', Tahoma, Arial, sans-serif" : 'inherit' };

  /* ——— États ——— */
  if (status === 'loading') return (
    <div style={wrapStyle}>
      <div style={cardStyle}>
        <LangSwitcher lang={lang} setLang={setLang} />
        <div style={{ textAlign: 'center', padding: '2rem 0' }}>
          <div style={{ width: 40, height: 40, border: '3px solid #e0e7ff', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem' }} />
          <p style={{ color: '#9ca3af', margin: 0 }}>{txt.loading}</p>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (status === 'closed') return (
    <div style={wrapStyle}>
      <div style={{ ...cardStyle, textAlign: 'center', padding: '2.5rem 2rem' }}>
        <LangSwitcher lang={lang} setLang={setLang} />
        <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🔒</div>
        <h2 style={{ color: '#1f2937', margin: '0 0 0.5rem', fontSize: '1.35rem' }}>{txt.closed_title}</h2>
        <p style={{ color: '#6b7280', margin: 0, lineHeight: 1.7 }}>{txt.closed_desc}</p>
      </div>
    </div>
  );

  if (status === 'notfound' || status === 'error') return (
    <div style={wrapStyle}>
      <div style={{ ...cardStyle, textAlign: 'center', padding: '2.5rem 2rem' }}>
        <LangSwitcher lang={lang} setLang={setLang} />
        <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>❌</div>
        <h2 style={{ color: '#1f2937', margin: '0 0 0.5rem', fontSize: '1.35rem' }}>{txt.notfound_title}</h2>
        <p style={{ color: '#6b7280', margin: 0 }}>{txt.notfound_desc}</p>
      </div>
    </div>
  );

  if (status === 'success') {
    const phone = values.parent_phone || '';
    return (
      <div style={wrapStyle}>
        <div style={{ ...cardStyle, textAlign: 'center', padding: '2.5rem 2rem' }}>
          <LangSwitcher lang={lang} setLang={setLang} />
          <div style={{ width: 70, height: 70, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', fontSize: '2rem' }}>✅</div>
          <h2 style={{ color: '#15803d', margin: '0 0 0.75rem', fontSize: '1.4rem' }}>{txt.success_title}</h2>
          <p style={{ color: '#374151', fontSize: '0.95rem', lineHeight: 1.7, margin: 0 }}>{txt.success_desc}</p>
          {phone && <p style={{ color: '#374151', fontSize: '0.95rem', lineHeight: 1.7, margin: '0.4rem 0 0' }}>{txt.success_contact} <strong>{phone}</strong>.</p>}
          {submitted?.request_id && (
            <div style={{ marginTop: '1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '0.65rem 1rem', display: 'inline-block' }}>
              <p style={{ color: '#15803d', fontSize: '0.82rem', margin: 0, fontWeight: 700 }}>{txt.success_ref} : #{submitted.request_id}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ——— Formulaire ——— */
  const sortedFields = [...(formData?.fields || [])].sort((a, b) => a.order - b.order);

  return (
    <div style={wrapStyle}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      <div style={{ ...cardStyle, animation: 'fadeUp 0.35s ease' }}>
        {/* Sélecteur de langue */}
        <LangSwitcher lang={lang} setLang={setLang} />

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '1px solid #f3f4f6' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1rem', fontSize: '1.75rem',
            boxShadow: '0 4px 16px rgba(99,102,241,0.3)',
          }}>🏫</div>
          <h1 style={{ color: '#1f2937', margin: '0 0 0.4rem', fontSize: '1.35rem', fontWeight: 700 }}>
            {formData?.school_name || 'Formulaire d\'inscription'}
          </h1>
          <p style={{ color: '#9ca3af', fontSize: '0.87rem', margin: 0 }}>{txt.subtitle}</p>
        </div>

        {/* Champs */}
        <form onSubmit={handleSubmit}>
          {sortedFields.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#9ca3af', padding: '2rem 0' }}>{txt.no_fields}</p>
          ) : sortedFields.map((field, idx) => (
            <div key={field.id} style={{ marginBottom: '1.4rem', animation: `fadeUp 0.3s ease ${idx * 0.05}s both` }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, fontSize: '0.9rem', color: '#374151', marginBottom: '0.5rem' }}>
                {field.label}
                {field.is_required
                  ? <span style={{ color: '#dc2626', fontWeight: 700 }}>*</span>
                  : <span style={{ fontSize: '0.72rem', color: '#9ca3af', fontWeight: 400, background: '#f3f4f6', padding: '0.1rem 0.4rem', borderRadius: 4 }}>{txt.optional}</span>
                }
              </label>
              <FieldInput
                field={field}
                value={values[field.field_key] ?? (field.field_key === 'document' ? [] : '')}
                onChange={(val) => setValue(field.field_key, val)}
                txt={txt}
              />
            </div>
          ))}

          {submitError && (
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 10, padding: '0.75rem 1rem', color: '#dc2626', fontSize: '0.88rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>⚠️</span>{submitError}
            </div>
          )}

          <button type="submit" disabled={submitting || sortedFields.length === 0}
            style={{
              width: '100%', padding: '0.9rem', borderRadius: 12, border: 'none',
              background: submitting || sortedFields.length === 0 ? '#c7d2fe' : 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
              color: '#fff', fontSize: '1rem', fontWeight: 700,
              cursor: submitting || sortedFields.length === 0 ? 'not-allowed' : 'pointer',
              boxShadow: submitting ? 'none' : '0 4px 14px rgba(99,102,241,0.35)',
              transition: 'all 0.2s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
            }}>
            {submitting ? (
              <><div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />{txt.submitting}</>
            ) : txt.submit}
          </button>

          <p style={{ textAlign: 'center', fontSize: '0.74rem', color: '#d1d5db', marginTop: '1rem', marginBottom: 0 }}>
            {txt.required_note}
          </p>
        </form>
      </div>
    </div>
  );
}

const pageStyle = {
  minHeight: '100vh',
  background: 'linear-gradient(160deg, #eef2ff 0%, #f8faff 50%, #fdf4ff 100%)',
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'center',
  padding: '2.5rem 1rem 4rem',
};

const cardStyle = {
  background: '#fff',
  borderRadius: 20,
  boxShadow: '0 8px 40px rgba(99,102,241,0.1), 0 2px 8px rgba(0,0,0,0.06)',
  padding: '2rem',
  width: '100%',
  maxWidth: 540,
};
