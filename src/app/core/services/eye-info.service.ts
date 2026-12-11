import { Injectable } from '@angular/core';
import { eyePartLabelKey, normalizePartName } from '@core/three-engine/three-engine.model';
import { EYE_IMAGES, type EyeImage } from './eye-images';

/** Claves de traducción de una patología. */
export interface PathologyInfo {
  readonly nameKey: string;
  readonly descriptionKey: string;
}

export interface EyePartDetail {
  readonly id: string;
  readonly nameKey: string;
  readonly descriptionKey: string;
  readonly pathologies: readonly PathologyInfo[];
  /** Imágenes de prueba relacionadas con la parte. */
  readonly images: readonly EyeImage[];
}

/** Patologías de cada parte. Textos en `public/i18n` (`EYE_INFO_*`, `PATHOLOGY_*`). */
const PATHOLOGIES: Readonly<Record<string, readonly string[]>> = {
  ojo: ['MYOPIA', 'HYPEROPIA'],
  cornea: ['KERATOCONUS', 'KERATITIS'],
  iris: ['IRITIS'],
  pupila: ['ANISOCORIA'],
  cristalino: ['CATARACT', 'PRESBYOPIA'],
  esclera: ['SCLERITIS'],
  coroides: ['CHOROIDITIS'],
  epiteliopigmentario: ['AMD'],
  retina: ['RETINAL_DETACHMENT', 'DIABETIC_RETINOPATHY'],
  fovea: ['MACULAR_HOLE'],
  nerviooptico: ['GLAUCOMA', 'OPTIC_NEURITIS'],
  cuerpociliar: ['CYCLITIS'],
  fibraszonulares: ['LENS_SUBLUXATION'],
  humorvitreo: ['FLOATERS', 'VITREOUS_DETACHMENT'],
  humoracuoso: ['OCULAR_HYPERTENSION'],
};

@Injectable({ providedIn: 'root' })
export class EyeInfoService {
  /**
   * Ficha de una parte del ojo a partir de su identificador o del nombre de la malla
   * (`cristalino_1` es `cristalino`). `null` si no hay ficha de esa parte.
   */
  getInfoByPartId(partId: string | null): EyePartDetail | null {
    if (!partId) return null;
    const id = normalizePartName(partId);
    if (!Object.hasOwn(PATHOLOGIES, id)) return null;
    return {
      id,
      nameKey: eyePartLabelKey(id),
      descriptionKey: `EYE_INFO_${id.toUpperCase()}`,
      pathologies: PATHOLOGIES[id].map((key) => ({
        nameKey: `PATHOLOGY_${key}`,
        descriptionKey: `PATHOLOGY_${key}_DESCRIPTION`,
      })),
      images: EYE_IMAGES[id] ?? [],
    };
  }
}
