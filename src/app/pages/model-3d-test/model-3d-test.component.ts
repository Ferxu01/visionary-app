import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  resource,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { IconComponent } from '@core/components/icon/icon.component';
import { InstructionDetailModalComponent } from '@core/components/instruction-detail-modal/instruction-detail-modal.component';
import { KeyboardIndicatorComponent } from '@core/components/keyboard-indicator/keyboard-indicator.component';
import { KeyboardIndicatorService } from '@core/components/keyboard-indicator/keyboard-indicator.service';
import { ModelInfoModalComponent } from '@core/components/model-info-modal/model-info-modal.component';
import {
  getPartCandidates,
  pickVisiblePart,
  resolvePart,
} from '@core/components/model-part-picker/model-part-picker.util';
import { FocusPartCommand } from '@core/three-engine/commands/focus-part-command';
import { ToggleMoveModeCommand } from '@core/three-engine/commands/toggle-move-mode-command';
import { DragManagerService } from '@core/three-engine/drag-manager.service';
import { EngineService } from '@core/three-engine/engine.service';
import { InputManagerService } from '@core/three-engine/input-manager.service';
import { SelectionService } from '@core/three-engine/selection.service';
import {
  ANIMATION_EASE,
  CLICK_TOLERANCE_PX,
  EXPLOSION_CONFIGS,
  type EyePart,
  eyePartLabelKey,
  MODEL_TYPE_LABEL_KEYS,
  MODEL_TYPES,
  type ModelType,
  normalizePartName,
  SELECTABLE_EYE_PARTS,
} from '@core/three-engine/three-engine.model';
import { TranslocoPipe } from '@jsverse/transloco';
import gsap from 'gsap';
import * as THREE from 'three';
import { attachHoverOutline, type HoverOutline } from './hover-outline';
import {
  computeDistanceLimits,
  type DistanceLimits,
  isPartShown,
  toggleInSet,
  ZOOM_STEP,
  zoomDistance,
} from './model-3d-test.util';

const ZOOM_DURATION = 0.4;
const DESKTOP_QUERY = '(min-width: 768px)';

/**
 * Versión de pruebas del visor 3D con panel lateral, despiece, lista de
 * piezas (aislar/ocultar), nombre junto al puntero y resaltado al pasar el puntero.
 *
 * Los servicios del motor se proveen aquí y no en la raíz: así esta página tiene
 * su propia escena, selección, atajos e indicador, y se liberan al salir sin
 * tocar el estado del visor principal.
 */
