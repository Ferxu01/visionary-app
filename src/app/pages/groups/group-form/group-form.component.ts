import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormField, FormRoot, form, required, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { IconComponent } from '@core/components/icon/icon.component';
import { LinkComponent } from '@core/components/link/link.component';
import { ModalComponent } from '@core/components/modal/modal.component';
import type { ConfirmsLeave } from '@core/guards/can-deactivate.guard';
import type { Group } from '@core/models/group.model';
import { CanDirective } from '@core/directives/can.directive';
import { GroupsService } from '@core/services/groups.service';
import { PermissionService } from '@core/services/roles/permission.service';
import { UserService } from '@core/services/users.service';
import { TranslocoPipe } from '@jsverse/transloco';

/** Modelo del formulario de grupo (Signal Forms). */
interface GroupFormModel {
  name: string;
  subject: string;
  /** Solo lo elige quien puede asignar profesor. */
  teacherId: string;
}

@Component({
  selector: 'app-group-form',
  templateUrl: './group-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CanDirective,
    FormField,
    FormRoot,
    IconComponent,
    LinkComponent,
    ModalComponent,
    TranslocoPipe,
  ],
})
export class GroupFormComponent implements ConfirmsLeave {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly groupsService = inject(GroupsService);
  private readonly permissionService = inject(PermissionService);
  private readonly userService = inject(UserService);

  private readonly unsavedChangesModal = viewChild.required<ModalComponent>('unsavedChangesModal');
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');

  /** El componente se crea de nuevo en cada ruta (`new` / `edit/:id`), así que basta con el snapshot. */
  private readonly groupId: Group['id'] | null = this.route.snapshot.paramMap.get('id');
  private readonly savedGroup = this.groupId ? this.groupsService.getGroup(this.groupId) : null;
  protected readonly isEditing = this.groupId !== null;

  /** Profesores elegibles, más el actual del grupo aunque no tenga ese rol (p. ej. un `Admin`). */
  protected readonly teachers = this.userService
    .getUsers()
    .filter((user) => user.rol === 'Teacher' || user.id === this.savedGroup?.teacherId);

  protected readonly groupModel = signal<GroupFormModel>({
    name: this.savedGroup?.name ?? '',
    subject: this.savedGroup?.subject ?? '',
    teacherId: this.savedGroup?.teacherId ?? '',
  });

  protected readonly groupForm = form(
    this.groupModel,
    (path) => {
      required(path.teacherId, {
        when: () => this.permissionService.can('groups:assignTeacher'),
      });
      required(path.name);
      validate(path.name, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
      required(path.subject);
      validate(path.subject, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
    },
    {
      // `[formRoot]` marca todo como tocado al enviar y solo ejecuta la acción si es válido.
      submission: {
        action: async () => {
          this.saveGroup();
          // Lo guardado deja de contar como cambio pendiente: se sale sin confirmar.
          this.groupForm().reset();
          this.returnToGroups();
          return undefined;
        },
      },
    },
  );

  constructor() {
    // Editar un grupo que no existe: se vuelve al listado.
    if (this.groupId && !this.savedGroup) {
      this.returnToGroups();
    }

    // El formulario es el contenido principal de la página: se empieza a escribir sin hacer clic.
    afterNextRender(() => this.nameInput().nativeElement.focus());
  }

  canLeave(): boolean | Promise<boolean> {
    return !this.groupForm().dirty() || this.unsavedChangesModal().ask();
  }

  protected onCancel(): void {
    this.returnToGroups();
  }

  private saveGroup(): void {
    const { name, subject, teacherId } = this.groupModel();
    const group = { name: name.trim(), subject: subject.trim(), teacherId };
    if (this.groupId) {
      this.groupsService.editGroup(this.groupId, group);
      return;
    }
    this.groupsService.addGroup({ id: crypto.randomUUID(), ...group, students: [] });
  }

  private returnToGroups(): void {
    this.router.navigate(['/groups']);
  }
}
