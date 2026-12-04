import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  BookOpen,
  Brain,
  Cpu,
  Download,
  Palette,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { Card } from '@/components/Card';
import {
  COMPANION_CATALOG,
  normalizeSpecies,
  validateCompanionName,
} from '@/features/companion/companionCatalog';
import {
  createJournalEntry,
  listJournalEntries,
  MILO_JOURNAL_PROMPTS,
} from '@/features/journal/journalRepository';
import {
  deleteMemory,
  listMemories,
  resetLearnedPersonalization,
  updateMemoryStatus,
} from '@/features/memory/memoryEngine';
import {
  deleteAllUserData,
  exportAllUserData,
} from '@/security/dataPortability';
import { localAiProvider } from '@/services/localAiProvider';
import {
  getLocalAIPreferences,
  listLocalModels,
  LocalAIPreferences,
  LocalModelCatalogEntry,
  updateLocalAIPreferences,
} from '@/services/modelManager';
import { useBloomieStore } from '@/stores/useBloomieStore';
import { radii, spacing, ThemeMode, typography, useTheme } from '@/theme';
import { JournalEntry, PersonalMemory } from '@/types/domain';

export default function MeScreen() {
  const { colors } = useTheme();
  const {
    user,
    profile,
    preferences,
    consents,
    mascot,
    setPreferences,
    setConsents,
    setMascot,
    initialize,
  } = useBloomieStore();

  const [memories, setMemories] = useState<PersonalMemory[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [journalText, setJournalText] = useState('');
  const [exportPreview, setExportPreview] = useState<string | null>(null);
  const [companionNameInput, setCompanionNameInput] = useState(
    mascot?.name ?? 'Milo',
  );
  const [aiStatusText, setAiStatusText] = useState('Checking compatibility...');
  const [localModels, setLocalModels] = useState<LocalModelCatalogEntry[]>([]);
  const [localAiPrefs, setLocalAiPrefs] = useState<LocalAIPreferences | null>(
    null,
  );

  const activePrompt = MILO_JOURNAL_PROMPTS[0];

  const loadPersonalData = React.useCallback(async () => {
    if (!user) return;
    const [mems, jrn, avail, models, aiPrefs] = await Promise.all([
      listMemories(user.id),
      listJournalEntries(user.id),
      localAiProvider.checkAvailability(),
      listLocalModels(),
      getLocalAIPreferences(user.id),
    ]);
    setMemories(mems);
    setJournals(jrn);
    setAiStatusText(`${avail.status.replace(/_/g, ' ')} · ${avail.reason}`);
    setLocalModels(models);
    setLocalAiPrefs(aiPrefs);
  }, [user]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!mounted) return;
      await loadPersonalData();
    })();
    return () => {
      mounted = false;
    };
  }, [loadPersonalData]);

  const handleSaveJournal = async () => {
    if (!user || !journalText.trim()) return;
    await createJournalEntry({
      userId: user.id,
      prompt: activePrompt,
      content: journalText.trim(),
    });
    setJournalText('');
    await loadPersonalData();
  };

  const handleExport = async () => {
    if (!user) return;
    const archive = await exportAllUserData(user.id);
    const json = JSON.stringify(archive, null, 2);
    setExportPreview(
      `Exported ${archive.habits.length} habits, ${archive.habitEvents.length} events, ${archive.personalMemories.length} memories (${json.length} bytes).`,
    );
  };

  const handleDeleteAll = () => {
    if (!user) return;
    Alert.alert(
      'Delete All Bloomie Data',
      'This permanently removes all local habits, memories, and journal entries.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: async () => {
            await deleteAllUserData(user.id);
            await initialize();
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
          {profile?.displayName ?? 'Friend'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {user?.isGuest ? 'Guest Mode (100% Local)' : user?.email}
        </Text>

        {/* My Companion — Switch Animal & Rename */}
        <Card>
          <View style={styles.rowHeader}>
            <Sparkles size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              My Companion
            </Text>
          </View>
          <Text style={[styles.itemSub, { color: colors.textSecondary, marginBottom: 8 }]}>
            Switch animal or rename anytime—your memories, habits, and garden
            stay intact.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {COMPANION_CATALOG.map((c) => {
              const active = normalizeSpecies(mascot?.species ?? 'red_panda') === c.species;
              return (
                <Pressable
                  key={c.species}
                  onPress={() => setMascot({ species: c.species })}
                  style={[
                    styles.modeBtn,
                    {
                      flex: 0,
                      paddingHorizontal: 12,
                      backgroundColor: active ? colors.primary : colors.surfaceAlt,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? colors.primaryText : colors.textPrimary,
                      fontSize: 12,
                      fontFamily: typography.bodySemiBold,
                    }}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.rowGap}>
            <TextInput
              value={companionNameInput}
              onChangeText={setCompanionNameInput}
              placeholder="Companion name"
              placeholderTextColor={colors.textMuted}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
                color: colors.textPrimary,
                borderRadius: radii.md,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}
            />
            <Pressable
              onPress={() => {
                const check = validateCompanionName(companionNameInput);
                if (check.valid) {
                  void setMascot({ name: check.sanitized });
                }
              }}
              style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingHorizontal: 16 }]}
            >
              <Text style={{ color: colors.primaryText, fontSize: 13, fontFamily: typography.bodySemiBold }}>
                Rename
              </Text>
            </Pressable>
          </View>
        </Card>

        {/* AI Intelligence (On-Device Model Manager) */}
        <Card>
          <View style={styles.rowHeader}>
            <Cpu size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              AI Intelligence (On-Device)
            </Text>
          </View>
          <Text style={[styles.itemSub, { color: colors.textSecondary, marginBottom: 8 }]}>
            {aiStatusText}
          </Text>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
              On-Device AI Enabled
            </Text>
            <Switch
              value={localAiPrefs?.localAiEnabled ?? true}
              onValueChange={async (v) => {
                if (!user) return;
                await updateLocalAIPreferences(user.id, { localAiEnabled: v });
                await loadPersonalData();
              }}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
              Wi-Fi Only Model Downloads
            </Text>
            <Switch
              value={localAiPrefs?.wifiOnlyDownloads ?? true}
              onValueChange={async (v) => {
                if (!user) return;
                await updateLocalAIPreferences(user.id, { wifiOnlyDownloads: v });
                await loadPersonalData();
              }}
            />
          </View>
          {localModels.map((m) => (
            <View
              key={m.modelId}
              style={{
                borderTopWidth: 1,
                borderTopColor: colors.border,
                paddingTop: 6,
                marginTop: 6,
              }}
            >
              <Text style={{ color: colors.textPrimary, fontSize: 13, fontFamily: typography.bodySemiBold }}>
                {m.displayName}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
                {m.sizeMb > 0 ? `${m.sizeMb} MB · ` : 'System/Built-in · '}
                Min RAM: {m.minRamGb} GB · {m.licenseName}
              </Text>
            </View>
          ))}
        </Card>

        {/* Appearance Selector */}
        <Card>
          <View style={styles.rowHeader}>
            <Palette size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Appearance
            </Text>
          </View>
          <View style={styles.rowGap}>
            {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => {
              const active = preferences?.themeMode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => setPreferences({ themeMode: mode })}
                  style={[
                    styles.modeBtn,
                    {
                      backgroundColor: active
                        ? colors.primary
                        : colors.surfaceAlt,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? colors.primaryText : colors.textPrimary,
                      textTransform: 'capitalize',
                      fontFamily: typography.bodySemiBold,
                    }}
                  >
                    {mode === 'system' ? 'Automatic' : mode}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
              Reduced Motion
            </Text>
            <Switch
              value={preferences?.reducedMotion ?? false}
              onValueChange={(v) => setPreferences({ reducedMotion: v })}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
              Haptic Feedback
            </Text>
            <Switch
              value={preferences?.hapticsEnabled ?? true}
              onValueChange={(v) => setPreferences({ hapticsEnabled: v })}
            />
          </View>
        </Card>

        {/* Bloom Notes — Private Journal */}
        <Card>
          <View style={styles.rowHeader}>
            <BookOpen size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Bloom Notes (Private Journal)
            </Text>
          </View>
          <Text style={[styles.promptText, { color: colors.textSecondary }]}>
            Milo’s prompt: “{activePrompt}”
          </Text>
          <TextInput
            value={journalText}
            onChangeText={setJournalText}
            multiline
            placeholder="Write your reflection..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.textArea,
              {
                color: colors.textPrimary,
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
              },
            ]}
          />
          <Pressable
            onPress={handleSaveJournal}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={{ color: colors.primaryText, fontFamily: typography.bodySemiBold }}>
              Save Private Note
            </Text>
          </Pressable>
          {journals.slice(0, 3).map((j) => (
            <View
              key={j.id}
              style={[styles.noteItem, { borderTopColor: colors.border }]}
            >
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                {j.entryDate}
              </Text>
              <Text style={{ color: colors.textPrimary, fontSize: 14, marginTop: 2 }}>
                {j.content}
              </Text>
            </View>
          ))}
        </Card>

        {/* My Memory — Privacy & Memory Management Center */}
        <Card>
          <View style={styles.rowHeader}>
            <Brain size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              My Memory
            </Text>
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
              Bloom Memory Engine
            </Text>
            <Switch
              value={consents?.memoryEnabled ?? true}
              onValueChange={(v) => setConsents({ memoryEnabled: v })}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
              Journal Personalization
            </Text>
            <Switch
              value={consents?.journalPersonalizationEnabled ?? false}
              onValueChange={(v) =>
                setConsents({ journalPersonalizationEnabled: v })
              }
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
              External AI Coaching (Opt-in)
            </Text>
            <Switch
              value={consents?.externalAiEnabled ?? false}
              onValueChange={(v) => setConsents({ externalAiEnabled: v })}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
              Proactive Bloom Pulse
            </Text>
            <Switch
              value={preferences?.proactiveCoachingEnabled ?? true}
              onValueChange={(v) =>
                setPreferences({ proactiveCoachingEnabled: v })
              }
            />
          </View>

          {memories.length === 0 ? (
            <Text style={[styles.itemSub, { color: colors.textSecondary, marginTop: 8 }]}>
              No personal memories recorded yet.
            </Text>
          ) : (
            memories.map((m) => (
              <View
                key={m.id}
                style={[styles.memoryCard, { borderColor: colors.border }]}
              >
                <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                  {m.title} ({m.confirmationStatus})
                </Text>
                <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                  {m.summary}
                </Text>
                <View style={styles.memActions}>
                  <Pressable
                    onPress={async () => {
                      await updateMemoryStatus(m.id, 'confirmed');
                      await loadPersonalData();
                    }}
                  >
                    <Text style={{ color: colors.primary, fontSize: 12 }}>
                      Confirm
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={async () => {
                      await deleteMemory(m.id);
                      await loadPersonalData();
                    }}
                  >
                    <Text style={{ color: colors.danger, fontSize: 12 }}>
                      Delete
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}

          <Pressable
            onPress={async () => {
              if (!user) return;
              await resetLearnedPersonalization(user.id);
              await loadPersonalData();
            }}
            style={[styles.outlineBtn, { borderColor: colors.border }]}
          >
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              Reset Learned Personalization
            </Text>
          </Pressable>
        </Card>

        {/* Data Portability & Deletion */}
        <Card>
          <View style={styles.rowHeader}>
            <Shield size={18} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Privacy & Data Control
            </Text>
          </View>
          <View style={styles.rowGap}>
            <Pressable
              onPress={handleExport}
              style={[styles.outlineBtn, { flex: 1, borderColor: colors.border }]}
            >
              <Download size={15} color={colors.primary} />
              <Text style={{ color: colors.textPrimary, fontSize: 13 }}>
                Export JSON
              </Text>
            </Pressable>
            <Pressable
              onPress={handleDeleteAll}
              style={[styles.outlineBtn, { flex: 1, borderColor: colors.danger }]}
            >
              <Trash2 size={15} color={colors.danger} />
              <Text style={{ color: colors.danger, fontSize: 13 }}>
                Delete Data
              </Text>
            </Pressable>
          </View>
          {exportPreview && (
            <Text style={[styles.itemSub, { color: colors.primary, marginTop: 8 }]}>
              {exportPreview}
            </Text>
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  pageTitle: { fontSize: 26, fontFamily: typography.headingFont },
  subtitle: { fontSize: 13, marginBottom: 4 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  cardTitle: { fontSize: 17, fontFamily: typography.headingFont },
  rowGap: { flexDirection: 'row', gap: spacing.sm },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  switchLabel: { fontSize: 14, fontFamily: typography.bodyMedium },
  promptText: { fontSize: 13, fontStyle: 'italic', marginBottom: 8 },
  textArea: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: spacing.sm,
  },
  primaryBtn: {
    paddingVertical: 11,
    borderRadius: radii.md,
    alignItems: 'center',
  },
  noteItem: {
    borderTopWidth: 1,
    paddingTop: 8,
    marginTop: 10,
  },
  memoryCard: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: 8,
  },
  itemTitle: { fontSize: 14, fontFamily: typography.bodySemiBold },
  itemSub: { fontSize: 12, marginTop: 2 },
  memActions: { flexDirection: 'row', gap: 16, marginTop: 8 },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    marginTop: 10,
  },
});
