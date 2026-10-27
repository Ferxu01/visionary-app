import { JsonPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LinkComponent } from '@core/components/link/link.component';
import { SearchbarComponent } from '@core/components/searchbar/searchbar.component';
import { TableComponent } from '@core/components/table/table.component';
import { TestAssignment } from '@core/models/test.model';
import { TestsService } from '@core/services/tests.service';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-test-assignments',
  templateUrl: './test-assignments.component.html',
  imports: [RouterLink, TranslocoPipe, LinkComponent, SearchbarComponent, TableComponent, JsonPipe],
})
export class TestAssignmentsComponent {
  private readonly testsService = inject(TestsService);

  protected readonly assignedTests = computed(() => this.testsService.getAssignedTests());

  protected readonly isLoading = signal(false);

  deleteAssignment(assignmentId: TestAssignment['id']): void {
    if (!assignmentId) return;
    this.testsService.deleteAssignment(assignmentId);
  }
}
