import { getDatabase } from '@/database/client';
import {
  GardenEnvironment,
  MascotProfile,
  NotificationPreferences,
  User,
  UserConsents,
  UserPreferences,
  UserProfile,
} from '@/types/domain';
import { nowIso } from '@/utilities/date';
import { generateId } from '@/utilities/id';

export interface BootstrapUserBundle {
  user: User;
  profile: UserProfile;
  preferences: UserPreferences;
  consents: UserConsents;
  mascot: MascotProfile;
  garden: GardenEnvironment;
  notificationPrefs: NotificationPreferences;
}

export async function getOrCreateGuestUser(): Promise<BootstrapUserBundle> {
  const db = await getDatabase();
  const existingUser = await db.getFirstAsync<{
    id: string;
    auth_provider: 'guest' | 'supabase';
    email: string | null;
    is_guest: number;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    version: number;
  }>('SELECT * FROM users WHERE deleted_at IS NULL LIMIT 1;');

  if (existingUser) {
    return loadUserBundle(existingUser.id);
  }

  const ts = nowIso();
  const userId = generateId('usr');
  const profileId = generateId('prf');
  const prefId = generateId('pref');
  const consentId = generateId('cns');
  const mascotId = generateId('msc');
  const gardenId = generateId('grd');
  const notifId = generateId('ntf');
  const plantId = generateId('plt');

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO users (id, auth_provider, email, is_guest, created_at, updated_at, version)
       VALUES (?, 'guest', NULL, 1, ?, ?, 1);`,
      [userId, ts, ts],
    );
    await db.runAsync(
      `INSERT INTO user_profiles (id, user_id, display_name, priorities_json, challenges_json, daily_available_minutes, preferred_routines_json, onboarding_completed, created_at, updated_at, version)
       VALUES (?, ?, 'Friend', '[]', '[]', 15, '[]', 0, ?, ?, 1);`,
      [profileId, userId, ts, ts],
    );
    await db.runAsync(
      `INSERT INTO user_preferences (id, user_id, theme_mode, reduced_motion, sound_enabled, haptics_enabled, mascot_personality, communication_frequency, animation_frequency, proactive_coaching_enabled, biometric_lock_enabled, created_at, updated_at, version)
       VALUES (?, ?, 'system', 0, 1, 1, 'gentle_companion', 'balanced', 'balanced', 1, 0, ?, ?, 1);`,
      [prefId, userId, ts, ts],
    );
    await db.runAsync(
      `INSERT INTO user_consents (id, user_id, memory_enabled, profile_memory_enabled, behavioral_memory_enabled, achievement_memory_enabled, reflection_memory_enabled, adaptive_memory_enabled, journal_personalization_enabled, external_ai_enabled, cloud_sync_enabled, created_at, updated_at, version)
       VALUES (?, ?, 1, 1, 1, 1, 0, 1, 0, 0, 0, ?, ?, 1);`,
      [consentId, userId, ts, ts],
    );
    await db.runAsync(
      `INSERT INTO mascot_profiles (id, user_id, species, name, equipped_outfit, equipped_accessory, created_at, updated_at, version)
       VALUES (?, ?, 'red_panda', 'Milo', NULL, NULL, ?, ?, 1);`,
      [mascotId, userId, ts, ts],
    );
    await db.runAsync(
      `INSERT INTO garden_environments (id, user_id, theme_key, seasonal_mode, created_at, updated_at, version)
       VALUES (?, ?, 'cozy_meadow', 'auto', ?, ?, 1);`,
      [gardenId, userId, ts, ts],
    );
    await db.runAsync(
      `INSERT INTO plant_progression (id, user_id, goal_id, species, nickname, growth_stage, total_growth_points, created_at, updated_at, version)
       VALUES (?, ?, NULL, 'oak', 'Young Sprout', 1, 0, ?, ?, 1);`,
      [plantId, userId, ts, ts],
    );
    await db.runAsync(
      `INSERT INTO notification_preferences (id, user_id, enabled, morning_greeting_time, evening_reflection_time, quiet_hours_start, quiet_hours_end, max_daily_notifications, show_sensitive_details_on_lock_screen, created_at, updated_at, version)
       VALUES (?, ?, 1, '08:30', '20:30', '22:00', '07:00', 3, 0, ?, ?, 1);`,
      [notifId, userId, ts, ts],
    );
  });

  return loadUserBundle(userId);
}

export async function loadUserBundle(
  userId: string,
): Promise<BootstrapUserBundle> {
  const db = await getDatabase();

  const u = await db.getFirstAsync<any>(
    'SELECT * FROM users WHERE id = ?;',
    [userId],
  );
  const p = await db.getFirstAsync<any>(
    'SELECT * FROM user_profiles WHERE user_id = ?;',
    [userId],
  );
  const pr = await db.getFirstAsync<any>(
    'SELECT * FROM user_preferences WHERE user_id = ?;',
    [userId],
  );
  const c = await db.getFirstAsync<any>(
    'SELECT * FROM user_consents WHERE user_id = ?;',
    [userId],
  );
  const m = await db.getFirstAsync<any>(
    'SELECT * FROM mascot_profiles WHERE user_id = ?;',
    [userId],
  );
  const g = await db.getFirstAsync<any>(
    'SELECT * FROM garden_environments WHERE user_id = ?;',
    [userId],
  );
  const n = await db.getFirstAsync<any>(
    'SELECT * FROM notification_preferences WHERE user_id = ?;',
    [userId],
  );

  return {
    user: {
      id: u.id,
      authProvider: u.auth_provider,
      email: u.email,
      isGuest: Boolean(u.is_guest),
      createdAt: u.created_at,
      updatedAt: u.updated_at,
      deletedAt: u.deleted_at,
      version: u.version,
    },
    profile: {
      id: p.id,
      userId: p.user_id,
      displayName: p.display_name,
      priorities: JSON.parse(p.priorities_json),
      challenges: JSON.parse(p.challenges_json),
      dailyAvailableMinutes: p.daily_available_minutes,
      preferredRoutines: JSON.parse(p.preferred_routines_json),
      onboardingCompleted: Boolean(p.onboarding_completed),
      createdAt: p.created_at,
      updatedAt: p.updated_at,
      deletedAt: p.deleted_at,
      version: p.version,
    },
    preferences: {
      id: pr.id,
      userId: pr.user_id,
      themeMode: pr.theme_mode,
      reducedMotion: Boolean(pr.reduced_motion),
      soundEnabled: Boolean(pr.sound_enabled),
      hapticsEnabled: Boolean(pr.haptics_enabled),
      mascotPersonality: pr.mascot_personality,
      communicationFrequency: pr.communication_frequency,
      animationFrequency: pr.animation_frequency,
      proactiveCoachingEnabled: Boolean(pr.proactive_coaching_enabled),
      biometricLockEnabled: Boolean(pr.biometric_lock_enabled),
      createdAt: pr.created_at,
      updatedAt: pr.updated_at,
      deletedAt: pr.deleted_at,
      version: pr.version,
    },
    consents: {
      id: c.id,
      userId: c.user_id,
      memoryEnabled: Boolean(c.memory_enabled),
      profileMemoryEnabled: Boolean(c.profile_memory_enabled),
      behavioralMemoryEnabled: Boolean(c.behavioral_memory_enabled),
      achievementMemoryEnabled: Boolean(c.achievement_memory_enabled),
      reflectionMemoryEnabled: Boolean(c.reflection_memory_enabled),
      adaptiveMemoryEnabled: Boolean(c.adaptive_memory_enabled),
      journalPersonalizationEnabled: Boolean(c.journal_personalization_enabled),
      externalAiEnabled: Boolean(c.external_ai_enabled),
      cloudSyncEnabled: Boolean(c.cloud_sync_enabled),
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      deletedAt: c.deleted_at,
      version: c.version,
    },
    mascot: {
      id: m.id,
      userId: m.user_id,
      species: m.species,
      name: m.name,
      equippedOutfit: m.equipped_outfit,
      equippedAccessory: m.equipped_accessory,
      createdAt: m.created_at,
      updatedAt: m.updated_at,
      deletedAt: m.deleted_at,
      version: m.version,
    },
    garden: {
      id: g.id,
      userId: g.user_id,
      themeKey: g.theme_key,
      seasonalMode: g.seasonal_mode,
      createdAt: g.created_at,
      updatedAt: g.updated_at,
      deletedAt: g.deleted_at,
      version: g.version,
    },
    notificationPrefs: {
      id: n.id,
      userId: n.user_id,
      enabled: Boolean(n.enabled),
      morningGreetingTime: n.morning_greeting_time,
      eveningReflectionTime: n.evening_reflection_time,
      quietHoursStart: n.quiet_hours_start,
      quietHoursEnd: n.quiet_hours_end,
      maxDailyNotifications: n.max_daily_notifications,
      showSensitiveDetailsOnLockScreen: Boolean(
        n.show_sensitive_details_on_lock_screen,
      ),
      createdAt: n.created_at,
      updatedAt: n.updated_at,
      deletedAt: n.deleted_at,
      version: n.version,
    },
  };
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'priorities'
      | 'challenges'
      | 'dailyAvailableMinutes'
      | 'preferredRoutines'
      | 'onboardingCompleted'
    >
  >,
): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  const fields: string[] = ['updated_at = ?', 'version = version + 1'];
  const values: (string | number)[] = [ts];

  if (patch.displayName !== undefined) {
    fields.push('display_name = ?');
    values.push(patch.displayName);
  }
  if (patch.priorities !== undefined) {
    fields.push('priorities_json = ?');
    values.push(JSON.stringify(patch.priorities));
  }
  if (patch.challenges !== undefined) {
    fields.push('challenges_json = ?');
    values.push(JSON.stringify(patch.challenges));
  }
  if (patch.dailyAvailableMinutes !== undefined) {
    fields.push('daily_available_minutes = ?');
    values.push(patch.dailyAvailableMinutes);
  }
  if (patch.preferredRoutines !== undefined) {
    fields.push('preferred_routines_json = ?');
    values.push(JSON.stringify(patch.preferredRoutines));
  }
  if (patch.onboardingCompleted !== undefined) {
    fields.push('onboarding_completed = ?');
    values.push(patch.onboardingCompleted ? 1 : 0);
  }

  values.push(userId);
  await db.runAsync(
    `UPDATE user_profiles SET ${fields.join(', ')} WHERE user_id = ?;`,
    values,
  );
}

export async function updateUserPreferences(
  userId: string,
  patch: Partial<
    Pick<
      UserPreferences,
      | 'themeMode'
      | 'reducedMotion'
      | 'soundEnabled'
      | 'hapticsEnabled'
      | 'mascotPersonality'
      | 'communicationFrequency'
      | 'animationFrequency'
      | 'proactiveCoachingEnabled'
      | 'biometricLockEnabled'
    >
  >,
): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  const fields: string[] = ['updated_at = ?', 'version = version + 1'];
  const values: (string | number)[] = [ts];

  if (patch.themeMode !== undefined) {
    fields.push('theme_mode = ?');
    values.push(patch.themeMode);
  }
  if (patch.reducedMotion !== undefined) {
    fields.push('reduced_motion = ?');
    values.push(patch.reducedMotion ? 1 : 0);
  }
  if (patch.soundEnabled !== undefined) {
    fields.push('sound_enabled = ?');
    values.push(patch.soundEnabled ? 1 : 0);
  }
  if (patch.hapticsEnabled !== undefined) {
    fields.push('haptics_enabled = ?');
    values.push(patch.hapticsEnabled ? 1 : 0);
  }
  if (patch.mascotPersonality !== undefined) {
    fields.push('mascot_personality = ?');
    values.push(patch.mascotPersonality);
  }
  if (patch.communicationFrequency !== undefined) {
    fields.push('communication_frequency = ?');
    values.push(patch.communicationFrequency);
  }
  if (patch.animationFrequency !== undefined) {
    fields.push('animation_frequency = ?');
    values.push(patch.animationFrequency);
  }
  if (patch.proactiveCoachingEnabled !== undefined) {
    fields.push('proactive_coaching_enabled = ?');
    values.push(patch.proactiveCoachingEnabled ? 1 : 0);
  }
  if (patch.biometricLockEnabled !== undefined) {
    fields.push('biometric_lock_enabled = ?');
    values.push(patch.biometricLockEnabled ? 1 : 0);
  }

  values.push(userId);
  await db.runAsync(
    `UPDATE user_preferences SET ${fields.join(', ')} WHERE user_id = ?;`,
    values,
  );
}

export async function updateUserConsents(
  userId: string,
  patch: Partial<
    Pick<
      UserConsents,
      | 'memoryEnabled'
      | 'profileMemoryEnabled'
      | 'behavioralMemoryEnabled'
      | 'achievementMemoryEnabled'
      | 'reflectionMemoryEnabled'
      | 'adaptiveMemoryEnabled'
      | 'journalPersonalizationEnabled'
      | 'externalAiEnabled'
      | 'cloudSyncEnabled'
    >
  >,
): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  const fields: string[] = ['updated_at = ?', 'version = version + 1'];
  const values: (string | number)[] = [ts];

  const map: [keyof typeof patch, string][] = [
    ['memoryEnabled', 'memory_enabled'],
    ['profileMemoryEnabled', 'profile_memory_enabled'],
    ['behavioralMemoryEnabled', 'behavioral_memory_enabled'],
    ['achievementMemoryEnabled', 'achievement_memory_enabled'],
    ['reflectionMemoryEnabled', 'reflection_memory_enabled'],
    ['adaptiveMemoryEnabled', 'adaptive_memory_enabled'],
    ['journalPersonalizationEnabled', 'journal_personalization_enabled'],
    ['externalAiEnabled', 'external_ai_enabled'],
    ['cloudSyncEnabled', 'cloud_sync_enabled'],
  ];

  for (const [key, col] of map) {
    if (patch[key] !== undefined) {
      fields.push(`${col} = ?`);
      values.push(patch[key] ? 1 : 0);
    }
  }

  values.push(userId);
  await db.runAsync(
    `UPDATE user_consents SET ${fields.join(', ')} WHERE user_id = ?;`,
    values,
  );
}

export async function updateMascotProfile(
  userId: string,
  patch: Partial<
    Pick<
      MascotProfile,
      'species' | 'name' | 'equippedOutfit' | 'equippedAccessory'
    >
  >,
): Promise<void> {
  const db = await getDatabase();
  const ts = nowIso();
  const current = await db.getFirstAsync<{
    species: string;
    name: string;
  }>('SELECT species, name FROM mascot_profiles WHERE user_id = ?;', [userId]);

  const fields: string[] = ['updated_at = ?', 'version = version + 1'];
  const values: (string | null)[] = [ts];

  if (patch.species !== undefined) {
    fields.push('species = ?');
    values.push(patch.species);
  }
  if (patch.name !== undefined) {
    fields.push('name = ?');
    values.push(patch.name);
  }
  if (patch.equippedOutfit !== undefined) {
    fields.push('equipped_outfit = ?');
    values.push(patch.equippedOutfit);
  }
  if (patch.equippedAccessory !== undefined) {
    fields.push('equipped_accessory = ?');
    values.push(patch.equippedAccessory);
  }

  values.push(userId);
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE mascot_profiles SET ${fields.join(', ')} WHERE user_id = ?;`,
      values,
    );

    if (
      current &&
      ((patch.species !== undefined && patch.species !== current.species) ||
        (patch.name !== undefined && patch.name !== current.name))
    ) {
      await db.runAsync(
        `INSERT INTO companion_change_history (id, user_id, previous_species, new_species, previous_name, new_name, changed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          generateId('cch'),
          userId,
          current.species,
          patch.species ?? current.species,
          current.name,
          patch.name ?? current.name,
          ts,
        ],
      );
    }
  });
}
