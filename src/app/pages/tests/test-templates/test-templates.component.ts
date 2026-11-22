import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { SearchbarComponent } from '@core/components/searchbar/searchbar.component';
import { TableComponent } from '@core/components/table/table.component';
import { Test } from '@core/models/test.model';
import { TestsService } from '@core/services/tests.service';
import { pagedList } from '@core/utils/paged-list';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-test-templates',
  templateUrl: './test-templates.component.html',
  imports: [
    RouterLink,
    DatePipe,
    TranslocoPipe,
    LinkComponent,
    SearchbarComponent,
    TableComponent,
    ModalComponent,
    IconComponent,
  ],
})
export class TestTemplatesComponent {
  private readonly testsService = inject(TestsService);

  protected readonly tests = pagedList({ load: (request) => this.testsService.listTests(request) });

  // TODO: COMPROBAR ANTES SI EXISTEN GRUPOS ASIGNADOS A ESE TEST, O ELIMINARLOS EN CASCADA DIRECTAMENTE??
  // TODO: ELIMINAR DIRECTAMENTE EN CASCADA LAS ASIGNACIONES DE PREGUNTAS
  protected deleteTestTemplate(id: Test['id']): void {
    this.testsService.deleteTest(id);
    this.tests.reload();
  }
}
