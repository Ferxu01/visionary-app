/** Imagen de una parte del ojo con los datos que exige su licencia para citarla. */
export interface EyeImage {
  readonly url: string;
  /** Archivo original, para verla en pantalla completa. */
  readonly fullUrl: string;
  readonly title: string;
  readonly author: string;
  readonly license: string;
  /** `null` si es de dominio público: `license` es entonces una clave de traducción. */
  readonly licenseUrl: string | null;
  /** Página del archivo en Wikimedia Commons. */
  readonly sourceUrl: string;
}

/** El título y la página de origen salen del nombre de archivo que lleva la propia URL. */
function image(url: string, author: string, license: string, licenseUrl: string | null): EyeImage {
  const segments = url.split('/');
  const file = segments[segments.length - (url.includes('/thumb/') ? 2 : 1)];
  // La miniatura es `.../commons/thumb/a/ab/X/500px-X`; el original, `.../commons/a/ab/X`.
  const fullUrl = url.includes('/thumb/')
    ? url
        .replace('thumb.wikimedia.org', 'upload.wikimedia.org')
        .replace('/commons/thumb/', '/commons/')
        .replace(/\/[^/]+$/, '')
    : url;
  return {
    url,
    fullUrl,
    title: decodeURIComponent(file)
      .replace(/\.\w+$/, '')
      .replaceAll('_', ' '),
    author,
    license,
    licenseUrl,
    sourceUrl: `https://commons.wikimedia.org/wiki/File:${file}`,
  };
}

