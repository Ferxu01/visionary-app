import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import { SearchbarComponent } from '@core/components/searchbar/searchbar.component';
import { TableComponent } from '@core/components/table/table.component';
import { Group } from '@core/models/group.model';
import { GroupsService } from '@core/services/groups.service';
import { UserService } from '@core/services/users.service';
import { pagedList } from '@core/utils/paged-list';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-groups',
  templateUrl: './groups.component.html',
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
export class GroupsComponent {
  private readonly userService = inject(UserService);
  private readonly groupsService = inject(GroupsService);

  protected readonly currentUser = computed(() => this.userService.currentUser());
  protected readonly groups = pagedList({
    load: (request) => this.groupsService.listGroups(request),
  });

  protected deleteGroup(id: Group['id']): void {
    this.groupsService.deleteGroup(id);
    this.groups.reload();
  }
}
