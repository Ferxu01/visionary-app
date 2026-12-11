import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InstructionDetailModalComponent } from '@core/components/instruction-detail-modal/instruction-detail-modal.component';
import { KeyboardIndicatorComponent } from '@core/components/keyboard-indicator/keyboard-indicator.component';
import { KeyboardIndicatorService } from '@core/components/keyboard-indicator/keyboard-indicator.service';
import { ModelInfoModalComponent } from '@core/components/model-info-modal/model-info-modal.component';
import { SelectorComponent } from '@core/components/selector/selector.component';
import { IconComponent } from '@core/components/icon/icon.component';
import { FocusPartCommand } from '@core/three-engine/commands/focus-part-command';
import { ToggleMoveModeCommand } from '@core/three-engine/commands/toggle-move-mode-command';
import { DragManagerService } from '@core/three-engine/drag-manager.service';
import { EngineService } from '@core/three-engine/engine.service';
import { InputManagerService } from '@core/three-engine/input-manager.service';
import { SelectionService } from '@core/three-engine/selection.service';
import {
  CLICK_TOLERANCE_PX,
  ModelType,
  ModelTypeElement,
} from '@core/three-engine/three-engine.model';
import { TranslocoPipe } from '@jsverse/transloco';
import { tap } from 'rxjs';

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

  protected readonly selectedPartId = signal<string | null>(null);
  protected readonly isModalVisible = signal(false);

  protected readonly isDivided = signal(false);
  protected readonly isLoading = signal(true);
  protected readonly hasLoadError = signal(false);
  private pointerDown: { x: number; y: number } | null = null;
  protected readonly selectedOption = signal<ModelType>('Sin Corte');
  protected readonly options: ModelTypeElement[] = [
    { id: 'Sin Corte', name: 'NO_CUT' },
    { id: 'Sagital', name: 'SAGITTAL' },
    { id: 'Frontal', name: 'FRONTAL' },
  ];

  constructor() {
    afterNextRender(() => this.initViewer());
  }

  private initViewer(): void {
    this.engineService.init(this.canvasRef().nativeElement);
    this.destroyRef.onDestroy(() => this.engineService.dispose());
    this.selectionService.setOutlinePass(this.engineService.getOutlinePass());

    const canvas = this.engineService.getDomElement();

    // 2. Cargar el modelo 3D
    this.loadModel();

    // 3. Inicializar mouse listeners para arrastrar
    this.dragManagerService.init(canvas);

    // 4. Registrar Atajos con Comandos (se retiran al salir para no actuar en otras páginas)
    this.initModelCommands();
    this.destroyRef.onDestroy(() => {
      (['h', 'g', 'escape'] as const).forEach((key) => this.inputManager.unregisterKeyBinding(key));
      // Los servicios son globales: sin esto, la selección y los modos seguirían al volver.
      this.selectionService.clearSelection();
      this.resetModes();
    });

    this.selectionService.selectedObject$
      .pipe(
        tap((selectedPart) => {
          if (selectedPart) {
            const rawName = selectedPart.name.toLowerCase().trim();
            this.selectedPartId.set(rawName);
            this.isModalVisible.set(true);
          } else {
            this.selectedPartId.set(null);
            this.isModalVisible.set(false);
          }
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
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

  protected closeModal(): void {
    this.isModalVisible.set(false);
    this.selectionService.clearSelection();
  }

  protected resetModelPosition(): void {
    this.selectionService.clearSelection();
    this.engineService.resetModel();
    this.resetModes();
    this.isDivided.set(false);
  }

  protected toggleExplosion(): void {
    const newState = this.engineService.toggleExplosion();
    this.isDivided.set(newState);
  }

  protected selectOption(option: ModelType): void {
    this.selectedOption.set(option);
    this.selectionService.clearSelection();
    this.resetModes();
    this.loadModel();
  }

  /** Carga (o reintenta cargar) el modelo del corte elegido. */
  protected loadModel(): void {
    this.isLoading.set(true);
    this.hasLoadError.set(false);
    this.isDivided.set(false);
    this.engineService.loadModel(
      this.selectedOption(),
      () => this.isLoading.set(false),
      () => {
        this.isLoading.set(false);
        this.hasLoadError.set(true);
      },
    );
  }

  private resetModes(): void {
    this.dragManagerService.setMoveMode(false);
    this.indicatorService.clearMode();
  }

  private initModelCommands(): void {
    this.inputManager.registerKeyBinding(
      'h',
      new FocusPartCommand(this.selectionService, this.engineService, this.indicatorService),
    );

    this.inputManager.registerKeyBinding('escape', {
      execute: () => {
        this.selectionService.clearSelection();
        this.engineService.resetFocus();
        this.resetModes();
      },
    });

    // Registrar la tecla 'G' para alternar el modo mover
    this.inputManager.registerKeyBinding(
      'g',
      new ToggleMoveModeCommand(this.dragManagerService, this.indicatorService),
    );
  }
}
