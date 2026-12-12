import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import {
  CLICK_TOLERANCE_PX,
  eyePartLabelKey,
  type EyePart,
  isEyePart,
  type ModelType,
  SELECTABLE_EYE_PARTS,
} from '@core/three-engine/three-engine.model';
import { injectModel } from '@core/three-viewer/inject-model';
import { ModelSceneComponent } from '@core/three-viewer/model-scene.component';
import {
  arrangeParts,
  CAMERA_FOV,
  type CameraCommand,
  findPart,
  meshesOf,
  orbitView,
} from '@core/three-viewer/model.util';
import { TranslocoPipe } from '@jsverse/transloco';
import { type NgtThreeEvent } from 'angular-three';
import { NgtCanvas, NgtCanvasContent } from 'angular-three/dom';
import { IconComponent } from '../icon/icon.component';
import { getPartCandidates, type PartCandidate, pickVisiblePart } from './model-part-picker.util';

interface PickerView {
  /** Giro de la cámara (grados) alrededor del eje vertical respecto a la vista frontal. */
  azimuth: number;
  /** Distancia relativa a la vista ajustada al modelo. */
  distance: number;
}

/**
 * Vista con las piezas unidas. El corte sagital se mira de lado, para que la sección
 * con todas las capas quede a la vista; además se acerca la cámara porque el visor
 * de las preguntas es más pequeño que el principal.
 */
const ASSEMBLED_VIEW: Record<ModelType, PickerView> = {
  'Sin Corte': { azimuth: 0, distance: 0.65 },
  Sagital: { azimuth: 90, distance: 0.65 },
  Frontal: { azimuth: 0, distance: 0.65 },
};

/** Con las piezas separadas se mira de frente: las piezas se desplazan a los lados. */
const EXPLODED_VIEW: PickerView = { azimuth: 0, distance: 0.9 };

interface HoverHint {
  labelKey: string;
  x: number;
  y: number;
}

/**
 * Visor 3D reducido para responder preguntas de selección: el alumno pulsa una
 * parte del modelo y el componente emite su identificador. Si en el punto pulsado
 * hay varias piezas superpuestas, permite cambiar entre ellas.
 *
 * Los nombres de las estructuras (al pasar el ratón, en la respuesta elegida, en las
 * piezas superpuestas y en la lista alternativa) solo se muestran con `showPartNames`:
 * en una pregunta de identificar una estructura, revelarían la respuesta.
 *
 * Se crea una instancia por pregunta, con su propia copia del modelo.
 */
@Component({
  selector: 'app-model-part-picker',
  templateUrl: './model-part-picker.component.html',
  imports: [TranslocoPipe, IconComponent, NgtCanvas, NgtCanvasContent, ModelSceneComponent],
})
export class ModelPartPickerComponent {
  readonly modelType = input.required<ModelType>();
  readonly selectedPart = input<string | null>(null);
  readonly disabled = input(false);
  readonly showPartNames = input(false);
  /** Id del control para asociarlo a su enunciado (`aria-describedby`). */
  readonly describedBy = input<string | null>(null);

  readonly partSelected = output<EyePart>();

  protected readonly viewer = injectModel(() => this.modelType());
  protected readonly cameraOptions = { fov: CAMERA_FOV };
  protected readonly isUnsupported = signal(!document.createElement('canvas').getContext('webgl2'));
  protected readonly isExploded = signal(false);
  /** Cambia al restablecer la vista: devuelve las piezas a su sitio. */
  private readonly resetCount = signal(0);
  protected readonly command = signal<CameraCommand | null>(null);
  /** Piezas superpuestas en el último punto pulsado (solo si hay más de una). */
  protected readonly candidates = signal<readonly PartCandidate[]>([]);
  protected readonly hoverHint = signal<HoverHint | null>(null);

