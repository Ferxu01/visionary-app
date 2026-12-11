import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { SearchbarComponent } from '@core/components/searchbar/searchbar.component';
import { TableComponent } from '@core/components/table/table.component';
import { User } from '@core/models/user.model';
import { GroupsService } from '@core/services/groups.service';
import { PermissionService } from '@core/services/roles/permission.service';
import { pagedList } from '@core/utils/paged-list';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-group-details',
  templateUrl: './group-details.component.html',
  imports: [
    RouterLink,
    TranslocoPipe,
    ModalComponent,
    SearchbarComponent,
    LinkComponent,
    TableComponent,
    IconComponent,
  ],
})
export class GroupDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly groupsService = inject(GroupsService);
  private readonly permissionService = inject(PermissionService);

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

  protected readonly canManage = computed(() => {
    const group = this.groupData();
    return !!group && this.permissionService.canOn('groups:manage', group.teacherId);
  });

  protected readonly teacher = computed(() => {
    const group = this.groupData();
    return group ? this.groupsService.getGroupTeacher(group) : null;
  });

  constructor() {
    // Grupo inexistente: se vuelve al listado.
    if (!this.groupData()) this.router.navigate(['/groups']);
  }

  protected readonly students = pagedList({
    key: () => this.groupId(),
    load: (request, groupId) => this.groupsService.listAssignedStudents(groupId, request),
  });

  protected unassignStudent(studentId: User['id']): void {
    const groupId = this.groupId();
    if (!groupId) return;
    this.groupsService.unassignStudent(groupId, studentId);
    this.students.reload();
  }
}
