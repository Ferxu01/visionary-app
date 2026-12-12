import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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

interface ViewerPart {
  readonly id: EyePart;
  readonly labelKey: string;
}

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
  private originalVisibility = new WeakMap<THREE.Object3D, boolean>();

  protected readonly cuts = MODEL_TYPES.map((id) => ({
    id,
    labelKey: id === 'Sin Corte' ? 'VIEWER_LAB_CUT_WHOLE' : MODEL_TYPE_LABEL_KEYS[id],
  }));
  protected readonly selectedCut = signal<ModelType>('Sin Corte');

  protected readonly isLoading = signal(true);
  /** Porcentaje descargado; `null` si el servidor no indica el tamaño. */
  protected readonly loadProgress = signal<number | null>(null);
  protected readonly hasLoadError = signal(false);
  protected readonly isUnsupported = signal(false);
  protected readonly isReady = computed(
    () => !this.isLoading() && !this.hasLoadError() && !this.isUnsupported(),
  );

  /** En móvil el panel nace plegado como hoja inferior. */
  protected readonly isPanelCollapsed = signal(
    typeof window.matchMedia === 'function' && !window.matchMedia(DESKTOP_QUERY).matches,
  );

  protected readonly parts = signal<readonly ViewerPart[]>([]);
  private readonly partIds = computed(() => this.parts().map((part) => part.id));

  /** Id de la pieza tal como lo recibe la ficha. */
  protected readonly selectedPartId = signal<string | null>(null);
  protected readonly selectedPart = computed(() => {
    const id = this.selectedPartId();
    return id ? normalizePartName(id) : null;
  });
  protected readonly hoveredPart = signal<EyePart | null>(null);

  protected readonly hiddenParts = signal<ReadonlySet<string>>(new Set());
  protected readonly isolatedPart = signal<EyePart | null>(null);
  protected readonly hasVisibilityChanges = computed(
    () => this.hiddenParts().size > 0 || this.isolatedPart() !== null,
  );

  protected readonly canExplode = signal(false);
  protected readonly isDivided = signal(false);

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

  /** Aumenta con cada modelo cargado para volver a aplicar la visibilidad. */
  private readonly modelVersion = signal(0);

  constructor() {
    afterNextRender(() => this.initViewer());

    effect(() => this.applyVisibility());
    effect(() => this.applyHoverOutline());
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
    if (cut === this.selectedCut() && !this.hasLoadError()) return;
    this.selectedCut.set(cut);
    this.selectionService.clearSelection();
    this.resetModes();
    this.resetPageState();
    this.loadModel();
  }

  protected onToggleExplosion(): void {
    this.isDivided.set(this.engineService.toggleExplosion());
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
    this.resetPageState();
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

  /** Carga (o reintenta cargar) el modelo del corte elegido. */
  protected loadModel(): void {
    this.isLoading.set(true);
    this.loadProgress.set(null);
    this.hasLoadError.set(false);
    this.parts.set([]);
    this.isDivided.set(false);
    this.engineService.loadModel(
      this.selectedCut(),
      (model) => this.onModelLoaded(model),
      () => {
        this.isLoading.set(false);
        this.hasLoadError.set(true);
      },
      (percent) => this.loadProgress.set(percent),
    );
  }

  // --- Inicio y carga ---

  private initViewer(): void {
    const canvas = this.canvasRef().nativeElement;
    try {
      this.engineService.init(canvas);
    } catch (error) {
      console.error('No se ha podido iniciar el visor 3D:', error);
      this.isLoading.set(false);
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

    this.loadModel();
    this.dragManagerService.init(this.engineService.getDomElement());
    this.initKeyBindings();

    this.selectionService.selectedObject$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((part) => this.selectedPartId.set(part ? part.name.toLowerCase().trim() : null));
  }

  private onModelLoaded(model: THREE.Object3D): void {
    this.isLoading.set(false);
    this.canExplode.set(this.engineService.hasExplodableParts());
    this.parts.set(
      SELECTABLE_EYE_PARTS[this.selectedCut()]
        .filter((id) => this.engineService.findPart(id))
        .map((id) => ({ id, labelKey: eyePartLabelKey(id) })),
    );

    this.originalVisibility = new WeakMap();
    model.traverse((child) => this.originalVisibility.set(child, child.visible));
    this.limitCameraDistance(model);
    this.modelVersion.update((version) => version + 1);
  }

  /** Acota el zoom de OrbitControls al tamaño del modelo. */
  private limitCameraDistance(model: THREE.Object3D): void {
    const controls = this.engineService.getControls();
    const camera = this.engineService.getCamera();
    const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
    const offsets = Object.values(EXPLOSION_CONFIGS[this.selectedCut()] ?? {});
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
    this.modelVersion();
    const hidden = this.hiddenParts();
    const isolated = this.isolatedPart();
    const partIds = this.partIds();
    const model = this.engineService.getCurrentModel();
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
    if (!this.hoverOutline) return;

    const object = hovered && hovered !== selected ? this.engineService.findPart(hovered) : null;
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

  /** Restablecer y cambiar de corte vuelven a mostrar todo y montan las piezas. */
  private resetPageState(): void {
    this.hiddenParts.set(new Set());
    this.isolatedPart.set(null);
    this.hoveredPart.set(null);
    this.isDivided.set(false);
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
