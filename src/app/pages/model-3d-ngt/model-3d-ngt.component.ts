import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { IconComponent } from '@core/components/icon/icon.component';
import { InstructionDetailModalComponent } from '@core/components/instruction-detail-modal/instruction-detail-modal.component';
import { KeyboardIndicatorComponent } from '@core/components/keyboard-indicator/keyboard-indicator.component';
import { KeyboardIndicatorService } from '@core/components/keyboard-indicator/keyboard-indicator.service';
import { ModelInfoModalComponent } from '@core/components/model-info-modal/model-info-modal.component';
import {
  getPartCandidates,
  pickVisiblePart,
} from '@core/components/model-part-picker/model-part-picker.util';
import { InputManagerService } from '@core/three-engine/input-manager.service';
import {
  CLICK_TOLERANCE_PX,
  EXPLOSION_CONFIGS,
  type EyePart,
  eyePartLabelKey,
  MODEL_PATHS,
  MODEL_TYPE_LABEL_KEYS,
  MODEL_TYPES,
  type ModelType,
  SELECTABLE_EYE_PARTS,
} from '@core/three-engine/three-engine.model';
import { TranslocoPipe } from '@jsverse/transloco';
import { type NgtThreeEvent } from 'angular-three';
import { NgtCanvas, NgtCanvasContent } from 'angular-three/dom';
import { Model3dNgtSceneComponent } from './model-3d-ngt-scene.component';
import { MODEL_LOADER } from './model-3d-ngt.loader';
import {
  applyVisibility,
  arrangeParts,
  CAMERA_FOV,
  type CameraCommand,
  cloneModel,
  disposeModel,
  fadeOthers,
  findPart,
  fitView,
  isPartShown,
  meshesOf,
  toggleInSet,
  ZOOM_STEP,
} from './model-3d-ngt.util';

const DESKTOP_QUERY = '(min-width: 768px)';

/** Visor 3D hecho con angular-three. No usa `EngineService`. */
@Component({
  selector: 'app-3d-model-ngt',
  templateUrl: './model-3d-ngt.component.html',
  host: { class: 'viewer viewer-lab' },
  providers: [InputManagerService, KeyboardIndicatorService],
  imports: [
    TranslocoPipe,
    IconComponent,
    ModelInfoModalComponent,
    KeyboardIndicatorComponent,
    InstructionDetailModalComponent,
    NgtCanvas,
    NgtCanvasContent,
    Model3dNgtSceneComponent,
  ],
})
export class Model3dNgtComponent {
  private readonly indicatorService = inject(KeyboardIndicatorService);
  private readonly inputManager = inject(InputManagerService);

  protected readonly cameraOptions = { fov: CAMERA_FOV };
  protected readonly cuts = MODEL_TYPES.map((id) => ({
    id,
    labelKey: id === 'Sin Corte' ? 'VIEWER_LAB_CUT_WHOLE' : MODEL_TYPE_LABEL_KEYS[id],
  }));
  /** En esta página arrastrar sobre una pieza gira la cámara, no la pieza. */
  protected readonly instructionOverrides = { ROTATE: 'VIEWER_LAB_ROTATE_DESCRIPTION' };
  protected readonly isUnsupported = signal(!document.createElement('canvas').getContext('webgl2'));
  /** En móvil el panel nace plegado como hoja inferior. */
  protected readonly isPanelCollapsed = signal(
    typeof window.matchMedia === 'function' && !window.matchMedia(DESKTOP_QUERY).matches,
  );

  // --- Estado de partida ---

  protected readonly selectedCut = signal<ModelType>('Sin Corte');
  private readonly resetCount = signal(0);
  /** Cambia con el corte y con «restablecer»: el estado de la vista vuelve a su valor inicial. */
  private readonly session = computed(() => ({
    cut: this.selectedCut(),
    reset: this.resetCount(),
  }));

  // --- Modelo ---

