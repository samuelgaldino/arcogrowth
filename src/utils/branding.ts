export const PLATFORM_LOGO = '/branding/arco-logo-original.png';

// Serve the original A locally while preserving later uploads from Settings.
export function resolvePlatformLogo(url?: string | null): string {
  const value = url?.trim();
  return !value || value === 'https://i.ibb.co/Ldtm51Dt/3bea3c5068ea.png'
    ? PLATFORM_LOGO
    : value;
}
