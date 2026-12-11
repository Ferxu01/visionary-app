import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { SearchbarComponent } from '@core/components/searchbar/searchbar.component';
import { TableComponent } from '@core/components/table/table.component';
import { CanDirective } from '@core/directives/can.directive';
import { TestAssignment } from '@core/models/test.model';
import type { AssignedTestRow, StudentResultStatus } from '@core/models/testAssignment.model';
import { TestsService } from '@core/services/tests.service';
import { PermissionService } from '@core/services/roles/permission.service';
import type { Permission } from '@core/services/roles/role-policies';
import { pagedList } from '@core/utils/paged-list';
import { TranslocoPipe } from '@jsverse/transloco';

const STATUS_LABELS: Readonly<Record<StudentResultStatus, string>> = {
  pending: 'STATUS_PENDING',
  passed: 'STATUS_PASSED',
  failed: 'STATUS_FAILED',
};

@Component({
  selector: 'app-tests',
  templateUrl: './tests.component.html',
  imports: [
    DatePipe,
    DecimalPipe,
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

  /** Quien ve resultados tiene las estadísticas del grupo; el alumno, solo las suyas. */
  protected readonly canViewStats = computed(() => this.permissionService.can('tests:viewResults'));

  protected readonly hasRowActions = computed(
    () =>
      this.permissionService.can('tests:viewResults') || this.permissionService.can('tests:assign'),
  );

  protected readonly assignedTests = pagedList({
    load: (request) => this.testsService.listAssignedTests(request),
  });

  protected canOnRow(permission: Permission, row: AssignedTestRow): boolean {
    return !!row.group && this.permissionService.canOn(permission, row.group.teacherId);
  }

  protected resultsCount(assignmentId: TestAssignment['id']): number {
    return this.testsService.getResultsByAssignment(assignmentId).length;
  }

  protected getStatusLabel(status: StudentResultStatus = 'pending'): string {
    return STATUS_LABELS[status];
  }

  protected deleteAssignment(assignmentId: TestAssignment['id']): void {
    if (!assignmentId) return;
    this.testsService.deleteAssignment(assignmentId);
    this.assignedTests.reload();
  }
}
