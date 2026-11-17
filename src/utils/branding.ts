export const PLATFORM_LOGO = '/branding/arco-256-20261117.png';

// Replace the retired logo while preserving later uploads from Settings.
export function resolvePlatformLogo(url?: string | null): string {
  const value = url?.trim();
  return !value || value === 'https://i.ibb.co/Ldtm51Dt/3bea3c5068ea.png'
    ? PLATFORM_LOGO
    : value;
}
