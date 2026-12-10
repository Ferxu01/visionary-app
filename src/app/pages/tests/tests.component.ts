import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { SearchbarComponent } from '@core/components/searchbar/searchbar.component';
import { TableComponent } from '@core/components/table/table.component';
import { CanDirective } from '@core/directives/can.directive';
import { TestAssignment } from '@core/models/test.model';
import { TestsService } from '@core/services/tests.service';
import { PermissionService } from '@core/services/roles/permission.service';
import { pagedList } from '@core/utils/paged-list';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-tests',
  templateUrl: './tests.component.html',
  imports: [
    DatePipe,
    RouterLink,
    CanDirective,
    TranslocoPipe,
    LinkComponent,
    SearchbarComponent,
    ModalComponent,
    TableComponent,
    IconComponent,
  ],
})
export class TestsComponent {
  private readonly permissionService = inject(PermissionService);
  private readonly testsService = inject(TestsService);

  protected readonly hasRowActions = computed(
    () =>
      this.permissionService.can('tests:viewResults') || this.permissionService.can('tests:assign'),
  );

  protected readonly assignedTests = pagedList({
    load: (request) => this.testsService.listAssignedTests(request),
  });

  protected deleteAssignment(assignmentId: TestAssignment['id']): void {
    if (!assignmentId) return;
    this.testsService.deleteAssignment(assignmentId);
    this.assignedTests.reload();
  }
}
