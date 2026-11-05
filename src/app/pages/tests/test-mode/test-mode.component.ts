import { SlicePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TestsService } from '@core/services/tests.service';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconComponent } from 'app/core/components/icon/icon.component';

const ITEMS_PER_PAGE = 6;

@Component({
  selector: 'app-test-mode',
  templateUrl: './test-mode.component.html',
  imports: [RouterLink, SlicePipe, TranslocoPipe, IconComponent],
})
export class TestModeComponent {
  private readonly testsService = inject(TestsService);

  private readonly assignedTests = computed(() => this.testsService.getAssignedTests().items);

  protected readonly assignedTestsPage = signal(0);
  protected readonly pendingTestsPage = signal(0);

  protected readonly pendingTests = computed(() =>
    this.assignedTests().filter((item) => item.test?.id),
  );

  // Paginación "Mis Tests"
  protected readonly totalAssignedPages = computed(() =>
    Math.ceil(this.assignedTests().length / ITEMS_PER_PAGE),
  );
  protected readonly showMyTestsPagination = computed(() => this.totalAssignedPages() > 1);
  protected readonly assignedStartIdx = computed(() => this.assignedTestsPage() * ITEMS_PER_PAGE);
  protected readonly assignedEndIdx = computed(() => this.assignedStartIdx() + ITEMS_PER_PAGE);

  // Paginación "Tests Pendientes"
  protected readonly totalPendingPages = computed(() =>
    Math.ceil(this.pendingTests().length / ITEMS_PER_PAGE),
  );
  protected readonly pendingStartIdx = computed(() => this.pendingTestsPage() * ITEMS_PER_PAGE);
  protected readonly pendingEndIdx = computed(() => this.pendingStartIdx() + ITEMS_PER_PAGE);

  protected changeAssignedPage(increment: number): void {
    const targetPage = this.assignedTestsPage() + increment;
    if (targetPage >= 0 && targetPage < this.totalAssignedPages()) {
      this.assignedTestsPage.set(targetPage);
    }
  }

  protected changePendingPage(increment: number): void {
    const targetPage = this.pendingTestsPage() + increment;
    if (targetPage >= 0 && targetPage < this.totalPendingPages()) {
      this.pendingTestsPage.set(targetPage);
    }
  }
}
