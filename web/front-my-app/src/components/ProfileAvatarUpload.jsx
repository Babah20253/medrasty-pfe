import React, { useRef, useState } from 'react';

const MAX_SIZE = 2 * 1024 * 1024;

export default function ProfileAvatarUpload({ letter, storageKey }) {
  const [photo, setPhoto] = useState(() => {
    try { return localStorage.getItem(storageKey) || null; } catch (_) { return null; }
  });
  const [err, setErr] = useState('');
  const inputRef = useRef(null);

  const openPicker = () => inputRef.current && inputRef.current.click();

  const handleChange = (e) => {
    const file = e.target.files && e.target.files[0];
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

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      try { localStorage.setItem(storageKey, dataUrl); } catch (_) {}
      setPhoto(dataUrl);
      window.dispatchEvent(new CustomEvent('medrasty-photo-update', { detail: { key: storageKey } }));
    };
    reader.readAsDataURL(file);
  };

  const remove = () => {
    try { localStorage.removeItem(storageKey); } catch (_) {}
    setPhoto(null);
    setErr('');
    if (inputRef.current) inputRef.current.value = '';
    window.dispatchEvent(new CustomEvent('medrasty-photo-update', { detail: { key: storageKey } }));
  };

  const initial = (letter || '?')[0].toUpperCase();

  return (
    <div className="avatar-upload-wrap">
      {/* Zone cliquable */}
      <div className="avatar-upload" onClick={openPicker} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && openPicker()} title="Changer la photo">
        {photo
          ? <img src={photo} alt="Photo de profil" className="avatar-upload__img" />
          : <div className="profile-avatar-circle">{initial}</div>
        }
        <div className="avatar-upload__overlay">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
            <circle cx="12" cy="13" r="4"/>
          </svg>
        </div>
      </div>

      {/* Input caché — hors du div cliquable pour éviter les conflits */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        style={{ position: 'absolute', opacity: 0, width: 0, height: 0, pointerEvents: 'none' }}
        tabIndex={-1}
      />

      {photo && (
        <button type="button" className="avatar-upload__remove" onClick={remove}>
          × Supprimer la photo
        </button>
      )}
      {err && <p className="avatar-upload__err">{err}</p>}
      <p className="avatar-upload__hint">JPG · PNG · WEBP — max 2 MB</p>
    </div>
  );
}