  protected readonly loader = inject(MODEL_LOADER)(() => MODEL_PATHS[this.selectedCut()]);
  protected readonly model = computed(() => {
    const scene = this.loader.scene();
    return scene ? cloneModel(scene) : null;
  });
  protected readonly view = computed(() => {
    const model = this.model();
    return model ? fitView(model) : null;
  });
  private readonly offsets = computed(() => EXPLOSION_CONFIGS[this.selectedCut()]);
  protected readonly maxOffset = computed(() =>
    Math.max(0, ...Object.values(this.offsets()).map((offset) => offset.length())),
  );
  protected readonly parts = computed(() => {
    const model = this.model();
    if (!model) return [];
    return SELECTABLE_EYE_PARTS[this.selectedCut()]
      .filter((id) => findPart(model, id))
      .map((id) => ({ id, labelKey: eyePartLabelKey(id) }));
  });
  private readonly partIds = computed(() => this.parts().map((part) => part.id));
  protected readonly canExplode = computed(() => {
    const model = this.model();
    return !!model && meshesOf(model).some((mesh) => this.offsets()[mesh.name.toLowerCase()]);
  });

  // --- Estado de la vista ---

  protected readonly selectedPart = linkedSignal<unknown, EyePart | null>({
    source: this.session,
    computation: () => null,
  });
  protected readonly hoveredPart = linkedSignal<unknown, EyePart | null>({
    source: this.session,
    computation: () => null,
  });
  private readonly focusedPart = linkedSignal<unknown, EyePart | null>({
    source: this.session,
    computation: () => null,
  });
  protected readonly isolatedPart = linkedSignal<unknown, EyePart | null>({
    source: this.session,
    computation: () => null,
  });
  protected readonly hiddenParts = linkedSignal<unknown, ReadonlySet<string>>({
    source: this.session,
    computation: () => new Set(),
  });
  protected readonly isDivided = linkedSignal({ source: this.session, computation: () => false });
  protected readonly isMoveMode = linkedSignal({ source: this.session, computation: () => false });
  protected readonly command = linkedSignal<unknown, CameraCommand | null>({
    source: this.selectedCut,
    computation: () => null,
  });
  /** Posición del puntero sobre el canvas; `null` si la pieza se señala desde la lista. */
  private readonly pointer = signal<{ x: number; y: number } | null>(null);

  protected readonly isFocused = computed(() => this.focusedPart() !== null);
  protected readonly hasVisibilityChanges = computed(
    () => this.hiddenParts().size > 0 || this.isolatedPart() !== null,
  );
  protected readonly pointerLabel = computed(() => {
    const point = this.pointer();
    const part = this.hoveredPart();
    return point && part ? { ...point, labelKey: eyePartLabelKey(part) } : null;
  });
  protected readonly selection = computed(() => meshesOf(this.partObject(this.selectedPart())));
  protected readonly hover = computed(() => {
    const hovered = this.hoveredPart();
    return meshesOf(this.partObject(hovered === this.selectedPart() ? null : hovered));
  });
  protected readonly draggable = computed(() =>
    this.isMoveMode() ? this.partObject(this.selectedPart()) : null,
  );

  constructor() {
    // Efectos sobre el modelo: solo dependen del estado que reflejan.
    effect((onCleanup) => {
      const model = this.model();
      if (model) onCleanup(() => disposeModel(model));
    });
    effect(() => {
      const model = this.model();
      const hidden = this.hiddenParts();
      const isolated = this.isolatedPart();
      if (model) applyVisibility(model, this.partIds(), hidden, isolated);
    });
    effect(() => {
      const model = this.model();
      const divided = this.isDivided();
      // Restablecer también devuelve las piezas movidas a mano.
      this.resetCount();
      if (model) arrangeParts(model, untracked(this.offsets), divided);
    });
    effect(() => {
      const model = this.model();
      const focused = this.partObject(this.focusedPart());
      if (model) fadeOthers(model, focused);
    });
    effect(() => {
      if (this.isMoveMode()) this.indicatorService.setMode('G', 'MOVE_MODE');
      else if (this.isFocused()) this.indicatorService.setMode('H', 'FOCUS_MODE');
      else this.indicatorService.clearMode();
    });

    this.initKeyBindings();
  }

  protected isShown(partId: string): boolean {
    return isPartShown(partId, this.hiddenParts(), this.isolatedPart());
  }

  // --- Canvas ---

