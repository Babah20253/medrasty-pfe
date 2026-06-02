import type { RoleId } from '@/lib/roles';

type RoleIconProps = {
  roleId: RoleId;
  className?: string;
};

const baseClass = 'h-5 w-5 text-current';

const RoleIcon = ({ roleId, className = '' }: RoleIconProps) => {
  const mergedClass = `${baseClass} ${className}`.trim();

  switch (roleId) {
    case 'super-admin':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={mergedClass} aria-hidden>
          <path
            d="M12 3 4.5 6v6.2c0 4.2 2.8 8 7.5 8.8 4.7-.8 7.5-4.6 7.5-8.8V6L12 3Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="m9.5 12 1.8 1.8 3.4-3.6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'directeur':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={mergedClass} aria-hidden>
          <path
            d="M4 21h16"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M6 21V8.5a1 1 0 0 1 .7-1L11.8 6a1 1 0 0 1 .4 0l5.1 1.5a1 1 0 0 1 .7 1V21"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 11h.01M14.5 11h.01M9.5 15h.01M14.5 15h.01"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'secretary':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={mergedClass} aria-hidden>
          <rect
            x="6"
            y="4"
            width="12"
            height="16"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="M9 8h6M9 12h6M9 16h4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M10 4.5h4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'supervisor':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={mergedClass} aria-hidden>
          <path
            d="M2.8 12c2-3.6 5.3-5.4 9.2-5.4s7.2 1.8 9.2 5.4c-2 3.6-5.3 5.4-9.2 5.4S4.8 15.6 2.8 12Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case 'teacher':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={mergedClass} aria-hidden>
          <path
            d="M3 10.2 12 6l9 4.2L12 14 3 10.2Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M7 12.2V16c0 1.8 2.2 3.3 5 3.3s5-1.5 5-3.3v-3.8"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21 10.2V15"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'parent':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={mergedClass} aria-hidden>
          <circle cx="8" cy="9" r="2.3" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="16" cy="9" r="2.3" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M4.8 18v-.8c0-2 1.6-3.7 3.7-3.7h.1c2 0 3.7 1.6 3.7 3.7v.8"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M11.8 18v-.8c0-2 1.6-3.7 3.7-3.7h.1c2 0 3.7 1.6 3.7 3.7v.8"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return null;
  }
};

export { RoleIcon };