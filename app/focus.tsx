import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Pause, Play, Square, X } from 'lucide-react-native';
import { MiloMascot } from '@/components/MiloMascot';
import {
  completeFocusSessionRecord,
  startFocusSessionRecord,
} from '@/features/focus/focusRepository';
import { useBloomieStore } from '@/stores/useBloomieStore';
import { radii, spacing, typography, useTheme } from '@/theme';
import { FocusActivity, MascotState } from '@/types/domain';

const ACTIVITIES: {
  key: FocusActivity;
  label: string;
  miloState: MascotState;
}[] = [
  { key: 'reading', label: 'Reading', miloState: 'reading' },
  { key: 'studying', label: 'Studying', miloState: 'studying' },
  { key: 'working', label: 'Working', miloState: 'focus_mode' },
  { key: 'writing', label: 'Writing', miloState: 'writing' },
  { key: 'meditating', label: 'Meditating', miloState: 'meditating' },
];

export default function FocusBloomScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { user, preferences, mascot, refreshAll } = useBloomieStore();

  const [activity, setActivity] = useState<FocusActivity>('reading');
  const [plannedMinutes, setPlannedMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const startedAtRef = useRef<number | null>(null);

  const handleFinish = React.useCallback(
    async (completed: boolean) => {
      setIsRunning(false);
      if (user && sessionId) {
        const elapsedMin = Math.max(
          1,
          Math.round((plannedMinutes * 60 - secondsLeft) / 60),
        );
        await completeFocusSessionRecord({
          sessionId,
          userId: user.id,
          actualMinutes: completed ? plannedMinutes : elapsedMin,
          status: completed ? 'completed' : 'interrupted',
        });
        setSessionId(null);
        await refreshAll();
      }
      router.back();
    },
    [plannedMinutes, refreshAll, router, secondsLeft, sessionId, user],
  );

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          void handleFinish(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [handleFinish, isRunning]);

  const handleStart = async () => {
    if (!user) return;
    if (!sessionId) {
      const rec = await startFocusSessionRecord({
        userId: user.id,
        activity,
        plannedMinutes,
      });
      setSessionId(rec.id);
      startedAtRef.current = Date.now();
    }
    setIsRunning(true);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const miloState =
    ACTIVITIES.find((a) => a.key === activity)?.miloState ?? 'focus_mode';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Focus Bloom
          </Text>
          <Pressable onPress={() => router.back()}>
            <X size={24} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.center}>
          <MiloMascot
            species={mascot?.species}
            companionName={mascot?.name}
            state={isRunning ? miloState : 'idle'}
            size={170}
            reducedMotion={preferences?.reducedMotion ?? false}
          />
          <Text style={[styles.timerText, { color: colors.textPrimary }]}>
            {mins}:{secs}
          </Text>

          {!sessionId && (
            <>
              <View style={styles.chipRow}>
                {[10, 25, 45].map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => {
                      setPlannedMinutes(m);
                      setSecondsLeft(m * 60);
                    }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          plannedMinutes === m
                            ? colors.primary
                            : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          plannedMinutes === m
                            ? colors.primaryText
                            : colors.textPrimary,
                      }}
                    >
                      {m}m
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.chipRow}>
                {ACTIVITIES.map((a) => (
                  <Pressable
                    key={a.key}
                    onPress={() => setActivity(a.key)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor:
                          activity === a.key ? colors.primary : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          activity === a.key
                            ? colors.primaryText
                            : colors.textPrimary,
                        fontSize: 12,
                      }}
                    >
                      {a.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}

          <View style={styles.controls}>
            <Pressable
              onPress={isRunning ? () => setIsRunning(false) : handleStart}
              style={[styles.mainBtn, { backgroundColor: colors.primary }]}
            >
              {isRunning ? (
                <Pause size={22} color={colors.primaryText} />
              ) : (
                <Play size={22} color={colors.primaryText} />
              )}
              <Text
                style={{
                  color: colors.primaryText,
                  fontSize: 16,
                  fontFamily: typography.bodySemiBold,
                }}
              >
                {isRunning ? 'Pause' : 'Start Focus'}
              </Text>
            </Pressable>

            {sessionId && (
              <Pressable
                onPress={() => handleFinish(false)}
                style={[styles.stopBtn, { borderColor: colors.border }]}
              >
                <Square size={18} color={colors.textPrimary} />
                <Text style={{ color: colors.textPrimary }}>Finish</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, padding: spacing.xl },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 22, fontFamily: typography.headingFont },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  timerText: { fontSize: 54, fontFamily: typography.headingFont },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  controls: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  mainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
  },
  stopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
});