const HUMAN_EYE_ANTERIOR_VIEW = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Human_eye%2C_anterior_view.jpg/500px-Human_eye%2C_anterior_view.jpg',
  'Rapidreflex',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const EYE_DIAGRAM_NO_CIRCLES_BORDER = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e8/Eye-diagram_no_circles_border.svg/500px-Eye-diagram_no_circles_border.svg.png',
  'Chabacano',
  'CC BY-SA 3.0',
  'https://creativecommons.org/licenses/by-sa/3.0/',
);
const VERTICAL_SECTION_HUMAN_CORNEA_GRAY871 = image(
  'https://upload.wikimedia.org/wikipedia/commons/f/fc/Vertical_section_human_cornea-Gray871.png',
  'Henry Vandyke Carter, Gray’s Anatomy (1918)',
  'PUBLIC_DOMAIN',
  null,
);
const HUMAN_CORNEA_WITH_ABRASION_HIGHLIGHTED_BY_FLUORESCEIN = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Human_cornea_with_abrasion_highlighted_by_fluorescein_staining.jpg/500px-Human_cornea_with_abrasion_highlighted_by_fluorescein_staining.jpg',
  'James Heilman, MD',
  'CC BY-SA 3.0',
  'https://creativecommons.org/licenses/by-sa/3.0/',
);
const HAZEL_EYES_IRIS_CLOSEUP_CAUCASIAN_MALE_AGE = image(
  'https://upload.wikimedia.org/wikipedia/commons/a/ad/Hazel_Eyes_Iris_closeup%2C_Caucasian_male%2C_age_23.jpg',
  'Stephenbalaban',
  'CC BY-SA 3.0',
  'https://creativecommons.org/licenses/by-sa/3.0/',
);
const IRIS_CLOSEUP = image(
  'https://upload.wikimedia.org/wikipedia/commons/b/b1/Iris_closeup.jpg',
  'Nico0891',
  'CC BY-SA 3.0',
  'https://creativecommons.org/licenses/by-sa/3.0/',
);
const HUMAN_EYE_WITH_LARGE_PUPIL = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Human_eye_with_large_pupil.jpg/500px-Human_eye_with_large_pupil.jpg',
  'Rapidreflex',
  'CC BY 4.0',
  'https://creativecommons.org/licenses/by/4.0/',
);
const HUMAN_EYE_IN_BRIGHT_LIGHT = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Human_eye_in_bright_light.jpg/500px-Human_eye_in_bright_light.jpg',
  'Rapidreflex',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const ANTERIOR_CAPSULAR_OPACIFICATION = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/72/Anterior_capsular_opacification.jpg/500px-Anterior_capsular_opacification.jpg',
  'Rakesh Ahuja, MD',
  'CC BY-SA 2.5',
  'https://creativecommons.org/licenses/by-sa/2.5/',
);
const CATARACT_BEFORE_AFTER_CATARACT_SURGERY = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Cataract_Before_%26_After_Cataract_Surgery.png/500px-Cataract_Before_%26_After_Cataract_Surgery.png',
  'wpotthoff',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const SCHEMATIC_DIAGRAM_OF_THE_EYE_RETINA_RETINAL = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Schematic_diagram_of_the_eye%2C_retina%2C_retinal_cell_layers%2C_and_neurotransmitters_found_in_the_different_cells.png/500px-Schematic_diagram_of_the_eye%2C_retina%2C_retinal_cell_layers%2C_and_neurotransmitters_found_in_the_different_cells.png',
  'Boff J.M. et al.',
  'CC BY 4.0',
  'https://creativecommons.org/licenses/by/4.0/',
);
const SCHEMATIC_DIAGRAM_OF_THE_EYE_AND_RETINA = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Schematic_diagram_of_the_eye_and_retina.svg/500px-Schematic_diagram_of_the_eye_and_retina.svg.png',
  'Bfazek',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const EYE_SCLERA = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Eye_sclera.png/500px-Eye_sclera.png',
  'School Science Shed',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const SCLERITIS = image(
  'https://upload.wikimedia.org/wikipedia/commons/4/43/Scleritis.png',
  'Kribz',
  'CC BY-SA 3.0',
  'https://creativecommons.org/licenses/by-sa/3.0/',
);
const BLAUSEN_0390_EYEANATOMY_SECTIONAL = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5d/Blausen_0390_EyeAnatomy_Sectional.png/500px-Blausen_0390_EyeAnatomy_Sectional.png',
  'Blausen.com staff (2014), “Medical gallery of Blausen Medical 2014”, WikiJournal of Medicine 1 (2), DOI 10.15347/wjm/2014.010',
  'CC BY 3.0',
  'https://creativecommons.org/licenses/by/3.0/',
);
const SCHEMATIC_DIAGRAM_OF_ANTERIOR_SEGMENT_HUMAN_EYE = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Schematic_diagram_of_anterior_segment_human_eye.svg/500px-Schematic_diagram_of_anterior_segment_human_eye.svg.png',
  'Jmarchn',
  'CC BY-SA 3.0',
  'https://creativecommons.org/licenses/by-sa/3.0/',
);
const FUNDUS_PHOTO_RETINA_OD = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Fundus_photo_Retina_OD.jpg/500px-Fundus_photo_Retina_OD.jpg',
  'Ktkvtsh',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const FUNDUS_PHOTOGRAPH_NORMAL_RETINA_EDA06 = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Fundus_photograph-normal_retina_EDA06.JPG/500px-Fundus_photograph-normal_retina_EDA06.JPG',
  'National Eye Institute (NIH)',
  'PUBLIC_DOMAIN',
  null,
);
const EYE_TUNICS_COLORED = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Eye_tunics_colored.png/500px-Eye_tunics_colored.png',
  'RWhitwam',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const COW_EYE_DISSECTION_5 = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/Cow_eye_dissection-5.png/500px-Cow_eye_dissection-5.png',
  'RWhitwam',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const FUNDUS_PHOTOGRAPH_RETINA_OS = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Fundus_photograph_Retina_OS.jpg/500px-Fundus_photograph_Retina_OS.jpg',
  'Ktkvtsh',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const OCULAR_OCT_OS_IR30_OVERLAY = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Ocular_OCT_OS_IR30_overlay.jpg/500px-Ocular_OCT_OS_IR30_overlay.jpg',
  'Ktkvtsh',
  'CC BY-SA 4.0',
  'https://creativecommons.org/licenses/by-sa/4.0/',
);
const FUNDUS_OF_EYE_NORMAL = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Fundus_of_eye_normal.jpg/500px-Fundus_of_eye_normal.jpg',
  'ignis',
  'CC BY-SA 3.0',
  'https://creativecommons.org/licenses/by-sa/3.0/',
);
const OPA1_OPTIC_DISC_ATROPHY = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/OPA1_optic_disc_atrophy.png/500px-OPA1_optic_disc_atrophy.png',
  'Nochez Y., Arsene S., Gueguen N. et al.',
  'CC BY 3.0',
  'https://creativecommons.org/licenses/by/3.0/',
);
const SIMULATED_FLOATERS = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Simulated_floaters.jpg/500px-Simulated_floaters.jpg',
  'Belbury',
  'CC BY 4.0',
  'https://creativecommons.org/licenses/by/4.0/',
);
const VITREOUS_FLOATERS = image(
  'https://upload.wikimedia.org/wikipedia/commons/3/37/Vitreous_Floaters.jpg',
  'Jonathan Trobe, M.D., University of Michigan Kellogg Eye Center',
  'CC BY 3.0',
  'https://creativecommons.org/licenses/by/3.0/',
);
const FLOW_OF_AQUEOUS_HUMOUR_EYE_EDA02 = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3f/Flow_of_aqueous_humour_eye_EDA02.JPG/500px-Flow_of_aqueous_humour_eye_EDA02.JPG',
  'National Eye Institute (NIH)',
  'PUBLIC_DOMAIN',
  null,
);
const EYE_IN_CROSS_SECTION = image(
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Eye_in_cross-section.svg/500px-Eye_in_cross-section.svg.png',
  'MesserWoland',
  'CC BY-SA 3.0',
  'https://creativecommons.org/licenses/by-sa/3.0/',
);

