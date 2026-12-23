import React from 'react';

function initialsFromName(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function InstitutionAvatar({ institution, size = 40 }) {
  const { logo, image, name, type } = institution;

  /* 1. Logo base64 ou URL serveur (http/https) */
  if (logo && (logo.startsWith('data:') || logo.startsWith('http://') || logo.startsWith('https://'))) {
    return (
      <img
        src={logo}
        alt=""
        className="inst-avatar inst-avatar--img"
        width={size}
        height={size}
      />
    );
  }

  /* 2. Image statique (chemin public) */
  if (image) {
    return (
      <img
        src={image.startsWith('http') ? image : `${process.env.PUBLIC_URL}${image}`}
        alt=""
        className="inst-avatar inst-avatar--img"
        width={size}
        height={size}
      />
    );
  }

  /* 3. Emoji logo */
  if (logo && !logo.startsWith('data:')) {
    return (
      <span
        className="inst-avatar inst-avatar--emoji"
        style={{ width: size, height: size, fontSize: size * 0.55 }}
        aria-hidden
      >
        {logo}
      </span>
    );
  }

  /* 4. Initiales de secours */
  return (
    <span
      className={`inst-avatar inst-avatar--fallback ${
        type === 'school' ? 'inst-avatar--school' : 'inst-avatar--univ'
      }`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {initialsFromName(name)}
    </span>
  );
}
