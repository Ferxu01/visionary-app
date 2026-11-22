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
import { GroupsService } from '@core/services/groups.service';
import { TranslocoPipe } from '@jsverse/transloco';

/** Modelo del formulario de grupo (Signal Forms). */
interface GroupFormModel {
  name: string;
  subject: string;
}

@Component({
  selector: 'app-group-form',
  templateUrl: './group-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, FormRoot, IconComponent, LinkComponent, ModalComponent, TranslocoPipe],
})
export class GroupFormComponent implements ConfirmsLeave {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly groupsService = inject(GroupsService);

  private readonly unsavedChangesModal = viewChild.required<ModalComponent>('unsavedChangesModal');
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');

  /** El componente se crea de nuevo en cada ruta (`new` / `edit/:id`), así que basta con el snapshot. */
  private readonly groupId: Group['id'] | null = this.route.snapshot.paramMap.get('id');
  private readonly savedGroup = this.groupId ? this.groupsService.getGroup(this.groupId) : null;
  protected readonly isEditing = this.groupId !== null;

  protected readonly groupModel = signal<GroupFormModel>({
    name: this.savedGroup?.name ?? '',
    subject: this.savedGroup?.subject ?? '',
  });

  protected readonly groupForm = form(
    this.groupModel,
    (path) => {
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
    const { name, subject } = this.groupModel();
    const group = { name: name.trim(), subject: subject.trim() };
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
