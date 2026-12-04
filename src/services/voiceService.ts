import { Platform } from 'react-native';

export interface VoiceSettings {
  enabled: boolean;
  speakingSpeed: number; // 0.8 .. 1.2
  autoPlayResponses: boolean;
}

export interface VoiceAvailability {
  ttsSupported: boolean;
  sttSupported: boolean;
  reason: string;
}

export function getVoiceAvailability(): VoiceAvailability {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    return {
      ttsSupported: true,
      sttSupported: false,
      reason: 'Browser speech synthesis available; text input always available.',
    };
  }
  return {
    ttsSupported: false,
    sttSupported: false,
    reason: 'Native speech requires physical device microphone/TTS permissions; text input is active.',
  };
}

export function speakMiloMessage(
  text: string,
  settings: VoiceSettings,
): boolean {
  if (!settings.enabled) return false;
  if (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = settings.speakingSpeed;
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
