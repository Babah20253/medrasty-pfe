import React from 'react';
import { Link, useLocation } from 'react-router-dom';

/**
 * Barre de navigation mobile fixée en bas de l'écran.
 * items : [{ path, label, icon }]   — max 5 items recommandé
 * rootPath : path exact du dashboard (pour la détection isActive)
 */
export default function MobileBottomNav({ items, rootPath }) {
  const location = useLocation();

  const isActive = (path) => {
    if (path === rootPath) return location.pathname === rootPath;
    return location.pathname.startsWith(path);
  };

  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0, left: 0, right: 0,
        height: 64,
        background: 'var(--bg-surface, #fff)',
        borderTop: '1px solid var(--border, rgba(0,0,0,0.1))',
        display: 'flex',
        alignItems: 'stretch',
        zIndex: 200,
        boxShadow: '0 -2px 12px rgba(0,0,0,0.08)',
      }}
    >
      {items.map((nav) => {
        const active = isActive(nav.path);
        return (
          <Link
            key={nav.path}
            to={nav.path}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              textDecoration: 'none',
              color: active ? 'var(--color-primary, #465fff)' : 'var(--text-muted)',
              padding: '6px 0',
              borderTop: active
                ? '2px solid var(--color-primary, #465fff)'
                : '2px solid transparent',
              transition: 'color 0.15s',
            }}
          >
            <span style={{ display: 'flex', color: 'inherit' }}>
              {nav.icon}
            </span>
            <span style={{ fontSize: '0.62rem', fontWeight: active ? 700 : 400, lineHeight: 1 }}>
              {nav.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
