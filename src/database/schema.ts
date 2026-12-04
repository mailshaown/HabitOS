export const SCHEMA_VERSION = 3;

export const MIGRATION_V1_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  auth_provider TEXT NOT NULL DEFAULT 'guest',
  email TEXT,
  is_guest INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT 'Friend',
  priorities_json TEXT NOT NULL DEFAULT '[]',
  challenges_json TEXT NOT NULL DEFAULT '[]',
  daily_available_minutes INTEGER NOT NULL DEFAULT 15,
  preferred_routines_json TEXT NOT NULL DEFAULT '[]',
  onboarding_completed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_preferences (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  theme_mode TEXT NOT NULL DEFAULT 'system',
  reduced_motion INTEGER NOT NULL DEFAULT 0,
  sound_enabled INTEGER NOT NULL DEFAULT 1,
  haptics_enabled INTEGER NOT NULL DEFAULT 1,
  mascot_personality TEXT NOT NULL DEFAULT 'gentle_companion',
  communication_frequency TEXT NOT NULL DEFAULT 'balanced',
  animation_frequency TEXT NOT NULL DEFAULT 'balanced',
  proactive_coaching_enabled INTEGER NOT NULL DEFAULT 1,
  biometric_lock_enabled INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_consents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  memory_enabled INTEGER NOT NULL DEFAULT 1,
  profile_memory_enabled INTEGER NOT NULL DEFAULT 1,
  behavioral_memory_enabled INTEGER NOT NULL DEFAULT 1,
  achievement_memory_enabled INTEGER NOT NULL DEFAULT 1,
  reflection_memory_enabled INTEGER NOT NULL DEFAULT 0,
  adaptive_memory_enabled INTEGER NOT NULL DEFAULT 1,
  journal_personalization_enabled INTEGER NOT NULL DEFAULT 0,
  external_ai_enabled INTEGER NOT NULL DEFAULT 0,
  cloud_sync_enabled INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  horizon TEXT NOT NULL DEFAULT 'monthly',
  category TEXT NOT NULL DEFAULT 'personal_development',
  target_value REAL NOT NULL DEFAULT 1,
  current_value REAL NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'milestones',
  target_date TEXT,
  plant_species TEXT,
  is_completed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS goal_milestones (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  target_value REAL NOT NULL DEFAULT 1,
  is_completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS habits (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'personal_development',
  polarity TEXT NOT NULL DEFAULT 'build',
  target_type TEXT NOT NULL DEFAULT 'boolean',
  target_value REAL NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'times',
  recurrence_type TEXT NOT NULL DEFAULT 'daily',
  recurrence_days_json TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
  scheduled_time TEXT,
  is_flexible INTEGER NOT NULL DEFAULT 1,
  is_paused INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0,
  goal_id TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS habit_schedules (
  id TEXT PRIMARY KEY,
  habit_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  reminder_time TEXT,
  reminder_enabled INTEGER NOT NULL DEFAULT 0,
  days_of_week_json TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS habit_events (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  habit_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  event_date TEXT NOT NULL,
  event_type TEXT NOT NULL,
  value REAL NOT NULL DEFAULT 1,
  note TEXT,
  device_id TEXT NOT NULL DEFAULT 'local',
  created_at TEXT NOT NULL,
  FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_habit_events_habit_date ON habit_events(habit_id, event_date);
CREATE INDEX IF NOT EXISTS idx_habit_events_user_date ON habit_events(user_id, event_date);

CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'morning',
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  scheduled_time TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS routine_steps (
  id TEXT PRIMARY KEY,
  routine_id TEXT NOT NULL,
  habit_id TEXT,
  title TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL DEFAULT 5,
  step_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (routine_id) REFERENCES routines(id) ON DELETE CASCADE,
  FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS routine_events (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  routine_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  event_date TEXT NOT NULL,
  completed_step_ids_json TEXT NOT NULL DEFAULT '[]',
  is_full_completion INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (routine_id) REFERENCES routines(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS daily_check_ins (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  check_in_date TEXT NOT NULL,
  mood_score INTEGER NOT NULL DEFAULT 3,
  energy_score INTEGER NOT NULL DEFAULT 3,
  sleep_hours REAL,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS journal_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  entry_date TEXT NOT NULL,
  entry_type TEXT NOT NULL DEFAULT 'daily_reflection',
  prompt TEXT,
  content TEXT NOT NULL,
  mood_score INTEGER,
  energy_score INTEGER,
  tags_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS focus_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  habit_id TEXT,
  activity TEXT NOT NULL DEFAULT 'reading',
  planned_minutes INTEGER NOT NULL DEFAULT 25,
  actual_minutes INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  status TEXT NOT NULL DEFAULT 'running',
  distractions_count INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS water_logs (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  log_date TEXT NOT NULL,
  amount_ml INTEGER NOT NULL DEFAULT 250,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS personal_memories (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  structured_content_json TEXT NOT NULL DEFAULT '{}',
  confidence_score REAL NOT NULL DEFAULT 0.5,
  sensitivity TEXT NOT NULL DEFAULT 'standard',
  confirmation_status TEXT NOT NULL DEFAULT 'observed',
  retention_policy TEXT NOT NULL DEFAULT 'user_controlled',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS memory_source_references (
  id TEXT PRIMARY KEY,
  memory_id TEXT NOT NULL,
  source_table TEXT NOT NULL,
  source_record_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (memory_id) REFERENCES personal_memories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS behavioral_insights (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  insight_key TEXT NOT NULL,
  title TEXT NOT NULL,
  explanation TEXT NOT NULL,
  evidence_count INTEGER NOT NULL DEFAULT 0,
  confidence_score REAL NOT NULL DEFAULT 0.5,
  confirmation_status TEXT NOT NULL DEFAULT 'inferred',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS coaching_interactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'deterministic',
  prompt_summary TEXT NOT NULL,
  response_text TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS coaching_recommendations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  recommendation_type TEXT NOT NULL,
  habit_id TEXT,
  title TEXT NOT NULL,
  suggested_action TEXT NOT NULL,
  reason TEXT NOT NULL,
  evidence_refs_json TEXT NOT NULL DEFAULT '[]',
  confidence REAL NOT NULL DEFAULT 0.7,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS progress_snapshots (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  snapshot_date TEXT NOT NULL,
  period_type TEXT NOT NULL DEFAULT 'daily',
  scheduled_count INTEGER NOT NULL DEFAULT 0,
  completed_count INTEGER NOT NULL DEFAULT 0,
  partial_count INTEGER NOT NULL DEFAULT 0,
  rest_count INTEGER NOT NULL DEFAULT 0,
  focus_minutes INTEGER NOT NULL DEFAULT 0,
  completion_rate REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS achievement_events (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  achievement_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  unlocked_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mascot_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  species TEXT NOT NULL DEFAULT 'milo_red_panda',
  name TEXT NOT NULL DEFAULT 'Milo',
  equipped_outfit TEXT,
  equipped_accessory TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS mascot_inventory (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  item_key TEXT NOT NULL,
  item_type TEXT NOT NULL,
  title TEXT NOT NULL,
  unlocked_at TEXT NOT NULL,
  UNIQUE(user_id, item_key)
);

CREATE TABLE IF NOT EXISTS garden_environments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  theme_key TEXT NOT NULL DEFAULT 'cozy_meadow',
  seasonal_mode TEXT NOT NULL DEFAULT 'auto',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS garden_objects (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  object_key TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  position_x REAL NOT NULL DEFAULT 0.5,
  position_y REAL NOT NULL DEFAULT 0.5,
  is_placed INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS plant_progression (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  goal_id TEXT,
  species TEXT NOT NULL DEFAULT 'lavender',
  nickname TEXT NOT NULL DEFAULT 'Young Sprout',
  growth_stage INTEGER NOT NULL DEFAULT 1,
  total_growth_points INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS bloom_seed_transactions (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reference_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recovery_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  habit_id TEXT NOT NULL,
  original_target REAL NOT NULL,
  minimum_viable_title TEXT NOT NULL,
  minimum_viable_target REAL NOT NULL,
  reason TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS notification_preferences (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 1,
  morning_greeting_time TEXT NOT NULL DEFAULT '08:30',
  evening_reflection_time TEXT NOT NULL DEFAULT '20:30',
  quiet_hours_start TEXT NOT NULL DEFAULT '22:00',
  quiet_hours_end TEXT NOT NULL DEFAULT '07:00',
  max_daily_notifications INTEGER NOT NULL DEFAULT 3,
  show_sensitive_details_on_lock_screen INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS sync_queue (
  id TEXT PRIMARY KEY,
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  payload TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
`;


export const MIGRATION_V2_SQL = `
CREATE TABLE IF NOT EXISTS ai_conversations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  structured_response_json TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS agent_tasks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  conversation_id TEXT,
  task_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'running',
  working_context_json TEXT NOT NULL DEFAULT '{}',
  expires_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_task_steps (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  step_order INTEGER NOT NULL,
  capability TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (task_id) REFERENCES agent_tasks(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS agent_execution_runs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  conversation_id TEXT,
  intent TEXT NOT NULL,
  steps_count INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_tool_calls (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  authorization_level INTEGER NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_action_proposals (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  title TEXT NOT NULL,
  preview_text TEXT NOT NULL,
  proposal_hash TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_action_approvals (
  id TEXT PRIMARY KEY,
  proposal_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  proposal_hash TEXT NOT NULL,
  decision TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (proposal_id) REFERENCES agent_action_proposals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS agent_execution_results (
  id TEXT PRIMARY KEY,
  proposal_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_entity_table TEXT,
  created_entity_id TEXT,
  status TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_memory_references (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL,
  memory_id TEXT NOT NULL,
  relevance_score REAL NOT NULL DEFAULT 1.0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS memory_embeddings (
  id TEXT PRIMARY KEY,
  memory_id TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  keywords_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recommendation_feedback (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  recommendation_key TEXT NOT NULL,
  decision TEXT NOT NULL,
  context_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS learning_preferences (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  preference_key TEXT NOT NULL,
  preferred_value TEXT NOT NULL,
  rejected_values_json TEXT NOT NULL DEFAULT '[]',
  confidence REAL NOT NULL DEFAULT 0.7,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, preference_key)
);

CREATE TABLE IF NOT EXISTS user_coaching_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  preferred_style TEXT NOT NULL DEFAULT 'gentle_companion',
  voice_enabled INTEGER NOT NULL DEFAULT 0,
  voice_speed REAL NOT NULL DEFAULT 1.0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS proactive_agent_rules (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  rule_key TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  last_triggered_at TEXT,
  UNIQUE(user_id, rule_key)
);

CREATE TABLE IF NOT EXISTS scheduled_agent_jobs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  job_type TEXT NOT NULL,
  next_run_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled'
);

CREATE TABLE IF NOT EXISTS user_agent_permissions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  max_auto_level INTEGER NOT NULL DEFAULT 2,
  allow_habit_creation INTEGER NOT NULL DEFAULT 1,
  allow_plan_creation INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_usage_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  usage_date TEXT NOT NULL,
  provider TEXT NOT NULL,
  requests_count INTEGER NOT NULL DEFAULT 1,
  estimated_tokens INTEGER NOT NULL DEFAULT 0,
  UNIQUE(user_id, usage_date, provider)
);

CREATE TABLE IF NOT EXISTS agent_error_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  error_code TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_ai_consents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  voice_mic_granted INTEGER NOT NULL DEFAULT 0,
  proactive_pulse_enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bloom_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  objective TEXT NOT NULL,
  start_date TEXT NOT NULL,
  target_date TEXT NOT NULL,
  estimated_daily_minutes INTEGER NOT NULL DEFAULT 15,
  status TEXT NOT NULL DEFAULT 'active',
  review_frequency TEXT NOT NULL DEFAULT 'weekly',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bloom_plan_milestones (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  target_week INTEGER NOT NULL,
  is_completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  FOREIGN KEY (plan_id) REFERENCES bloom_plans(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS bloom_plan_reviews (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (plan_id) REFERENCES bloom_plans(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS daily_briefings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  briefing_date TEXT NOT NULL,
  kind TEXT NOT NULL,
  headline TEXT NOT NULL,
  summary TEXT NOT NULL,
  recommended_priority TEXT NOT NULL,
  estimated_minutes INTEGER NOT NULL DEFAULT 15,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, briefing_date, kind)
);

CREATE TABLE IF NOT EXISTS weekly_growth_reviews (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  week_start TEXT NOT NULL,
  summary TEXT NOT NULL,
  highlights_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS monthly_growth_stories (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  month_key TEXT NOT NULL,
  summary TEXT NOT NULL,
  highlights_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
`;


export const MIGRATION_V3_SQL = `
CREATE TABLE IF NOT EXISTS companion_species (
  species_key TEXT PRIMARY KEY,
  display_label TEXT NOT NULL,
  default_name TEXT NOT NULL,
  default_personality TEXT NOT NULL
);

INSERT OR IGNORE INTO companion_species (species_key, display_label, default_name, default_personality) VALUES
  ('red_panda', 'Red Panda', 'Milo', 'gentle_companion'),
  ('capybara', 'Capybara', 'Mochi', 'calm_mindfulness'),
  ('fox', 'Fox', 'Finn', 'energetic_motivator'),
  ('penguin', 'Penguin', 'Pip', 'balanced_companion'),
  ('rabbit', 'Rabbit', 'Luna', 'gentle_companion');

CREATE TABLE IF NOT EXISTS companion_change_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  previous_species TEXT NOT NULL,
  new_species TEXT NOT NULL,
  previous_name TEXT NOT NULL,
  new_name TEXT NOT NULL,
  changed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS local_ai_preferences (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  preferred_engine TEXT NOT NULL DEFAULT 'auto',
  local_ai_enabled INTEGER NOT NULL DEFAULT 1,
  wifi_only_downloads INTEGER NOT NULL DEFAULT 1,
  max_context_tokens INTEGER NOT NULL DEFAULT 1024,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS local_model_metadata (
  model_id TEXT PRIMARY KEY,
  family TEXT NOT NULL,
  display_name TEXT NOT NULL,
  platform TEXT NOT NULL,
  size_mb INTEGER NOT NULL,
  min_ram_gb INTEGER NOT NULL,
  license_name TEXT NOT NULL,
  version TEXT NOT NULL
);

INSERT OR IGNORE INTO local_model_metadata (model_id, family, display_name, platform, size_mb, min_ram_gb, license_name, version) VALUES
  ('gemini_nano_aicore', 'gemini_nano', 'Gemini Nano (Android AICore)', 'android', 0, 6, 'Google AICore System Managed', '1.0'),
  ('gemma_4_e2b_litert', 'gemma', 'Gemma 4 E2B (LiteRT-LM)', 'cross_platform', 2580, 6, 'Gemma Terms of Use', '4.0-E2B'),
  ('gemma_3n_e2b_litert', 'gemma', 'Gemma 3n E2B (LiteRT-LM)', 'cross_platform', 1950, 4, 'Gemma Terms of Use', '3n-E2B'),
  ('deterministic_guide', 'deterministic', 'Bloom Local Guide (Rule-Based)', 'all', 0, 1, 'Bloomie Built-in', '1.0');

CREATE TABLE IF NOT EXISTS local_model_installations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  model_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_downloaded',
  progress_pct INTEGER NOT NULL DEFAULT 0,
  local_path TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id, model_id)
);

-- Safe non-destructive migration of existing milo_red_panda profiles to red_panda
UPDATE mascot_profiles SET species = 'red_panda' WHERE species = 'milo_red_panda';
`;
