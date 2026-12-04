import React, { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { HeartHandshake, MessageCircle, Sparkles, Sprout } from 'lucide-react-native';
import { Card } from '@/components/Card';
import { MiloMascot } from '@/components/MiloMascot';
import { getGardenState } from '@/features/garden/gardenRepository';
import {
  completeRecoveryStep,
  createRecoveryPlan,
  listActiveRecoveryPlans,
} from '@/features/recovery/rebloomService';
import {
  BLOOM_CATALOG,
  CatalogItem,
  listUnlockedInventory,
  purchaseCatalogItem,
} from '@/features/rewards/seedLedger';
import { useBloomieStore } from '@/stores/useBloomieStore';
import { radii, spacing, typography, useTheme } from '@/theme';
import {
  MascotInventoryItem,
  PlantProgression,
  RecoveryPlan,
} from '@/types/domain';
import { getTimeOfDayBucket } from '@/utilities/date';

export default function GardenScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    user,
    mascot,
    preferences,
    habits,
    seedBalance,
    miloStateOverride,
    setMascot,
    triggerMiloState,
    refreshAll,
  } = useBloomieStore();

  const [plants, setPlants] = useState<PlantProgression[]>([]);
  const [inventory, setInventory] = useState<MascotInventoryItem[]>([]);
  const [recoveryPlans, setRecoveryPlans] = useState<RecoveryPlan[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const timeBucket = getTimeOfDayBucket();

  const loadGarden = React.useCallback(async () => {
    if (!user) return;
    const [g, inv, rec] = await Promise.all([
      getGardenState(user.id),
      listUnlockedInventory(user.id),
      listActiveRecoveryPlans(user.id),
    ]);
    setPlants(g.plants);
    setInventory(inv);
    setRecoveryPlans(rec);
  }, [user]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!mounted) return;
      await loadGarden();
    })();
    return () => {
      mounted = false;
    };
  }, [loadGarden, seedBalance]);

  const unlockedKeys = new Set(inventory.map((i) => i.itemKey));

  const handleBuyOrEquip = async (item: CatalogItem) => {
    if (!user) return;
    if (unlockedKeys.has(item.itemKey)) {
      if (item.itemType === 'outfit') {
        await setMascot({
          equippedOutfit:
            mascot?.equippedOutfit === item.itemKey ? null : item.itemKey,
        });
      } else if (item.itemType === 'accessory') {
        await setMascot({
          equippedAccessory:
            mascot?.equippedAccessory === item.itemKey ? null : item.itemKey,
        });
      }
      return;
    }

    const res = await purchaseCatalogItem(user.id, item);
    if (res.ok) {
      triggerMiloState('celebrating', 2000);
      setStatusMessage(`Unlocked ${item.title}!`);
      await refreshAll();
      await loadGarden();
    } else {
      setStatusMessage(res.error ?? 'Could not unlock item');
    }
    setTimeout(() => setStatusMessage(null), 2500);
  };

  const handleStartReBloom = async () => {
    if (!user || habits.length === 0) return;
    await createRecoveryPlan({
      userId: user.id,
      habit: habits[0],
      reason: 'Gentle fresh start',
    });
    triggerMiloState('calm_recovery', 2400);
    await loadGarden();
  };

  const skyTint =
    timeBucket === 'night'
      ? '#1E2A33'
      : timeBucket === 'evening'
        ? '#F3D6C6'
        : colors.surfaceAlt;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.pageTitle, { color: colors.textPrimary }]}>
            Bloom Garden
          </Text>
          <View
            style={[
              styles.seedPill,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Sparkles size={15} color={colors.primary} />
            <Text style={[styles.seedText, { color: colors.textPrimary }]}>
              {seedBalance} Seeds
            </Text>
          </View>
        </View>

        {/* Interactive Companion World */}
        <Card style={[styles.worldCard, { backgroundColor: skyTint }]}>
          <Text
            style={[
              styles.worldMeta,
              {
                color:
                  timeBucket === 'night' ? '#D6E2E8' : colors.textSecondary,
              },
            ]}
          >
            {mascot?.name ?? 'Milo'}’s Meadow · {timeBucket} light
          </Text>
          <View style={styles.worldCenter}>
            <MiloMascot
              species={mascot?.species}
              companionName={mascot?.name}
              state={miloStateOverride ?? 'gardening'}
              size={150}
              reducedMotion={preferences?.reducedMotion ?? false}
              hapticsEnabled={preferences?.hapticsEnabled ?? true}
              equippedOutfit={mascot?.equippedOutfit}
              equippedAccessory={mascot?.equippedAccessory}
              onTap={() => triggerMiloState('waving', 1600)}
              onPet={() => triggerMiloState('dancing', 2000)}
            />
          </View>
          <View style={styles.plantRow}>
            {plants.map((p) => (
              <View
                key={p.id}
                style={[
                  styles.plantBadge,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Sprout size={15} color={colors.primary} />
                <Text style={{ color: colors.textPrimary, fontSize: 12 }}>
                  {p.nickname} · Stage {p.growthStage}/5
                </Text>
              </View>
            ))}
          </View>
          <Pressable
            onPress={() => router.push('/milo')}
            style={[
              styles.smallBtn,
              {
                backgroundColor: colors.primary,
                alignSelf: 'center',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                marginTop: 4,
              },
            ]}
          >
            <MessageCircle size={15} color={colors.primaryText} />
            <Text style={{ color: colors.primaryText, fontSize: 13, fontFamily: typography.bodySemiBold }}>
              Talk to {mascot?.name ?? 'Milo'}
            </Text>
          </Pressable>
          <Text
            style={[
              styles.nonPunitiveNote,
              {
                color:
                  timeBucket === 'night' ? '#B9C8D0' : colors.textSecondary,
              },
            ]}
          >
            Plants never wither here. Every step you take stays in your garden.
          </Text>
        </Card>

        {statusMessage && (
          <Card padding="sm" style={{ backgroundColor: colors.secondary }}>
            <Text style={{ color: '#151C19', textAlign: 'center', fontFamily: typography.bodySemiBold }}>
              {statusMessage}
            </Text>
          </Card>
        )}

        {/* ReBloom — Compassionate Recovery */}
        <Card>
          <View style={styles.rowHeader}>
            <HeartHandshake size={20} color={colors.primary} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              ReBloom — Fresh Starts
            </Text>
          </View>
          <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
            Life gets busy. ReBloom scales down one habit into a gentle minimum
            viable step while preserving all your past achievements.
          </Text>
          {recoveryPlans.length === 0 ? (
            <Pressable
              onPress={handleStartReBloom}
              style={[
                styles.actionBtn,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Text style={{ color: colors.primary, fontFamily: typography.bodySemiBold }}>
                Create a Gentle ReBloom Step
              </Text>
            </Pressable>
          ) : (
            recoveryPlans.map((plan) => (
              <View
                key={plan.id}
                style={[
                  styles.planBox,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                  {plan.minimumViableTitle}
                </Text>
                <Pressable
                  onPress={async () => {
                    if (!user) return;
                    await completeRecoveryStep({
                      planId: plan.id,
                      habitId: plan.habitId,
                      userId: user.id,
                    });
                    triggerMiloState('celebrating', 2000);
                    await refreshAll();
                  }}
                  style={[styles.smallBtn, { backgroundColor: colors.primary }]}
                >
                  <Text style={{ color: colors.primaryText, fontSize: 12, fontFamily: typography.bodySemiBold }}>
                    Complete Tiny Step (+12 Seeds)
                  </Text>
                </Pressable>
              </View>
            ))
          )}
        </Card>

        {/* Bloom Seeds Catalog & Milo Customization */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Garden & Milo Unlocks
        </Text>
        {BLOOM_CATALOG.map((item) => {
          const isUnlocked = unlockedKeys.has(item.itemKey);
          const isEquipped =
            mascot?.equippedOutfit === item.itemKey ||
            mascot?.equippedAccessory === item.itemKey;
          return (
            <Card key={item.itemKey} padding="md">
              <View style={styles.catalogRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.itemSub, { color: colors.textSecondary }]}>
                    {item.description}
                  </Text>
                </View>
                <Pressable
                  onPress={() => handleBuyOrEquip(item)}
                  style={[
                    styles.catalogBtn,
                    {
                      backgroundColor: isUnlocked
                        ? isEquipped
                          ? colors.primary
                          : colors.surfaceAlt
                        : colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color:
                        isUnlocked && !isEquipped
                          ? colors.textPrimary
                          : colors.primaryText,
                      fontSize: 12,
                      fontFamily: typography.bodySemiBold,
                    }}
                  >
                    {isUnlocked
                      ? isEquipped
                        ? 'Equipped'
                        : 'Equip'
                      : `${item.cost} Seeds`}
                  </Text>
                </Pressable>
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pageTitle: { fontSize: 26, fontFamily: typography.headingFont },
  seedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  seedText: { fontSize: 13, fontFamily: typography.bodySemiBold },
  worldCard: { alignItems: 'center', gap: spacing.sm },
  worldMeta: { fontSize: 12, textTransform: 'capitalize' },
  worldCenter: { paddingVertical: spacing.sm },
  plantRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  plantBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  nonPunitiveNote: { fontSize: 12, textAlign: 'center', marginTop: 4 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  cardTitle: { fontSize: 17, fontFamily: typography.headingFont },
  bodyText: { fontSize: 14, lineHeight: 20, marginBottom: spacing.sm },
  actionBtn: {
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  planBox: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 8,
    marginTop: 6,
  },
  smallBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.sm,
  },
  sectionTitle: { fontSize: 18, fontFamily: typography.headingFont, marginTop: 4 },
  catalogRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemTitle: { fontSize: 15, fontFamily: typography.bodySemiBold },
  itemSub: { fontSize: 12, marginTop: 2 },
  catalogBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
});