  protected onPointed(event: NgtThreeEvent<PointerEvent> | null): void {
    // Mientras se arrastra (girar o mover) no cambia el hover.
    if (event?.nativeEvent.buttons) return this.pointer.set(null);
    this.pointer.set(event ? { x: event.nativeEvent.offsetX, y: event.nativeEvent.offsetY } : null);
    this.hoveredPart.set(event ? this.partAt(event) : null);
  }

  protected onPicked(event: NgtThreeEvent<MouseEvent>): void {
    event.stopPropagation();
    // Si se ha arrastrado no cambia la selección.
    if (event.delta > CLICK_TOLERANCE_PX) return;
    this.selectedPart.set(this.partAt(event));
  }

  protected onOpened(event: NgtThreeEvent<MouseEvent>): void {
    event.stopPropagation();
    const part = this.partAt(event);
    if (!part) return;
    this.selectedPart.set(part);
    this.focus(part);
  }

  protected onPointerLeave(): void {
    this.pointer.set(null);
    this.hoveredPart.set(null);
  }

  // --- Panel ---

  protected onTogglePanel(): void {
    this.isPanelCollapsed.update((collapsed) => !collapsed);
  }

  protected onCutChange(cut: ModelType): void {
    if (cut === this.selectedCut()) {
      if (this.loader.failed()) this.loader.reload();
      return;
    }
    this.selectedCut.set(cut);
  }

  protected onReset(): void {
    this.resetCount.update((count) => count + 1);
    this.command.set({ type: 'reset' });
  }

  protected onToggleExplosion(): void {
    this.isDivided.update((divided) => !divided);
  }

  protected onZoomIn(): void {
    this.command.set({ type: 'zoom', factor: 1 / ZOOM_STEP });
  }

  protected onZoomOut(): void {
    this.command.set({ type: 'zoom', factor: ZOOM_STEP });
  }

  protected onToggleFocus(): void {
    const selected = this.selectedPart();
    if (this.isFocused()) this.unfocus();
    else if (selected) this.focus(selected);
  }

  protected onToggleMove(): void {
    this.isMoveMode.update((active) => !active);
  }

  protected onSelectPart(partId: EyePart): void {
    if (this.isShown(partId)) this.selectedPart.set(partId);
  }

  protected onPartHover(partId: EyePart | null): void {
    this.pointer.set(null);
    this.hoveredPart.set(partId && this.isShown(partId) ? partId : null);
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

  // --- Interno ---

  private partObject(partId: EyePart | null) {
    const model = this.model();
    return model && partId ? findPart(model, partId) : null;
  }

  private partAt(event: NgtThreeEvent<MouseEvent>): EyePart | null {
    return pickVisiblePart(getPartCandidates(event.intersections, this.partIds()));
  }

  private focus(partId: EyePart): void {
    const object = this.partObject(partId);
    if (!object) return;
    this.focusedPart.set(partId);
    this.command.set({ type: 'focus', object });
  }

  private unfocus(): void {
    if (!this.isFocused()) return;
    this.focusedPart.set(null);
    this.command.set({ type: 'unfocus' });
  }

  /** Lo que deja de verse ya no puede estar seleccionado, señalado ni enfocado. */
  private afterVisibilityChange(): void {
    const selected = this.selectedPart();
    if (selected && !this.isShown(selected)) {
      this.selectedPart.set(null);
      this.isMoveMode.set(false);
      this.unfocus();
    }
    const hovered = this.hoveredPart();
    if (hovered && !this.isShown(hovered)) this.hoveredPart.set(null);
  }

  private initKeyBindings(): void {
    this.inputManager.registerKeyBinding('h', {
      execute: () => {
        const selected = this.selectedPart();
        if (selected) this.focus(selected);
        else this.unfocus();
      },
    });
    this.inputManager.registerKeyBinding('g', { execute: () => this.onToggleMove() });
    this.inputManager.registerKeyBinding('escape', {
      execute: () => {
        this.selectedPart.set(null);
        this.hoveredPart.set(null);
        this.isMoveMode.set(false);
        this.unfocus();
      },
    });
    inject(DestroyRef).onDestroy(() =>
      (['h', 'g', 'escape'] as const).forEach((key) => this.inputManager.unregisterKeyBinding(key)),
    );
  }
}