@Component({
  selector: 'app-3d-model-test',
  templateUrl: './model-3d-test.component.html',
  host: { class: 'viewer viewer-lab' },
  providers: [
    EngineService,
    SelectionService,
    DragManagerService,
    InputManagerService,
    KeyboardIndicatorService,
  ],
  imports: [
    TranslocoPipe,
    ModelInfoModalComponent,
    IconComponent,
    KeyboardIndicatorComponent,
    InstructionDetailModalComponent,
  ],
})
export class Model3dTestComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly engineService = inject(EngineService);
  private readonly selectionService = inject(SelectionService);
  private readonly inputManager = inject(InputManagerService);
  private readonly dragManagerService = inject(DragManagerService);
  private readonly indicatorService = inject(KeyboardIndicatorService);

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  private readonly focusCommand = new FocusPartCommand(
    this.selectionService,
    this.engineService,
    this.indicatorService,
  );
  private readonly moveCommand = new ToggleMoveModeCommand(
    this.dragManagerService,
    this.indicatorService,
  );

  private pointerDown: { x: number; y: number } | null = null;
  private hoverFrame: number | null = null;
  private hoverOutline: HoverOutline | null = null;
  private distanceLimits: DistanceLimits | null = null;
  /** Visibilidad de cada malla tal como viene en el modelo. */
  private readonly originalVisibility = new WeakMap<THREE.Object3D, boolean>();

  protected readonly cuts = MODEL_TYPES.map((id) => ({
    id,
    labelKey: id === 'Sin Corte' ? 'VIEWER_LAB_CUT_WHOLE' : MODEL_TYPE_LABEL_KEYS[id],
  }));

  // --- Estado de partida ---

  protected readonly selectedCut = signal<ModelType>('Sin Corte');
  private readonly resetCount = signal(0);
  /** Cambia con el corte y con «restablecer»: el estado de la vista vuelve a su valor inicial. */
  private readonly view = computed(() => ({ cut: this.selectedCut(), reset: this.resetCount() }));

  // --- Carga del modelo ---

  private readonly isEngineReady = signal(false);
  protected readonly isUnsupported = signal(false);
  private readonly cutModel = resource({
    params: () => (this.isEngineReady() ? this.selectedCut() : undefined),
    loader: ({ params, abortSignal }) => this.loadCut(params, abortSignal),
  });
  private readonly loadedModel = computed(() =>
    this.cutModel.hasValue() ? this.cutModel.value() : null,
  );
  /** Porcentaje descargado; `null` si el servidor no indica el tamaño. */
  protected readonly loadProgress = signal<number | null>(null);
  protected readonly hasLoadError = computed(() => this.cutModel.status() === 'error');
  protected readonly isReady = computed(() => this.loadedModel() !== null);
  protected readonly isLoading = computed(
    () => !this.isUnsupported() && !this.hasLoadError() && !this.isReady(),
  );

  /** En móvil el panel nace plegado como hoja inferior. */
  protected readonly isPanelCollapsed = signal(
    typeof window.matchMedia === 'function' && !window.matchMedia(DESKTOP_QUERY).matches,
  );

  // --- Estado derivado del modelo ---

  protected readonly parts = computed(() => {
    if (!this.loadedModel()) return [];
    return SELECTABLE_EYE_PARTS[this.selectedCut()]
      .filter((id) => this.engineService.findPart(id))
      .map((id) => ({ id, labelKey: eyePartLabelKey(id) }));
  });
  private readonly partIds = computed(() => this.parts().map((part) => part.id));
  /** Mientras carga otro corte conserva el valor, para que el panel no salte. */
  protected readonly canExplode = linkedSignal<THREE.Object3D | null, boolean>({
    source: this.loadedModel,
    computation: (model, previous) =>
      model ? this.engineService.hasExplodableParts() : (previous?.value ?? false),
  });

  // --- Selección y estado de la vista ---

  private readonly selectedObject = toSignal(this.selectionService.selectedObject$, {
    initialValue: null,
  });
  /** Id de la pieza tal como lo recibe la ficha. */
  protected readonly selectedPartId = computed(
    () => this.selectedObject()?.name.toLowerCase().trim() ?? null,
  );
  protected readonly selectedPart = computed(() => {
    const id = this.selectedPartId();
    return id ? normalizePartName(id) : null;
  });
  protected readonly hoveredPart = linkedSignal<unknown, EyePart | null>({
    source: this.view,
    computation: () => null,
  });
  protected readonly hiddenParts = linkedSignal<unknown, ReadonlySet<string>>({
    source: this.view,
    computation: () => new Set(),
  });
  protected readonly isolatedPart = linkedSignal<unknown, EyePart | null>({
    source: this.view,
    computation: () => null,
  });
  protected readonly isDivided = linkedSignal({ source: this.view, computation: () => false });
  protected readonly hasVisibilityChanges = computed(
    () => this.hiddenParts().size > 0 || this.isolatedPart() !== null,
  );

  /** Posición del puntero sobre el canvas; `null` si la pieza se señala desde la lista. */
  private readonly pointer = signal<{ x: number; y: number } | null>(null);
  /** Nombre de la pieza señalada en el modelo, junto al puntero. */
  protected readonly pointerLabel = computed(() => {
    const point = this.pointer();
    const part = this.hoveredPart();
    return point && part ? { ...point, labelKey: eyePartLabelKey(part) } : null;
  });
  /** En esta página arrastrar sobre una pieza gira la cámara, no la pieza. */
  protected readonly instructionOverrides = { ROTATE: 'VIEWER_LAB_ROTATE_DESCRIPTION' };

  protected readonly isFocused = this.engineService.isFocused;
  protected readonly isMoveMode = this.dragManagerService.moveMode;

  constructor() {
    afterNextRender(() => this.initViewer());

    effect(() => this.applyVisibility());
    effect(() => this.applyHoverOutline());
    effect(() => this.applyExplosion());
  }

  protected isShown(partId: string): boolean {
    return isPartShown(partId, this.hiddenParts(), this.isolatedPart());
  }

  // --- Canvas ---

  protected onPointerDown(event: PointerEvent): void {
    this.pointerDown = { x: event.clientX, y: event.clientY };
    this.pointer.set(null);
  }

  protected onCanvasClick(event: MouseEvent): void {
    const start = this.pointerDown;
    this.pointerDown = null;
    // Si se ha arrastrado (girar la cámara o mover una pieza) no cambia la selección.
    const moved = start ? Math.hypot(event.clientX - start.x, event.clientY - start.y) : 0;
    if (moved > CLICK_TOLERANCE_PX) return;

    this.selectPart(this.pickPart(event));
  }

  protected onCanvasDoubleClick(event: MouseEvent): void {
    const part = this.pickPart(event);
    if (!part) return;
    this.selectPart(part);
    this.focusCommand.execute();
  }

  protected onCanvasPointerMove(event: PointerEvent): void {
    // Mientras se arrastra (girar, mover o rotar una pieza) no se recalcula el hover.
    if (event.buttons !== 0 || this.hoverFrame !== null) return;
    this.hoverFrame = requestAnimationFrame(() => {
      this.hoverFrame = null;
      const rect = this.canvasRef().nativeElement.getBoundingClientRect();
      this.pointer.set({ x: event.clientX - rect.left, y: event.clientY - rect.top });
      this.hoveredPart.set(this.pickPart(event));
    });
  }

  protected onCanvasPointerLeave(): void {
    this.cancelHoverFrame();
    this.hoveredPart.set(null);
  }

  // --- Panel ---

  protected onTogglePanel(): void {
    this.isPanelCollapsed.update((collapsed) => !collapsed);
  }

  protected onCutChange(cut: ModelType): void {
    if (cut === this.selectedCut()) {
      if (this.hasLoadError()) this.reloadModel();
      return;
    }
    this.selectionService.clearSelection();
    this.resetModes();
    this.selectedCut.set(cut);
  }

  protected onToggleExplosion(): void {
    this.isDivided.update((divided) => !divided);
  }

  protected onZoomIn(): void {
    this.zoomBy(1 / ZOOM_STEP);
  }

  protected onZoomOut(): void {
    this.zoomBy(ZOOM_STEP);
  }

  protected onReset(): void {
    this.selectionService.clearSelection();
    this.engineService.resetModel();
    this.resetModes();
    this.resetCount.update((count) => count + 1);
  }

  protected onToggleFocus(): void {
    if (!this.isFocused()) {
      this.focusCommand.execute();
      return;
    }
    this.clearFocus();
  }

  protected onToggleMove(): void {
    this.moveCommand.execute();
  }

  /** Atajo Escape. */
  private clearSelectionAndModes(): void {
    this.selectionService.clearSelection();
    this.clearFocus();
    this.resetModes();
    this.hoveredPart.set(null);
  }

  protected onSelectPart(partId: EyePart): void {
    this.selectPart(partId);
  }

  protected onToggleIsolate(partId: EyePart): void {
    this.isolatedPart.update((isolated) => (isolated === partId ? null : partId));
    this.afterVisibilityChange();
  }

  protected onToggleHidden(partId: EyePart): void {
    this.hiddenParts.update((hidden) => toggleInSet(hidden, partId));
    this.afterVisibilityChange();
  }

  protected onShowAll(): void {
    this.hiddenParts.set(new Set());
    this.isolatedPart.set(null);
  }

  protected onPartHover(partId: EyePart | null): void {
    this.pointer.set(null);
    this.hoveredPart.set(partId && this.isShown(partId) ? partId : null);
  }

  protected onModalClosed(): void {
    this.selectionService.clearSelection();
  }

  /** Reintenta la carga del corte elegido. */
  protected reloadModel(): void {
    this.cutModel.reload();
  }

  // --- Inicio y carga ---

  private initViewer(): void {
    const canvas = this.canvasRef().nativeElement;
    try {
      this.engineService.init(canvas);
    } catch (error) {
      console.error('No se ha podido iniciar el visor 3D:', error);
      this.isUnsupported.set(true);
      return;
    }

    this.dragManagerService.rotateOnDrag = false;
    this.selectionService.setOutlinePass(this.engineService.getOutlinePass());
    this.hoverOutline = attachHoverOutline(
      this.engineService.getOutlinePass(),
      this.engineService.getScene(),
      this.engineService.getCamera(),
      new THREE.Vector2(canvas.width, canvas.height),
    );
    this.destroyRef.onDestroy(() => {
      this.cancelHoverFrame();
      this.hoverOutline?.detach();
      this.hoverOutline = null;
    });

    this.dragManagerService.init(this.engineService.getDomElement());
    this.initKeyBindings();
    this.isEngineReady.set(true);
  }

  /** El motor descarta las cargas superadas sin avisar: la promesa se rechaza al abortar. */
  private loadCut(cut: ModelType, abortSignal: AbortSignal): Promise<THREE.Object3D> {
    this.loadProgress.set(null);
    return new Promise((resolve, reject) => {
      abortSignal.addEventListener('abort', () => reject(new Error('Carga descartada')), {
        once: true,
      });
      this.engineService.loadModel(
        cut,
        (model) => {
          model.traverse((child) => this.originalVisibility.set(child, child.visible));
          this.limitCameraDistance(cut, model);
          resolve(model);
        },
        () => reject(new Error('No se ha podido cargar el modelo')),
        (percent) => this.loadProgress.set(percent),
      );
    });
  }

  /** Acota el zoom de OrbitControls al tamaño del modelo. */
  private limitCameraDistance(cut: ModelType, model: THREE.Object3D): void {
    const controls = this.engineService.getControls();
    const camera = this.engineService.getCamera();
    const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
    const offsets = Object.values(EXPLOSION_CONFIGS[cut] ?? {});
    const maxOffset = Math.max(0, ...offsets.map((offset) => offset.length()));
    const limits = computeDistanceLimits(
      sphere.radius,
      camera.position.distanceTo(controls.target),
      maxOffset,
    );
    controls.minDistance = limits.min;
    controls.maxDistance = limits.max;
    this.distanceLimits = limits;
  }

  // --- Selección y hover ---

  /** Pieza listada bajo el puntero, ignorando las ocultas y las transparentes que tapan otras. */
  private pickPart(event: MouseEvent): EyePart | null {
    const model = this.engineService.getCurrentModel();
    if (!model || !this.isReady()) return null;

    const intersections = this.selectionService.intersect(
      event,
      this.engineService.getCamera(),
      model,
      this.engineService.getDomElement(),
    );
    return pickVisiblePart(getPartCandidates(intersections, this.partIds()));
  }

  private selectPart(partId: EyePart | null): void {
    if (partId && !this.isShown(partId)) return;
    this.selectionService.setSelectedObject(partId ? this.engineService.findPart(partId) : null);
  }

  /** Efecto: la visibilidad de cada malla sigue al estado oculto/aislado de su pieza. */
  private applyVisibility(): void {
    const model = this.loadedModel();
    const hidden = this.hiddenParts();
    const isolated = this.isolatedPart();
    const partIds = this.partIds();
    if (!model) return;

    // Se decide por malla (su pieza más cercana), así una pieza anidada dentro de
    // otra puede verse aislada aunque su contenedora esté oculta.
    model.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const owner = resolvePart(child, partIds);
      const shown = owner ? isPartShown(owner, hidden, isolated) : isolated === null;
      child.visible = shown && this.originalVisibility.get(child) !== false;
    });
  }

  /** Efecto: contorno de hover en la pieza señalada (en el modelo o en la lista). */
  private applyHoverOutline(): void {
    const hovered = this.hoveredPart();
    const selected = this.selectedPart();
    const model = this.loadedModel();
    if (!this.hoverOutline) return;

    const object =
      model && hovered && hovered !== selected ? this.engineService.findPart(hovered) : null;
    this.hoverOutline.pass.selectedObjects = object ? [object] : [];
  }

  /** Tras ocultar o aislar: lo que ya no se ve deja de estar seleccionado, señalado o enfocado. */
  private afterVisibilityChange(): void {
    const selected = this.selectedPart();
    if (selected && !this.isShown(selected)) {
      this.selectionService.clearSelection();
      this.clearFocus();
      if (this.isMoveMode()) this.resetModes();
    }
    const hovered = this.hoveredPart();
    if (hovered && !this.isShown(hovered)) this.hoveredPart.set(null);
  }

  // --- Despiece y cámara ---

  /** Efecto: las piezas se separan o se montan según `isDivided`. */
  private applyExplosion(): void {
    const divided = this.isDivided();
    if (untracked(this.loadedModel)) this.engineService.setExploded(divided);
  }

  private zoomBy(factor: number): void {
    const limits = this.distanceLimits;
    if (!limits || !this.isReady()) return;

    const camera = this.engineService.getCamera();
    const controls = this.engineService.getControls();
    const offset = camera.position.clone().sub(controls.target);
    const distance = zoomDistance(offset.length(), factor, limits);
    const destination = controls.target.clone().add(offset.setLength(distance));

    gsap.to(camera.position, {
      x: destination.x,
      y: destination.y,
      z: destination.z,
      duration: ZOOM_DURATION,
      ease: ANIMATION_EASE,
      overwrite: true,
    });
  }

  // --- Estado ---

  private clearFocus(): void {
    this.engineService.resetFocus();
    if (this.indicatorService.activeMode()?.key === 'H') this.indicatorService.clearMode();
  }

  private resetModes(): void {
    this.dragManagerService.setMoveMode(false);
    this.indicatorService.clearMode();
  }

  private cancelHoverFrame(): void {
    if (this.hoverFrame !== null) cancelAnimationFrame(this.hoverFrame);
    this.hoverFrame = null;
  }

  private initKeyBindings(): void {
    this.inputManager.registerKeyBinding('h', this.focusCommand);
    this.inputManager.registerKeyBinding('g', this.moveCommand);
    this.inputManager.registerKeyBinding('escape', {
      execute: () => this.clearSelectionAndModes(),
    });

    this.destroyRef.onDestroy(() =>
      (['h', 'g', 'escape'] as const).forEach((key) => this.inputManager.unregisterKeyBinding(key)),
    );
  }
}
