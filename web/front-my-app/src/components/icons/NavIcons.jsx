import React from 'react';

const Icon = ({ children, size = 24, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden
  >
    {children}
  </svg>
);

/* fa-tachometer-alt (Font Awesome 5 Solid — path exact, viewBox 576×512) */
export const GridIcon = ({ size = 22, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 576 512"
    fill="currentColor"
    aria-hidden
    className={className}
  >
    <path d="M288 32C128.94 32 0 160.94 0 320c0 52.8 14.25 102.26 39.06 144.8 5.61 9.62 16.3 15.2 27.44 15.2h443c11.14 0 21.83-5.58 27.44-15.2C561.75 422.26 576 372.8 576 320c0-159.06-128.94-288-288-288zm0 64c14.71 0 26.58 10.13 30.32 23.65-1.11 2.26-2.46 4.38-3.45 6.78l-10.62 25.35a31.91 31.91 0 01-16.25 4.22c-17.64 0-32-14.36-32-32s14.36-32 32-32zm-96 64c14.71 0 26.58 10.13 30.32 23.65-1.11 2.26-2.46 4.38-3.45 6.78l-10.62 25.35A31.91 31.91 0 01192 221c-17.64 0-32-14.36-32-32s14.36-32 32-32zm-128 192c-17.64 0-32-14.36-32-32s14.36-32 32-32 32 14.36 32 32-14.36 32-32 32zm56.64-96c-17.64 0-32-14.36-32-32s14.36-32 32-32 32 14.36 32 32-14.36 32-32 32zm199.36 32c-7.23 16.55-23.78 28-43 28-26.51 0-48-21.49-48-48s21.49-48 48-48c4.28 0 8.44.59 12.41 1.66l-19.26-46.05c-3.28-7.86-1.98-16.78 3.42-23.47 4.89-6.04 14.31-9.43 21.88-7.28L384 192l32 76.77c.62 1.48.93 3.02 1.38 4.55A95.93 95.93 0 01384 288c0 13.78 2.98 26.86 8 38.71zM480 352c-17.64 0-32-14.36-32-32s14.36-32 32-32 32 14.36 32 32-14.36 32-32 32z"/>
  </svg>
);

export const TableIcon = (props) => (
  <Icon {...props}>
    <path
      d="M4 6H20M4 12H20M4 18H20M8 6V18M16 6V18"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </Icon>
);

/** Sidebar — Institutions */
export const InstitutionsNavIcon = (props) => (
  <Icon {...props}>
    <path
      d="M4 20V9.5L12 5l8 4.5V20H4Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M9 20v-6h6v6M12 5v3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </Icon>
);

/** Sidebar — Académique */
export const AcademicNavIcon = (props) => (
  <Icon {...props}>
    <path
      d="M5 6.5C5 5.12 8.13 4 12 4s7 1.12 7 2.5S15.87 7 12 7 5 7.88 5 6.5Z"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path
      d="M5 6.5V11c0 1.38 3.13 2.5 7 2.5s7-1.12 7-2.5V6.5M5 11v4.5c0 1.38 3.13 2.5 7 2.5s7-1.12 7-2.5V11"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path d="M12 7v10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </Icon>
);

export const ListIcon = (props) => (
  <Icon {...props}>
    <path
      d="M8 6H21M8 12H21M8 18H21M3 6H3.01M3 12H3.01M3 18H3.01"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </Icon>
);

export const BoxCubeIcon = (props) => (
  <Icon {...props}>
    <path
      d="M12 2L3 7V17L12 22L21 17V7L12 2Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M12 22V12M3 7L12 12M21 7L12 12" stroke="currentColor" strokeWidth="1.5" />
  </Icon>
);

export const ChevronDownIcon = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className}>
    <path
      d="M4.79175 7.396L10.0001 12.6043L15.2084 7.396"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const HorizontaLDots = (props) => (
  <Icon {...props}>
    <circle cx="5" cy="12" r="2" fill="currentColor" />
    <circle cx="12" cy="12" r="2" fill="currentColor" />
    <circle cx="19" cy="12" r="2" fill="currentColor" />
  </Icon>
);

export const MenuToggleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <rect x="2.5" y="3" width="15" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5"/>
    <line x1="7.5" y1="3" x2="7.5" y2="17" stroke="currentColor" strokeWidth="1.5"/>
    <line x1="10.5" y1="7.5" x2="14.5" y2="7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="10.5" y1="10" x2="14.5" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <line x1="10.5" y1="12.5" x2="14.5" y2="12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

export const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M3.04175 9.37363C3.04175 5.87693 5.87711 3.04199 9.37508 3.04199C12.8731 3.04199 15.7084 5.87693 15.7084 9.37363C15.7084 12.8703 12.8731 15.7053 9.37508 15.7053C5.87711 15.7053 3.04175 12.8703 3.04175 9.37363ZM9.37508 1.54199C5.04902 1.54199 1.54175 5.04817 1.54175 9.37363C1.54175 13.6991 5.04902 17.2053 9.37508 17.2053C11.2674 17.2053 13.003 16.5344 14.357 15.4176L17.177 18.238C17.4699 18.5309 17.9448 18.5309 18.2377 18.238C18.5306 17.9451 18.5306 17.4703 18.2377 17.1774L15.418 14.3573C16.5365 13.0033 17.2084 11.2669 17.2084 9.37363C17.2084 5.04817 13.7011 1.54199 9.37508 1.54199Z"
      fill="currentColor"
    />
  </svg>
);

