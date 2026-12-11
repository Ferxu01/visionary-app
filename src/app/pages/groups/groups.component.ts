import { Component, computed, inject } from '@angular/core';
import { CanDirective } from '@core/directives/can.directive';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { SearchbarComponent } from '@core/components/searchbar/searchbar.component';
import { TableComponent } from '@core/components/table/table.component';
import { Group } from '@core/models/group.model';
import { GroupsService } from '@core/services/groups.service';
import { PermissionService } from '@core/services/roles/permission.service';
import { pagedList } from '@core/utils/paged-list';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-groups',
  templateUrl: './groups.component.html',
  imports: [
    CanDirective,
    RouterLink,
    TranslocoPipe,
    ModalComponent,
    SearchbarComponent,
    LinkComponent,
    TableComponent,
    IconComponent,
  ],
})
export class GroupsComponent {
  private readonly permissionService = inject(PermissionService);
  private readonly groupsService = inject(GroupsService);

  protected readonly canManage = computed(() => this.permissionService.can('groups:manage'));
  protected readonly groups = pagedList({
    load: (request) => this.groupsService.listGroups(request),
  });

  protected deletionImpact(id: Group['id']) {
    return this.groupsService.getGroupDeletionImpact(id);
  }

  protected deleteGroup(id: Group['id']): void {
    this.groupsService.deleteGroup(id);
    this.groups.reload();
  }
}
