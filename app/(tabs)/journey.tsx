import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Award, Clock, Flame, TrendingUp } from 'lucide-react-native';
import { Card } from '@/components/Card';
import {
  getGrowthInsights,
  GrowthInsightsSummary,
} from '@/features/insights/insightsService';
import { useBloomieStore } from '@/stores/useBloomieStore';
import { radii, spacing, typography, useTheme } from '@/theme';

export default function JourneyScreen() {
  const { colors } = useTheme();
  const { user, achievements, goals, lifetimeCompletions } = useBloomieStore();
  const [insights, setInsights] = useState<GrowthInsightsSummary | null>(null);

  useEffect(() => {
    if (!user) return;
    getGrowthInsights(user.id).then(setInsights);
  }, [user, lifetimeCompletions]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
          Your Journey
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Personal growth over time—compared only against your own path.
        </Text>

        {/* Key Metrics */}
        <View style={styles.grid}>
          <Card style={styles.metricCard} padding="md">
            <Flame size={20} color={colors.primary} />
            <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
              {insights?.sevenDayRate ?? 0}%
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              7-Day Consistency
            </Text>
          </Card>
          <Card style={styles.metricCard} padding="md">
            <TrendingUp size={20} color={colors.primary} />
            <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
              {insights?.thirtyDayRate ?? 0}%
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              30-Day Consistency
            </Text>
          </Card>
          <Card style={styles.metricCard} padding="md">
            <Award size={20} color={colors.primary} />
            <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
              {insights?.lifetimeCompletions ?? lifetimeCompletions}
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Lifetime Blooms
            </Text>
          </Card>
          <Card style={styles.metricCard} padding="md">
            <Clock size={20} color={colors.primary} />
            <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
              {insights?.totalFocusMinutes ?? 0}m
            </Text>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Focus Bloom Time
            </Text>
          </Card>
        </View>

        {/* 28-Day Activity Heatmap */}
        <Card>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            28-Day Activity Heatmap
          </Text>
          <View style={styles.heatmapGrid}>
            {(insights?.heatmapDays ?? []).map((day) => {
              const bg =
                day.count === 0
                  ? colors.surfaceAlt
                  : day.count === 1
                    ? colors.secondary
                    : colors.primary;
              return (
                <View
                  key={day.date}
                  accessibilityLabel={`${day.date}: ${day.count} blooms`}
                  style={[styles.heatCell, { backgroundColor: bg }]}
                />
              );
            })}
          </View>
        </Card>

        {/* Then & Now */}
        <Card
          style={{
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.accentLavender,
          }}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Then & Now
          </Text>
          <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
            {insights?.thenAndNow.message ??
              'Keep building your rhythm to unlock Then & Now comparisons.'}
          </Text>
        </Card>

        {/* Goals */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Personal Goals
        </Text>
        {goals.length === 0 ? (
          <Card>
            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
              No personal goals yet. Add one in the Plan tab to link it to a
              plant in your Bloom Garden.
            </Text>
          </Card>
        ) : (
          goals.map((g) => {
            const pct = Math.min(
              100,
              Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100),
            );
            return (
              <Card key={g.id} padding="md">
                <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                  {g.title}
                </Text>
                <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                  {g.currentValue}/{g.targetValue} {g.unit} ({pct}%) · {g.horizon}
                </Text>
                <View
                  style={[styles.barTrack, { backgroundColor: colors.surfaceAlt }]}
                >
                  <View
                    style={[
                      styles.barFill,
                      { backgroundColor: colors.primary, width: `${pct}%` },
                    ]}
                  />
                </View>
              </Card>
            );
          })
        )}

        {/* Permanent Achievements */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          My Growth Milestones
        </Text>
        {achievements.length === 0 ? (
          <Card>
            <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
              Complete your first Daily Bloom to earn your first permanent
              milestone.
            </Text>
          </Card>
        ) : (
          achievements.map((a) => (
            <Card key={a.id} padding="md">
              <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                {a.title}
              </Text>
              <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                {a.description}
              </Text>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  pageTitle: { fontSize: 26, fontFamily: typography.headingFont },
  subtitle: { fontSize: 14, fontFamily: typography.bodyFont, marginBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metricCard: { width: '48%', gap: 4 },
  metricValue: { fontSize: 22, fontFamily: typography.headingFont },
  metricLabel: { fontSize: 12, fontFamily: typography.bodyFont },
  cardTitle: {
    fontSize: 16,
    fontFamily: typography.headingFont,
    marginBottom: spacing.sm,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heatCell: { width: 28, height: 28, borderRadius: 7 },
  bodyText: { fontSize: 14, lineHeight: 20 },
  sectionTitle: { fontSize: 18, fontFamily: typography.headingFont, marginTop: 4 },
  itemTitle: { fontSize: 15, fontFamily: typography.bodySemiBold },
  itemSub: { fontSize: 12, marginTop: 2 },
  barTrack: {
    height: 7,
    borderRadius: radii.pill,
    overflow: 'hidden',
    marginTop: 8,
  },
  barFill: { height: '100%', borderRadius: radii.pill },
});