/**
 * Imágenes de PRUEBA de Wikimedia Commons (enlaces externos). Al cambiar una hay que cambiar
 * también su autor y licencia, tal como figuren en la página del archivo.
 */
export const EYE_IMAGES: Readonly<Record<string, readonly EyeImage[]>> = {
  ojo: [HUMAN_EYE_ANTERIOR_VIEW, EYE_DIAGRAM_NO_CIRCLES_BORDER],
  cornea: [
    VERTICAL_SECTION_HUMAN_CORNEA_GRAY871,
    HUMAN_CORNEA_WITH_ABRASION_HIGHLIGHTED_BY_FLUORESCEIN,
  ],
  iris: [HAZEL_EYES_IRIS_CLOSEUP_CAUCASIAN_MALE_AGE, IRIS_CLOSEUP],
  pupila: [HUMAN_EYE_WITH_LARGE_PUPIL, HUMAN_EYE_IN_BRIGHT_LIGHT],
  cristalino: [ANTERIOR_CAPSULAR_OPACIFICATION, CATARACT_BEFORE_AFTER_CATARACT_SURGERY],
  epiteliopigmentario: [
    SCHEMATIC_DIAGRAM_OF_THE_EYE_RETINA_RETINAL,
    SCHEMATIC_DIAGRAM_OF_THE_EYE_AND_RETINA,
  ],
  esclera: [EYE_SCLERA, SCLERITIS],
  cuerpociliar: [
    BLAUSEN_0390_EYEANATOMY_SECTIONAL,
    SCHEMATIC_DIAGRAM_OF_ANTERIOR_SEGMENT_HUMAN_EYE,
  ],
  fibraszonulares: [SCHEMATIC_DIAGRAM_OF_ANTERIOR_SEGMENT_HUMAN_EYE, EYE_DIAGRAM_NO_CIRCLES_BORDER],
  retina: [FUNDUS_PHOTO_RETINA_OD, FUNDUS_PHOTOGRAPH_NORMAL_RETINA_EDA06],
  coroides: [EYE_TUNICS_COLORED, COW_EYE_DISSECTION_5],
  fovea: [FUNDUS_PHOTOGRAPH_RETINA_OS, OCULAR_OCT_OS_IR30_OVERLAY],
  nerviooptico: [FUNDUS_OF_EYE_NORMAL, OPA1_OPTIC_DISC_ATROPHY],
  humorvitreo: [SIMULATED_FLOATERS, VITREOUS_FLOATERS],
  humoracuoso: [FLOW_OF_AQUEOUS_HUMOUR_EYE_EDA02, EYE_IN_CROSS_SECTION],
};
