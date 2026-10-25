/**
 * Utility to reliably get the current live application URL.
 * Automatically adapts to the current hostname/domain (preview, production, localhost, custom domain).
 */
export function getAppBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location && window.location.origin) {
    return window.location.origin;
  }
  return '';
}

export const MANIFEST_DESCRIPTION =
  "Application de gestion des emplois du temps, plannings hebdomadaires et affectations AESH, coordonnateurs PIAL et élèves.";
