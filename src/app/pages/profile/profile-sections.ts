interface SettingsSectionBase {
  readonly id: string;
  readonly titleKey: string;
  readonly descriptionKey: string;
  readonly icon: string;
}

/** Apartado del menú de ajustes: navegable (`available`) o previsto pero aún sin activar (`upcoming`). */
export type SettingsSection =
  | (SettingsSectionBase & { readonly status: 'available'; readonly link: string })
  | (SettingsSectionBase & { readonly status: 'upcoming' });

export const SETTINGS_SECTIONS: readonly SettingsSection[] = [
  {
    id: 'account',
    titleKey: 'SETTINGS_ACCOUNT',
    descriptionKey: 'SETTINGS_ACCOUNT_DESCRIPTION',
    icon: 'user',
    status: 'available',
    link: 'account',
  },
  {
    id: 'security',
    titleKey: 'SETTINGS_SECURITY',
    descriptionKey: 'SETTINGS_SECURITY_DESCRIPTION',
    icon: 'lock',
    status: 'available',
    link: 'security',
  },
  {
    id: 'subscription',
    titleKey: 'SETTINGS_SUBSCRIPTION',
    descriptionKey: 'SETTINGS_SUBSCRIPTION_DESCRIPTION',
    icon: 'credit-card',
    status: 'available',
    link: 'subscription',
  },
  {
    id: 'notifications',
    titleKey: 'SETTINGS_NOTIFICATIONS',
    descriptionKey: 'SETTINGS_NOTIFICATIONS_DESCRIPTION',
    icon: 'bell',
    status: 'upcoming',
  },
  {
    id: 'team',
    titleKey: 'SETTINGS_TEAM',
    descriptionKey: 'SETTINGS_TEAM_DESCRIPTION',
    icon: 'user-group',
    status: 'upcoming',
  },
];
