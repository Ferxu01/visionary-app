import { TestBed } from '@angular/core/testing';
import { SELECTABLE_EYE_PARTS } from '@core/three-engine/three-engine.model';
import en from '../../../../public/i18n/en.json';
import es from '../../../../public/i18n/es.json';
import { EyeInfoService } from './eye-info.service';

describe('EyeInfoService', () => {
  const service = (): EyeInfoService => TestBed.inject(EyeInfoService);

  it('has a translated sheet for every selectable part, in both languages', () => {
    for (const part of Object.values(SELECTABLE_EYE_PARTS).flat()) {
      const info = service().getInfoByPartId(part);
      expect(info, part).not.toBeNull();
      const keys = [
        info!.nameKey,
        info!.descriptionKey,
        ...info!.pathologies.flatMap((p) => [p.nameKey, p.descriptionKey]),
      ];
      for (const key of keys) {
        expect(Object.keys(es), key).toContain(key);
        expect(Object.keys(en), key).toContain(key);
      }
    }
  });

  it('has related images for every selectable part', () => {
    for (const part of Object.values(SELECTABLE_EYE_PARTS).flat()) {
      expect(service().getInfoByPartId(part)?.images.length, part).toBeGreaterThan(0);
    }
  });

  it('credits every image with author, licence and source page', () => {
    for (const part of Object.values(SELECTABLE_EYE_PARTS).flat()) {
      for (const image of service().getInfoByPartId(part)!.images) {
        expect(image.title, image.url).toBeTruthy();
        expect(image.author, image.url).toBeTruthy();
        expect(image.sourceUrl, image.url).toContain('commons.wikimedia.org/wiki/File:');
        if (!image.licenseUrl) expect(Object.keys(es)).toContain(image.license);
      }
    }
  });

  it('treats the mesh primitives of a part as that part', () => {
    expect(service().getInfoByPartId('cristalino_1')?.id).toBe('cristalino');
  });

  it('returns nothing for an unknown part instead of the whole eye', () => {
    expect(service().getInfoByPartId('desconocida')).toBeNull();
  });
});
