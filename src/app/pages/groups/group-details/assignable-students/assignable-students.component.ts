import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { SearchbarComponent } from '@core/components/searchbar/searchbar.component';
import { TableComponent } from '@core/components/table/table.component';
import { User } from '@core/models/user.model';
import { GroupsService } from '@core/services/groups.service';
import { pagedList } from '@core/utils/paged-list';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-assignable-students',
  templateUrl: './assignable-students.component.html',
  imports: [TranslocoPipe, SearchbarComponent, LinkComponent, TableComponent, IconComponent],
})
export class AssignableStudentsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly groupsService = inject(GroupsService);

  private readonly routeParams = toSignal(this.route.paramMap);
  protected readonly groupId = computed(() => {
    const routeParams = this.routeParams();
    if (!routeParams) return null;
    const id = routeParams.get('id');
    if (!id) return null;
    return id;
  });

  protected readonly groupData = computed(() => {
    const groupId = this.groupId();
    if (!groupId) return null;
    return this.groupsService.getGroup(groupId);
  });

  constructor() {
    // Grupo inexistente: se vuelve al listado.
    if (!this.groupData()) this.router.navigate(['/groups']);
  }

  protected readonly students = pagedList({
    key: () => this.groupId(),
    load: (request, groupId) => this.groupsService.listNotAssignedStudents(groupId, request),
  });

  protected assignStudent(studentId: User['id']): void {
    const groupId = this.groupId();
    if (!groupId) return;
    this.groupsService.assignStudent(groupId, studentId);
    this.students.reload();
  }
}
