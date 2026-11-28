import { EDITOR_LIMITS } from './constants.ts';
import { validateDimensions } from './validation.ts';
import type { ValidationResult } from './validation.ts';

/**
 * Convertit une cible de export en multiplicateur Fabric.
 * Sans cible explicite, le multiplicateur fourni par l'interface reste utilisé.
 * Les dimensions cibles doivent conserver le ratio du canvas et rester dans les limites.
 */
export function resolveExportMultiplier(options: {
  multiplier: number;
  width?: number;
  height?: number;
  canvasWidth: number;
  canvasHeight: number;
}): ValidationResult<number> {
  const { multiplier, width, height, canvasWidth, canvasHeight } = options;
  if (width === undefined && height === undefined) {
    if (!Number.isFinite(multiplier) || multiplier < 0.25 || multiplier > 4) {
      return { ok: false, error: 'Résolution d’export invalide.' };
    }
    return { ok: true, value: multiplier };
  }
  if (width === undefined || height === undefined) {
    return { ok: false, error: 'Largeur et hauteur d’export doivent être fournies ensemble.' };
  }
  const dimensions = validateDimensions(width, height);
  if (!dimensions.ok) return dimensions;

  const source = validateDimensions(canvasWidth, canvasHeight);
  if (!source.ok) return source;

  const scaleX = width / canvasWidth;
  const scaleY = height / canvasHeight;
  if (Math.abs(scaleX - scaleY) > 0.001) {
    return { ok: false, error: 'Le format d’export doit conserver le ratio du canvas.' };
  }
  if (scaleX < 0.25 || scaleX > EDITOR_LIMITS.maxZoom) {
    return { ok: false, error: 'Résolution d’export non autorisée.' };
  }
  return { ok: true, value: scaleX };
}
