import { KeyboardIndicatorService } from '../../components/keyboard-indicator/keyboard-indicator.service';
import { DragManagerService } from '../drag-manager.service';
import { Command } from '../interfaces/Command.interface';

export class ToggleMoveModeCommand implements Command {
  constructor(
    private dragManagerService: DragManagerService,
    private indicatorService: KeyboardIndicatorService,
  ) {}

  execute(): void {
    const active = this.dragManagerService.toggleMoveMode();

    // Desactiva el modo al volver a pulsar 'G'
    if (!active) return this.indicatorService.clearMode();

    // Activa el modo persistente 'G'
    this.indicatorService.setMode('G', 'MOVE_MODE');
  }
}
