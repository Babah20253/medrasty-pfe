import React, { useRef, useState } from 'react';
import { apiUpload, apiFetch } from '../utils/api';
import { useMe } from '../context/MeContext';
import ConfirmDialog from './ConfirmDialog';
import { useLanguage } from '../context/LanguageContext';

const MAX_SIZE = 2 * 1024 * 1024;
const BASE = (process.env.REACT_APP_API_URL || 'http://localhost:8000').replace(/\/$/, '');

function toAbsolute(url) {
  if (!url) return null;
  return url.startsWith('http') ? url : `${BASE}${url}`;
}

export default function ProfileAvatarUpload({ letter }) {
  const { t } = useLanguage();
  const { me, refreshMe } = useMe();
  const serverPhoto = toAbsolute(me?.profile_photo) || null;

  // Optimistic local preview during upload only
  const [localPhoto, setLocalPhoto] = useState(null);
  const [err, setErr] = useState('');
  const [uploading, setUploading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const inputRef = useRef(null);

  const photo = localPhoto || serverPhoto;

  const openPicker = () => inputRef.current && inputRef.current.click();

  const handleChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErr('Format invalide. Utilisez JPG, PNG ou WEBP.');
      return;
    }
    if (file.size > MAX_SIZE) {
      setErr('Fichier trop lourd (max 2 MB).');
      return;
    }
    setErr('');
    setUploading(true);

    const reader = new FileReader();
    reader.onload = async () => {
      setLocalPhoto(reader.result); // affichage immédiat
      try {
        const fd = new FormData();
        fd.append('profile_photo', file);
        await apiUpload('/api/accounts/users/photo/', fd);
        await refreshMe(); // mise à jour depuis le serveur
        setLocalPhoto(null); // libère le preview local
      } catch (_) {
        // garde le preview local comme fallback
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const confirmRemove = async () => {
    setConfirmOpen(false);
    setLocalPhoto(null);
    setErr('');
    if (inputRef.current) inputRef.current.value = '';
    try {
      await apiFetch('/api/accounts/users/photo/', { method: 'DELETE' });
      await refreshMe();
    } catch (_) {}
  };

  const initial = (letter || '?')[0].toUpperCase();

  return (
    <div className="avatar-upload-wrap">
      <div
        className="avatar-upload"
        onClick={openPicker}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && openPicker()}
        title={t('ui.avatar.change')}
      >
        {photo
          ? <img src={photo} alt={t('ui.avatar.alt')} className="avatar-upload__img" />
          : <div className="profile-avatar-circle">{initial}</div>
        }
        <div className="avatar-upload__overlay">
          {uploading
            ? <span style={{ color: '#fff', fontSize: '11px', fontWeight: 600 }}>...</span>
            : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
          }
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        style={{ position: 'absolute', opacity: 0, width: 0, height: 0, pointerEvents: 'none' }}
        tabIndex={-1}
      />

      {photo && (
        <button type="button" className="avatar-upload__remove" onClick={() => setConfirmOpen(true)}>
          × {t('ui.avatar.remove')}
        </button>
      )}
      {err && <p className="avatar-upload__err">{err}</p>}
      <p className="avatar-upload__hint" dir="ltr">JPG · PNG · WEBP — max 2 MB</p>

      <ConfirmDialog
        open={confirmOpen}
        title={t('ui.avatar.remove')}
        message={t('ui.avatar.removeConfirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        onConfirm={confirmRemove}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
