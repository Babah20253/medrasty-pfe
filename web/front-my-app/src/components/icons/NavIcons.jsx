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

export const GridIcon = (props) => (
  <Icon {...props}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5.5 3.25C4.25736 3.25 3.25 4.25736 3.25 5.5V8.99998C3.25 10.2426 4.25736 11.25 5.5 11.25H9C10.2426 11.25 11.25 10.2426 11.25 8.99998V5.5C11.25 4.25736 10.2426 3.25 9 3.25H5.5ZM4.75 5.5C4.75 5.08579 5.08579 4.75 5.5 4.75H9C9.41421 4.75 9.75 5.08579 9.75 5.5V8.99998C9.75 9.41419 9.41421 9.74998 9 9.74998H5.5C5.08579 9.74998 4.75 9.41419 4.75 8.99998V5.5ZM5.5 12.75C4.25736 12.75 3.25 13.7574 3.25 15V18.5C3.25 19.7426 4.25736 20.75 5.5 20.75H9C10.2426 20.75 11.25 19.7427 11.25 18.5V15C11.25 13.7574 10.2426 12.75 9 12.75H5.5ZM4.75 15C4.75 14.5858 5.08579 14.25 5.5 14.25H9C9.41421 14.25 9.75 14.5858 9.75 15V18.5C9.75 18.9142 9.41421 19.25 9 19.25H5.5C5.08579 19.25 4.75 18.9142 4.75 18.5V15ZM12.75 5.5C12.75 4.25736 13.7574 3.25 15 3.25H18.5C19.7426 3.25 20.75 4.25736 20.75 5.5V8.99998C20.75 10.2426 19.7426 11.25 18.5 11.25H15C13.7574 11.25 12.75 10.2426 12.75 8.99998V5.5ZM15 4.75C14.5858 4.75 14.25 5.08579 14.25 5.5V8.99998C14.25 9.41419 14.5858 9.74998 15 9.74998H18.5C18.9142 9.74998 19.25 9.41419 19.25 8.99998V5.5C19.25 5.08579 18.9142 4.75 18.5 4.75H15ZM15 12.75C13.7574 12.75 12.75 13.7574 12.75 15V18.5C12.75 19.7426 13.7574 20.75 15 20.75H18.5C19.7426 20.75 20.75 19.7427 20.75 18.5V15C20.75 13.7574 19.7426 12.75 18.5 12.75H15ZM14.25 15C14.25 14.5858 14.5858 14.25 15 14.25H18.5C18.9142 14.25 19.25 14.5858 19.25 15V18.5C19.25 18.9142 18.9142 19.25 18.5 19.25H15C14.5858 19.25 14.25 18.9142 14.25 18.5V15Z"
      fill="currentColor"
    />
  </Icon>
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

export const MenuToggleIcon = ({ open }) =>
  open ? (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.22 7.28a.75.75 0 011.06 0L12 10.94l4.72-4.72a.75.75 0 111.06 1.06L13.06 12l4.72 4.72a.75.75 0 11-1.06 1.06L12 13.06l-4.72 4.72a.75.75 0 11-1.06-1.06L10.94 12 6.22 7.28a.75.75 0 010-1.06z"
        fill="currentColor"
      />
    </svg>
  ) : (
    <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M0.583 1C0.583.586.919.25 1.333.25h13.333c.415 0 .75.336.75.75S14.08 1.75 13.667 1.75H1.333A.75.75 0 010.583 11c0 .414.336.75.75.75h13.334c.414 0 .75-.336.75-.75S14.414 10.25 13.667 10.25H1.333A.75.75 0 01.583 11zm0-5.75A.75.75 0 01.919 5.25h6.667a.75.75 0 010 1.5H1.333a.75.75 0 01-.75-.75V5.25z"
        fill="currentColor"
      />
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
