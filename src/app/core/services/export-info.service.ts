import { inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import type { EyeImage } from './eye-images';
import { EyeInfoService, type EyePartDetail, type PathologyInfo } from './eye-info.service';

@Injectable({ providedIn: 'root' })
export class ExportInfoService {
  private readonly eyeInfoService = inject(EyeInfoService);
  private readonly transloco = inject(TranslocoService);

  /**
   * Genera un reporte en PDF con la información anatómica y descarga un ZIP con las imágenes asociadas.
   * @param partName Nombre o identificador de la parte del ojo.
   */
  async downloadInfoAsPDFAndZip(partName: string): Promise<void> {
    const info = this.eyeInfoService.getInfoByPartId(partName);
    if (!info) return;
    const normalizedName = info.id;

    // 1. Generar y guardar PDF
    const pdf = this.buildPDF(info);
    pdf.save(`${normalizedName}.pdf`);

    // 2. Generar y guardar ZIP de imágenes
    await this.downloadImagesZip(info, normalizedName);
  }

  /**
   * Construye el documento PDF formateado.
   */
  private buildPDF(info: EyePartDetail): jsPDF {
    const doc = new jsPDF();
    const margin = 10;
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const maxLineWidth = pageWidth - 2 * margin;

    let y = 20;

    // Título principal
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(this.t('EYE_REPORT_TITLE'), margin, y);

    y += 10;
    doc.setFontSize(12);
    doc.text(this.t(info.nameKey), margin, y);

    y += 10;
    doc.setFont('helvetica', 'normal');

    // Descripción
    y = this.addTextGroup(doc, this.t(info.descriptionKey), margin, y, maxLineWidth, pageHeight);
    y += 5;

    // Sección de Patologías
    if (info.pathologies.length) {
      doc.setFont('helvetica', 'bold');
      doc.text(this.t('PATHOLOGIES'), margin, y);
      y += 8;

      info.pathologies.forEach((pathology, idx) => {
        y = this.renderPathologyItem(doc, pathology, idx + 1, margin, y, maxLineWidth, pageHeight);
      });
    } else {
      doc.text(this.t('NO_ASSOCIATED_PATHOLOGIES'), margin, y);
    }

    // Aviso de contenido pendiente de revisión
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.text(this.t('EYE_INFO_DRAFT'), margin, pageHeight - 10);

    return doc;
  }

  /**
   * Renderiza una patología individual comprobando el límite vertical de la página.
   */
  private renderPathologyItem(
    doc: jsPDF,
    pathology: PathologyInfo,
    index: number,
    margin: number,
    startY: number,
    maxWidth: number,
    pageHeight: number,
  ): number {
    let y = startY;

    // Nombre patología
    doc.setFont('helvetica', 'bold');
    y = this.addTextGroup(
      doc,
      `${index}. ${this.t(pathology.nameKey)}`,
      margin,
      y,
      maxWidth,
      pageHeight,
    );

    // Descripción
    doc.setFont('helvetica', 'normal');
    y = this.addTextGroup(doc, this.t(pathology.descriptionKey), margin, y, maxWidth, pageHeight);

    return y + 5;
  }

  private t(key: string): string {
    return this.transloco.translate(key);
  }

  /**
   * Escribe bloques de texto en el PDF calculando si se requiere agregar una nueva página.
   */
  private addTextGroup(
    doc: jsPDF,
    text: string,
    margin: number,
    yPos: number,
    maxWidth: number,
    pageHeight: number,
  ): number {
    const lines = doc.splitTextToSize(text, maxWidth);
    const textHeight = lines.length * 6;

    if (yPos + textHeight > pageHeight - 20) {
      doc.addPage();
      yPos = 20;
    }

    doc.text(lines, margin, yPos);
    return yPos + textHeight;
  }

  /**
   * Compila todas las imágenes en carpetas organizadas en un archivo ZIP.
   */
  private async downloadImagesZip(info: EyePartDetail, folderName: string): Promise<void> {
    const zip = new JSZip();
    const tasks: Promise<void>[] = [];
    // Indexado por imagen para que los créditos sigan el orden de la galería.
    const credits: string[] = [];

    // Galería de la parte
    if (info.images.length) {
      const imgFolder = zip.folder(`${folderName}/imagenes`);
      this.appendImagesToFolder(imgFolder, info.images, 'imagen', credits, tasks);
    }

    if (!tasks.length) return;

    await Promise.all(tasks);

    // La licencia exige que el autor acompañe a las copias descargadas.
    zip.file(`${folderName}/creditos.txt`, credits.filter(Boolean).join('\n\n'));

    const blob = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${folderName}.zip`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  private buildCredit(fileName: string, image: EyeImage): string {
    const license = image.licenseUrl
      ? `${image.license} (${image.licenseUrl})`
      : this.t(image.license);
    return [
      `${fileName}: ${image.title}`,
      `${this.t('IMAGE_AUTHOR')}: ${image.author}`,
      `${this.t('IMAGE_LICENSE')}: ${license}`,
      `${this.t('IMAGE_SOURCE')}: ${image.sourceUrl}`,
    ].join('\n');
  }

  /**
   * Helper para descargar imágenes remotas e insertarlas dentro del ZIP.
   */
  private appendImagesToFolder(
    folder: JSZip | null,
    images: readonly EyeImage[],
    prefix: string,
    credits: string[],
    tasks: Promise<void>[],
  ): void {
    if (!folder) return;

    images.forEach((image, i) => {
      const { url } = image;
      const task = fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.blob();
        })
        .then((blob) => {
          // La extensión sale del tipo real: no todas las imágenes son JPG.
          const extension = blob.type === 'image/png' ? 'png' : 'jpg';
          const fileName = `${prefix}_${i + 1}.${extension}`;
          folder.file(fileName, blob);
          credits[i] = this.buildCredit(fileName, image);
        })
        .catch((err) => console.error(`Error descargando imagen desde ${url}:`, err));

      tasks.push(task);
    });
  }
}
