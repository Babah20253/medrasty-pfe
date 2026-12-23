import React from 'react';

const Icon = ({ children, size = 18, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

export const TrashIcon = (props) => (
  <Icon {...props}>
    <polyline points="3 6 5 6 21 6" stroke="currentColor" />
    <path
      d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"
      stroke="currentColor"
    />
    <path d="M10 11v6M14 11v6" stroke="currentColor" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" stroke="currentColor" />
  </Icon>
);

export const PenIcon = (props) => (
  <Icon {...props}>
    <path
      d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
      stroke="currentColor"
    />
    <path
      d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
      stroke="currentColor"
    />
  </Icon>
);

export const EyeIcon = (props) => (
  <Icon {...props}>
    <path
      d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
      stroke="currentColor"
    />
    <circle cx="12" cy="12" r="3" stroke="currentColor" />
  </Icon>
);

export const FileIcon = (props) => (
  <Icon {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" />
    <polyline points="14 2 14 8 20 8" stroke="currentColor" />
    <line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" />
    <line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" />
    <line x1="10" y1="9" x2="8" y2="9" stroke="currentColor" />
  </Icon>
);
