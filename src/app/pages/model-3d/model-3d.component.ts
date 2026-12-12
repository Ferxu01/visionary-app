import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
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
import { SelectorComponent } from '@core/components/selector/selector.component';
import { FocusPartCommand } from '@core/three-engine/commands/focus-part-command';
import { ToggleMoveModeCommand } from '@core/three-engine/commands/toggle-move-mode-command';
import { DragManagerService } from '@core/three-engine/drag-manager.service';
import { EngineService } from '@core/three-engine/engine.service';
import { InputManagerService } from '@core/three-engine/input-manager.service';
import { SelectionService } from '@core/three-engine/selection.service';
import {
  CLICK_TOLERANCE_PX,
  eyePartLabelKey,
  MODEL_TYPE_LABEL_KEYS,
  MODEL_TYPES,
  ModelType,
  ModelTypeElement,
  normalizePartName,
  SELECTABLE_EYE_PARTS,
} from '@core/three-engine/three-engine.model';
import { TranslocoPipe } from '@jsverse/transloco';

/** Opción de la lista de piezas; el `id` vacío es «ninguna». */
interface PartOption {
  id: string;
  name: string;
}

const NO_PART: PartOption = { id: '', name: 'VIEWER_NO_PART' };

@Component({
  selector: 'app-3d-model',
  templateUrl: './model-3d.component.html',
  host: { class: 'viewer' },
  imports: [
    TranslocoPipe,
    ModelInfoModalComponent,
    IconComponent,
    KeyboardIndicatorComponent,
    InstructionDetailModalComponent,
    SelectorComponent,
  ],
})
export class Model3dComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly engineService = inject(EngineService);
  private readonly selectionService = inject(SelectionService);
  private readonly inputManager = inject(InputManagerService);
  private readonly dragManagerService = inject(DragManagerService);
  private readonly indicatorService = inject(KeyboardIndicatorService);

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('myCanvas');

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

  protected readonly selectedPartId = signal<string | null>(null);
  protected readonly isModalVisible = computed(() => this.selectedPartId() !== null);
  protected readonly selectedPartOption = computed(() =>
    normalizePartName(this.selectedPartId() ?? ''),
  );
  protected readonly partOptions = signal<PartOption[]>([NO_PART]);

  protected readonly isFocused = this.engineService.isFocused;
  protected readonly isMoveMode = this.dragManagerService.moveMode;

  protected readonly isDivided = signal(false);
  protected readonly canExplode = signal(false);
  protected readonly isLoading = signal(true);
  /** Porcentaje descargado; `null` si el servidor no indica el tamaño. */
  protected readonly loadProgress = signal<number | null>(null);
  protected readonly hasLoadError = signal(false);
  protected readonly isUnsupported = signal(false);

  protected readonly selectedOption = signal<ModelType>('Sin Corte');
  protected readonly options: ModelTypeElement[] = MODEL_TYPES.map((id) => ({
    id,
    name: MODEL_TYPE_LABEL_KEYS[id],
  }));

  constructor() {
    afterNextRender(() => this.initViewer());
  }

  private initViewer(): void {
    try {
      this.engineService.init(this.canvasRef().nativeElement);
    } catch (error) {
      console.error('No se ha podido iniciar el visor 3D:', error);
      this.isLoading.set(false);
      this.isUnsupported.set(true);
      return;
    }

    this.destroyRef.onDestroy(() => this.engineService.dispose());
    this.selectionService.setOutlinePass(this.engineService.getOutlinePass());
    this.loadModel();
    this.dragManagerService.init(this.engineService.getDomElement());
    this.initModelCommands();

    this.selectionService.selectedObject$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((part) => this.selectedPartId.set(part ? part.name.toLowerCase().trim() : null));
  }

  protected onPointerDown(event: PointerEvent): void {
    this.pointerDown = { x: event.clientX, y: event.clientY };
  }

  protected onCanvasClick(event: MouseEvent): void {
    const start = this.pointerDown;
    this.pointerDown = null;
    // Si se ha arrastrado (girar la cámara o mover una pieza) no cambia la selección.
    const moved = start ? Math.hypot(event.clientX - start.x, event.clientY - start.y) : 0;
    if (moved > CLICK_TOLERANCE_PX) return;

    this.selectionService.raycast(
      event,
      this.engineService.getCamera(),
      this.engineService.getScene(),
      this.engineService.getDomElement(),
    );
  }

  protected onModalClosed(): void {
    this.selectionService.clearSelection();
  }

  protected onPartChange(partId: string): void {
    this.selectionService.setSelectedObject(partId ? this.engineService.findPart(partId) : null);
  }

  protected onReset(): void {
    this.selectionService.clearSelection();
    this.engineService.resetModel();
    this.resetModes();
    this.isDivided.set(false);
  }

  protected onToggleExplosion(): void {
    this.isDivided.set(this.engineService.toggleExplosion());
  }

  protected onToggleFocus(): void {
    if (!this.isFocused()) {
      this.focusCommand.execute();
      return;
    }

    this.engineService.resetFocus();
    if (this.indicatorService.activeMode()?.key === 'H') this.indicatorService.clearMode();
  }

  protected onToggleMove(): void {
    this.moveCommand.execute();
  }

  protected onCutChange(option: ModelType): void {
    this.selectedOption.set(option);
    this.selectionService.clearSelection();
    this.resetModes();
    this.loadModel();
  }

  /** Carga (o reintenta cargar) el modelo del corte elegido. */
  protected loadModel(): void {
    this.isLoading.set(true);
    this.loadProgress.set(null);
    this.hasLoadError.set(false);
    this.isDivided.set(false);
    this.partOptions.set([NO_PART]);
    this.engineService.loadModel(
      this.selectedOption(),
      () => this.onModelLoaded(),
      () => {
        this.isLoading.set(false);
        this.hasLoadError.set(true);
      },
      (percent) => this.loadProgress.set(percent),
    );
  }

  private onModelLoaded(): void {
    this.isLoading.set(false);
    this.canExplode.set(this.engineService.hasExplodableParts());
    const parts = SELECTABLE_EYE_PARTS[this.selectedOption()]
      .filter((id) => this.engineService.findPart(id))
      .map((id) => ({ id, name: eyePartLabelKey(id) }));
    this.partOptions.set([NO_PART, ...parts]);
  }

  private resetModes(): void {
    this.dragManagerService.setMoveMode(false);
    this.indicatorService.clearMode();
  }

  /** Los atajos se retiran al salir para no actuar en otras páginas. */
  private initModelCommands(): void {
    this.inputManager.registerKeyBinding('h', this.focusCommand);
    this.inputManager.registerKeyBinding('g', this.moveCommand);
    this.inputManager.registerKeyBinding('escape', {
      execute: () => {
        this.selectionService.clearSelection();
        this.engineService.resetFocus();
        this.resetModes();
      },
    });

    this.destroyRef.onDestroy(() => {
      (['h', 'g', 'escape'] as const).forEach((key) => this.inputManager.unregisterKeyBinding(key));
      // Los servicios son globales: sin esto, la selección y los modos seguirían al volver.
      this.selectionService.clearSelection();
      this.resetModes();
    });
  }
}
