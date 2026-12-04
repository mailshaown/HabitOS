import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Send, Volume2, VolumeX, X } from 'lucide-react-native';
import { Card } from '@/components/Card';
import { MiloMascot } from '@/components/MiloMascot';
import {
  getOrCreateConversation,
  listConversationMessages,
  orchestrateMiloTurn,
} from '@/features/agent/bloomAgentEngine';
import {
  approveAndExecuteProposal,
  rejectProposal,
} from '@/features/agent/toolRegistry';
import { speakMiloMessage } from '@/services/voiceService';
import { useBloomieStore } from '@/stores/useBloomieStore';
import { radii, spacing, typography, useTheme } from '@/theme';
import { AIMessage, AgentActionProposal } from '@/types/ai';
import { MascotState } from '@/types/domain';

const SUGGESTED_PROMPTS = [
  'What should I focus on today?',
  'I want to read for 15 minutes every evening at 8 PM',
  'Create a morning routine for me',
  'Create a 90-day personal improvement plan',
  'How have I improved?',
  'What do you remember about me?',
];

export default function TalkToMiloScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { user, consents, preferences, mascot, refreshAll } = useBloomieStore();

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState('');
  const [miloState, setMiloState] = useState<MascotState>('greeting');
  const [voiceOn, setVoiceOn] = useState(false);
  const [resolvedProposals, setResolvedProposals] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    (async () => {
      const conv = await getOrCreateConversation(user.id);
      const msgs = await listConversationMessages(conv.id, user.id);
      if (!mounted) return;
      setConversationId(conv.id);
      setMessages(msgs);
    })();
    return () => {
      mounted = false;
    };
  }, [user]);

  const handleSend = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || !user || !consents) return;
    if (!textOverride) setInput('');
    setMiloState('thinking');

    const { conversation, response } = await orchestrateMiloTurn({
      userId: user.id,
      userMessage: text,
      consents,
      conversationId: conversationId ?? undefined,
      companionName: mascot?.name,
      companionSpecies: mascot?.species,
    });

    setConversationId(conversation.id);
    setMiloState(response.animationIntent);
    const updated = await listConversationMessages(conversation.id, user.id);
    setMessages(updated);

    if (voiceOn) {
      speakMiloMessage(response.message, {
        enabled: true,
        speakingSpeed: 1.0,
        autoPlayResponses: true,
      });
    }
  };

  const handleApprove = async (proposal: AgentActionProposal) => {
    if (!user) return;
    const res = await approveAndExecuteProposal({
      proposalId: proposal.id,
      actorUserId: user.id,
      expectedHash: proposal.proposalHash,
    });
    setResolvedProposals((prev) => ({
      ...prev,
      [proposal.id]: res.ok ? `✓ ${res.message}` : res.message,
    }));
    setMiloState('celebrating');
    await refreshAll();
  };

  const handleReject = async (proposal: AgentActionProposal) => {
    if (!user) return;
    await rejectProposal({
      proposalId: proposal.id,
      actorUserId: user.id,
    });
    setResolvedProposals((prev) => ({
      ...prev,
      [proposal.id]: 'Skipped — Milo noted your preference.',
    }));
    setMiloState('listening');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.topBar}>
          <View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              Talk to {mascot?.name ?? 'Milo'}
            </Text>
            <Text style={[styles.badge, { color: colors.textSecondary }]}>
              On-Device Bloom Intelligence (100% Local)
            </Text>
          </View>
          <View style={styles.topActions}>
            <Pressable
              onPress={() => setVoiceOn((v) => !v)}
              accessibilityLabel="Toggle companion voice playback"
              style={styles.iconBtn}
            >
              {voiceOn ? (
                <Volume2 size={20} color={colors.primary} />
              ) : (
                <VolumeX size={20} color={colors.textMuted} />
              )}
            </Pressable>
            <Pressable
              onPress={() => router.back()}
              accessibilityLabel="Close companion chat"
              style={styles.iconBtn}
            >
              <X size={22} color={colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.miloHeader}>
          <MiloMascot
            species={mascot?.species}
            companionName={mascot?.name}
            state={miloState}
            size={96}
            reducedMotion={preferences?.reducedMotion ?? false}
            equippedOutfit={mascot?.equippedOutfit}
            equippedAccessory={mascot?.equippedAccessory}
          />
        </View>

        <ScrollView contentContainerStyle={styles.chatContainer}>
          {messages.length === 0 && (
            <Card>
              <Text style={[styles.welcomeTitle, { color: colors.textPrimary }]}>
                Hi! I’m {mascot?.name ?? 'Milo'}.
              </Text>
              <Text style={[styles.welcomeBody, { color: colors.textSecondary }]}>
                Ask me to review your progress, create a habit or 90-day Bloom
                Plan, build a routine, or help you restart gently.
              </Text>
            </Card>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const proposals = msg.structuredResponse?.proposedActions ?? [];
            return (
              <View
                key={msg.id}
                style={[
                  styles.msgWrap,
                  isUser ? styles.msgRight : styles.msgLeft,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: isUser ? colors.primary : colors.surface,
                      borderColor: colors.border,
                      borderWidth: isUser ? 0 : 1,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: isUser ? colors.primaryText : colors.textPrimary,
                      fontSize: 14,
                      lineHeight: 20,
                    }}
                  >
                    {msg.content}
                  </Text>
                </View>

                {proposals.map((prop) => {
                  const resolvedText = resolvedProposals[prop.id];
                  const isDone =
                    Boolean(resolvedText) || prop.status !== 'pending';
                  return (
                    <Card
                      key={prop.id}
                      padding="md"
                      style={[
                        styles.proposalCard,
                        { backgroundColor: colors.surfaceAlt },
                      ]}
                    >
                      <Text
                        style={[
                          styles.proposalTitle,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {prop.title}
                      </Text>
                      <Text
                        style={[
                          styles.proposalPreview,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {prop.previewText}
                      </Text>
                      {isDone ? (
                        <Text
                          style={{
                            color: colors.primary,
                            fontSize: 12,
                            fontFamily: typography.bodySemiBold,
                            marginTop: 6,
                          }}
                        >
                          {resolvedText ?? `Status: ${prop.status}`}
                        </Text>
                      ) : (
                        <View style={styles.propBtns}>
                          <Pressable
                            onPress={() => handleApprove(prop)}
                            style={[
                              styles.approveBtn,
                              { backgroundColor: colors.primary },
                            ]}
                          >
                            <Check size={14} color={colors.primaryText} />
                            <Text
                              style={{
                                color: colors.primaryText,
                                fontSize: 12,
                                fontFamily: typography.bodySemiBold,
                              }}
                            >
                              Approve & Apply
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={() => handleReject(prop)}
                            style={[
                              styles.rejectBtn,
                              { borderColor: colors.border },
                            ]}
                          >
                            <Text
                              style={{
                                color: colors.textSecondary,
                                fontSize: 12,
                              }}
                            >
                              Not Now
                            </Text>
                          </Pressable>
                        </View>
                      )}
                    </Card>
                  );
                })}
              </View>
            );
          })}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {SUGGESTED_PROMPTS.map((p) => (
              <Pressable
                key={p}
                onPress={() => handleSend(p)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={{ color: colors.primary, fontSize: 12 }}>
                  {p}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </ScrollView>

        <View
          style={[
            styles.inputBar,
            { backgroundColor: colors.surface, borderTopColor: colors.border },
          ]}
        >
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Ask Milo anything..."
            placeholderTextColor={colors.textMuted}
            onSubmitEditing={() => handleSend()}
            style={[
              styles.input,
              {
                color: colors.textPrimary,
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
              },
            ]}
          />
          <Pressable
            onPress={() => handleSend()}
            accessibilityLabel="Send message to Milo"
            style={[styles.sendBtn, { backgroundColor: colors.primary }]}
          >
            <Send size={18} color={colors.primaryText} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  title: { fontSize: 20, fontFamily: typography.headingFont },
  badge: { fontSize: 11, marginTop: 2 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { padding: 6 },
  miloHeader: { alignItems: 'center', paddingVertical: 4 },
  chatContainer: { padding: spacing.lg, gap: spacing.md, paddingBottom: 24 },
  welcomeTitle: { fontSize: 16, fontFamily: typography.headingFont },
  welcomeBody: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  msgWrap: { maxWidth: '88%', gap: 6 },
  msgLeft: { alignSelf: 'flex-start' },
  msgRight: { alignSelf: 'flex-end' },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  proposalCard: { marginTop: 4 },
  proposalTitle: { fontSize: 14, fontFamily: typography.bodySemiBold },
  proposalPreview: { fontSize: 12, marginTop: 2 },
  propBtns: { flexDirection: 'row', gap: 8, marginTop: 10 },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.sm,
  },
  rejectBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  chipsRow: { gap: 8, paddingTop: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
