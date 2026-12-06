import type { ReactNode } from 'react';

export type IconName = 'analytics' | 'dashboard' | 'download' | 'edit' | 'groups' | 'info' | 'logout' | 'map' | 'menu' | 'milk' | 'report' | 'rotation' | 'trash';

const icons: Record<IconName, ReactNode> = {
  analytics: <><path d="M4 19V5" /><path d="M4 19h16" /><path d="m7 15 4-4 3 2 5-6" /></>,
  dashboard: <><rect x="3.5" y="3.5" width="7" height="7" rx="1" /><rect x="13.5" y="3.5" width="7" height="5" rx="1" /><rect x="13.5" y="11.5" width="7" height="9" rx="1" /><rect x="3.5" y="13.5" width="7" height="7" rx="1" /></>,
  download: <><path d="M12 3v11" /><path d="m8 10 4 4 4-4" /><path d="M4 17v4h16v-4" /></>,
  edit: <><path d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5z" /><path d="m13.8 6.7 3.5 3.5" /></>,
  groups: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20z" /><path d="M16 5.2a3 3 0 0 1 0 5.6" /><path d="M17 14a4.5 4.5 0 0 1 3.5 4.4V20h-3" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 8h.01" /></>,
  logout: <><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z" /><path d="M9 3v15" /><path d="M15 6v15" /></>,
  menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>,
  milk: <><path d="M9 3h6l1 4 2 2v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V9l2-2z" /><path d="M8 7h8" /><path d="M6 11h12" /><path d="M10 15h4" /></>,
  report: <><path d="M7 3.5h7l4 4V20.5H6a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z" /><path d="M14 3.5v5h5" /><path d="M8.5 12h7" /><path d="M8.5 16h7" /></>,
  rotation: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12" /><path d="M18.4 15a7 7 0 0 1-11.6 2L4 12" /></>,
  trash: <><path d="M4 7h16" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="m6 7 1 14h10l1-14" /><path d="M9 7V4h6v3" /></>,
};

export default function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
    >
      {icons[name]}
    </svg>
  );
}
