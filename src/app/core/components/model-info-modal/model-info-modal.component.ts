import { CdkDrag } from '@angular/cdk/drag-drop';
import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ExportInfoService } from '../../services/export-info.service';
import type { EyeImage } from '../../services/eye-images';
import { EyeInfoService } from '../../services/eye-info.service';
import { IconComponent } from '../icon/icon.component';

type InfoTabType = 'info' | 'pathologies' | 'images';

const FONT_CHANGE_STEP_JUMP = 2;
const MIN_FONT_SIZE = 10;
const MAX_FONT_SIZE = 22;

@Component({
  selector: 'app-model-info-modal',
  templateUrl: './model-info-modal.component.html',
  imports: [CdkDrag, TranslocoPipe, IconComponent],
})
export class ModelInfoModalComponent {
  private readonly eyeInfoService = inject(EyeInfoService);
  private readonly exportInfoService = inject(ExportInfoService);

  readonly visible = input(false);
  readonly eyePartId = input<string | null>(null);

  readonly closed = output<void>();

  protected readonly activeTab = signal<InfoTabType>('info');
  protected readonly fontSize = signal(14);
  protected readonly expandedImage = signal<EyeImage | null>(null);
  private readonly lightbox = viewChild<ElementRef<HTMLDialogElement>>('lightbox');

  protected readonly currentPartInfo = computed(() => {
    return this.eyeInfoService.getInfoByPartId(this.eyePartId());
  });

  /** Sin imágenes no hay pestaña de imágenes: se muestra la de información. */
  protected readonly shownTab = computed<InfoTabType>(() =>
    this.activeTab() === 'images' && !this.currentPartInfo()?.images.length
      ? 'info'
      : this.activeTab(),
  );

  protected setTab(tab: InfoTabType): void {
    this.activeTab.set(tab);
  }

  protected openImage(image: EyeImage): void {
    this.expandedImage.set(image);
    this.lightbox()?.nativeElement.showModal();
  }

  protected closeImage(): void {
    this.lightbox()?.nativeElement.close();
  }

  /** Un clic fuera de la imagen y de sus créditos cierra la vista. */
  protected onLightboxClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (target === event.currentTarget || target.tagName === 'FIGURE') this.closeImage();
  }

  protected increaseFontSize(): void {
    this.fontSize.update((prevSize) =>
      Math.min(Math.max(prevSize + FONT_CHANGE_STEP_JUMP, MIN_FONT_SIZE), MAX_FONT_SIZE),
    );
  }

  protected decreaseFontSize(): void {
    this.fontSize.update((prevSize) =>
      Math.min(Math.max(prevSize - FONT_CHANGE_STEP_JUMP, MIN_FONT_SIZE), MAX_FONT_SIZE),
    );
  }

  protected closeModal(): void {
    this.closed.emit();
  }

  protected downloadInfo(): void {
    const eyePartId = this.eyePartId();
    if (!eyePartId) return;
    this.exportInfoService.downloadInfoAsPDFAndZip(eyePartId);
  }
}
