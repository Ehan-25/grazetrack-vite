import { loadAppPreferences } from './localStore';

export function initializeTheme() {
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

  function applyTheme() {
    const preference = loadAppPreferences().theme;
    const isDark = preference === 'dark' || (preference === 'system' && systemTheme.matches);
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }

  applyTheme();
  window.addEventListener('gt:preferences-changed', applyTheme);
  window.addEventListener('gt:auth-changed', applyTheme);
  systemTheme.addEventListener('change', applyTheme);
}