export const SunIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M10 3.333V1.667M10 18.333V16.667M16.667 10H18.333M1.667 10H3.333M15.773 4.227l1.179-1.179M3.048 16.952l1.179-1.179M15.773 15.773l1.179 1.179M3.048 3.048l1.179 1.179M14.167 10a4.167 4.167 0 11-8.334 0 4.167 4.167 0 008.334 0z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const MoonIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M17.5 11.378A7.5 7.5 0 018.622 2.5 9.583 2.5 2.5 9.583 2.5 17.5a7.5 7.5 0 009.878-6.122z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Manager — Students */
export const UsersIcon = (props) => (
  <Icon {...props}>
    <path
      d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 20v-1a4 4 0 014-4h8a4 4 0 014 4v1"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path d="M18 8v6M21 11h-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </Icon>
);

/** Manager — Staff */
export const StaffIcon = (props) => (
  <Icon {...props}>
    <path
      d="M8 11a3 3 0 100-6 3 3 0 000 6zM16 9a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM3 20v-1a5 5 0 015-5h0M14 20v-1a4 4 0 014-4h1"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </Icon>
);

/** Manager — Attendance */
export const CalendarCheckIcon = (props) => (
  <Icon {...props}>
    <rect x="3" y="4" width="18" height="17" rx="2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 2v4M16 2v4M3 10h18M9 15l2 2 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </Icon>
);

/** Manager — Finances */
export const WalletIcon = (props) => (
  <Icon {...props}>
    <path
      d="M4 8V6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2v-2M4 12h14v4H8a2 2 0 100-4h10z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </Icon>
);

/** Manager — Announcements */
export const MegaphoneIcon = (props) => (
  <Icon {...props}>
    <path
      d="M4 10v4l12 4V6L4 10zM16 6v12M19 8v8"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </Icon>
);

export const SettingsNavIcon = (props) => (
  <Icon {...props}>
    <path
      d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Icon>
);

export const UserCircleIcon = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M4 20c0-4 3.6-7 8-7s8 3 8 7"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </Icon>
);

export const DocumentsNavIcon = (props) => (
  <Icon {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <polyline points="10 9 9 9 8 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </Icon>
);

export const BellIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path
      d="M7.5 15.833h5M10 3.75a4.583 4.583 0 014.167 6.25v2.5l1.25 1.667H4.583L5.833 12.5v-2.5A4.583 4.583 0 0110 3.75z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
