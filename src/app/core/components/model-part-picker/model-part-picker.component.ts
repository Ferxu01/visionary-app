import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { EngineService } from '@core/three-engine/engine.service';
import { SelectionService } from '@core/three-engine/selection.service';
import {
  eyePartLabelKey,
  type EyePart,
  isEyePart,
  MODEL_PATHS,
  type ModelType,
  SELECTABLE_EYE_PARTS,
} from '@core/three-engine/three-engine.model';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconComponent } from '../icon/icon.component';
import { getPartCandidates, type PartCandidate, pickVisiblePart } from './model-part-picker.util';

/** Desplazamiento máximo (px) entre pulsar y soltar para considerar el gesto un clic y no un giro. */
const CLICK_TOLERANCE_PX = 6;

interface PickerView {
  /** Giro de la cámara (grados) alrededor del eje vertical respecto a la vista frontal. */
  azimuth: number;
  /** Distancia relativa a la vista ajustada al cargar el modelo. */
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
 * Se crea una instancia por pregunta: el modelo se carga una sola vez al iniciarse.
 */
@Component({
  selector: 'app-model-part-picker',
  templateUrl: './model-part-picker.component.html',
  imports: [TranslocoPipe, IconComponent],
})
export class ModelPartPickerComponent {
  private readonly engineService = inject(EngineService);
  private readonly selectionService = inject(SelectionService);

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  readonly modelType = input.required<ModelType>();
  readonly selectedPart = input<string | null>(null);
  readonly disabled = input(false);
  readonly showPartNames = input(false);
  /** Id del control para asociarlo a su enunciado (`aria-describedby`). */
  readonly describedBy = input<string | null>(null);

  readonly partSelected = output<EyePart>();

  protected readonly isLoading = signal(true);
  protected readonly isReady = signal(false);
  protected readonly isExploded = signal(false);
  protected readonly canExplode = signal(false);
  /** Piezas superpuestas en el último punto pulsado (solo si hay más de una). */
  protected readonly candidates = signal<readonly PartCandidate[]>([]);
  protected readonly hoverHint = signal<HoverHint | null>(null);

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

  private pointerDown: { x: number; y: number } | null = null;
  private hoverFrame: number | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      this.engineService.init(this.canvasRef().nativeElement);
      this.selectionService.setOutlinePass(this.engineService.getOutlinePass());
      this.engineService.setModelType(this.modelType());
      this.engineService.loadModel(MODEL_PATHS[this.modelType()], () => {
        const view = ASSEMBLED_VIEW[this.modelType()];
        this.engineService.setInitialView(view.azimuth, view.distance);
        this.canExplode.set(this.engineService.hasExplodableParts());
        this.isLoading.set(false);
        this.isReady.set(true);
      });
    });

    destroyRef.onDestroy(() => {
      this.cancelHover();
      this.selectionService.clearSelection();
      this.engineService.dispose();
    });

    // Sincroniza el resaltado del modelo con la respuesta (también al volver a la pregunta).
    effect(() => {
      if (!this.isReady()) return;
      const part = this.selectedPart();
      this.selectionService.setSelectedObject(part ? this.engineService.findPart(part) : null);
    });
  }

  protected onPointerDown(event: PointerEvent): void {
    this.pointerDown = { x: event.clientX, y: event.clientY };
    this.cancelHover();
  }

  protected onCanvasClick(event: MouseEvent): void {
    const start = this.pointerDown;
    this.pointerDown = null;
    this.hoverHint.set(null);
    if (this.disabled() || !this.isReady()) return;

    const moved = start ? Math.hypot(event.clientX - start.x, event.clientY - start.y) : 0;
    if (moved > CLICK_TOLERANCE_PX) return; // Ha girado el modelo, no ha seleccionado.

    const candidates = this.candidatesAt(event);
    const part = pickVisiblePart(candidates);
    // Clic en el fondo o en una pieza no evaluable: se mantiene la respuesta previa.
    if (!part) return;

    this.candidates.set(candidates.length > 1 ? candidates : []);
    this.partSelected.emit(part);
  }

  /**
   * Con ratón, detecta si el cursor está sobre una pieza seleccionable (cambia el
   * cursor) y, si se permiten los nombres, muestra el de la pieza junto a él.
   */
  protected onPointerMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || event.buttons !== 0 || this.disabled()) {
      this.hoverHint.set(null);
      return;
    }
    if (!this.isReady() || this.hoverFrame !== null) return;

    const { clientX, clientY, offsetX, offsetY } = event;
    this.hoverFrame = requestAnimationFrame(() => {
      this.hoverFrame = null;
      const part = pickVisiblePart(this.candidatesAt({ clientX, clientY } as MouseEvent));
      this.hoverHint.set(part ? { labelKey: eyePartLabelKey(part), x: offsetX, y: offsetY } : null);
    });
  }

  protected onPointerLeave(): void {
    this.cancelHover();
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
    const exploded = this.engineService.toggleExplosion();
    const view = exploded ? EXPLODED_VIEW : ASSEMBLED_VIEW[this.modelType()];
    this.engineService.animateCameraToView(view.azimuth, view.distance);
    this.isExploded.set(exploded);
    this.candidates.set([]); // Las piezas cambian de sitio: la lista anterior ya no aplica.
  }

  protected resetView(): void {
    this.engineService.resetModel();
    this.isExploded.set(false);
    this.candidates.set([]);
  }

  private cancelHover(): void {
    if (this.hoverFrame !== null) cancelAnimationFrame(this.hoverFrame);
    this.hoverFrame = null;
    this.hoverHint.set(null);
  }

  private candidatesAt(event: MouseEvent): PartCandidate[] {
    const model = this.engineService.getCurrentModel();
    if (!model) return [];
    const intersections = this.selectionService.intersect(
      event,
      this.engineService.getCamera(),
      model,
      this.engineService.getDomElement(),
    );
    return getPartCandidates(intersections, this.selectableParts());
  }
}