  protected readonly view = computed(() => this.viewFor(ASSEMBLED_VIEW[this.modelType()]));
  /** Mallas resaltadas: siguen a la respuesta (también al volver a la pregunta). */
  protected readonly selection = computed(() => {
    const model = this.viewer.model();
    const part = this.selectedPart();
    return meshesOf(model && part ? findPart(model, part) : null);
  });
  protected readonly selectableParts = computed(() => SELECTABLE_EYE_PARTS[this.modelType()]);
  protected readonly selectedLabelKey = computed(() => {
    const part = this.selectedPart();
    return part ? eyePartLabelKey(part) : null;
  });
  protected readonly eyePartLabelKey = eyePartLabelKey;
  /** Posición (desde 1) de la pieza elegida entre las superpuestas. */
  protected readonly candidatePosition = computed(
    () => this.candidates().findIndex(({ part }) => part === this.selectedPart()) + 1,
  );

  constructor() {
    effect(() => {
      const model = this.viewer.model();
      const exploded = this.isExploded();
      this.resetCount();
      if (model) arrangeParts(model, untracked(this.viewer.offsets), exploded);
    });
  }

  protected onPicked(event: NgtThreeEvent<MouseEvent>): void {
    event.stopPropagation();
    this.hoverHint.set(null);
    // Si se ha girado el modelo, no se ha seleccionado.
    if (this.disabled() || event.delta > CLICK_TOLERANCE_PX) return;

    const candidates = getPartCandidates(event.intersections, this.selectableParts());
    const part = pickVisiblePart(candidates);
    // Clic en una pieza no evaluable: se mantiene la respuesta previa.
    if (!part) return;

    this.candidates.set(candidates.length > 1 ? candidates : []);
    this.partSelected.emit(part);
  }

  /**
   * Con ratón, detecta si el cursor está sobre una pieza seleccionable (cambia el
   * cursor) y, si se permiten los nombres, muestra el de la pieza junto a él.
   */
  protected onPointed(event: NgtThreeEvent<PointerEvent> | null): void {
    const pointer = event?.nativeEvent;
    if (!event || pointer?.pointerType !== 'mouse' || pointer.buttons || this.disabled()) {
      this.hoverHint.set(null);
      return;
    }
    const part = pickVisiblePart(getPartCandidates(event.intersections, this.selectableParts()));
    this.hoverHint.set(
      part ? { labelKey: eyePartLabelKey(part), x: pointer.offsetX, y: pointer.offsetY } : null,
    );
  }

  protected onPointerLeave(): void {
    this.hoverHint.set(null);
  }

  protected chooseCandidate(part: EyePart): void {
    if (!this.disabled()) this.partSelected.emit(part);
  }

  /** Sin nombres: pasa a la siguiente pieza superpuesta en el punto pulsado. */
  protected selectNextCandidate(): void {
    const candidates = this.candidates();
    if (this.disabled() || !candidates.length) return;
    const next = candidates[this.candidatePosition() % candidates.length];
    this.partSelected.emit(next.part);
  }

  protected onListChange(event: Event): void {
    const value: unknown = (event.target as HTMLSelectElement).value;
    if (isEyePart(value)) this.partSelected.emit(value);
  }

  protected toggleExplosion(): void {
    this.isExploded.update((exploded) => !exploded);
    const view = this.viewFor(this.isExploded() ? EXPLODED_VIEW : ASSEMBLED_VIEW[this.modelType()]);
    if (view) this.command.set({ type: 'view', view });
    this.candidates.set([]); // Las piezas cambian de sitio: la lista anterior ya no aplica.
  }

  protected resetView(): void {
    this.isExploded.set(false);
    this.resetCount.update((count) => count + 1);
    this.command.set({ type: 'reset' });
    this.candidates.set([]);
  }

  private viewFor({ azimuth, distance }: PickerView) {
    const fit = this.viewer.fit();
    return fit ? orbitView(fit, azimuth, distance) : null;
  }
}
