import { NativeModules, Platform } from 'react-native';

export type LocalEngineKind =
  | 'gemini_nano_aicore'
  | 'gemma_litert_lm'
  | 'deterministic_guide';

export type LocalModelStatus =
  | 'checking_compatibility'
  | 'model_available'
  | 'download_required'
  | 'downloading'
  | 'preparing_intelligence'
  | 'ready'
  | 'temporarily_unavailable'
  | 'insufficient_storage'
  | 'unsupported_device'
  | 'local_guidance_mode';

export interface LocalModelInfo {
  modelId: string;
  engine: LocalEngineKind;
  displayName: string;
  version: string;
  sizeMb: number;
  isSystemManaged: boolean;
  offlineReady: boolean;
}

export interface LocalResourceUsage {
  estimatedRamMb: number;
  storageUsedMb: number;
  isLoaded: boolean;
}

export interface LocalGenerateRequest {
  systemInstruction: string;
  prompt: string;
  maxTokens?: number;
}

export interface LocalAIProvider {
  checkAvailability(): Promise<{
    available: boolean;
    engine: LocalEngineKind;
    status: LocalModelStatus;
    reason: string;
  }>;
  prepareModel(): Promise<{ ok: boolean; status: LocalModelStatus }>;
  downloadModel(
    modelId: string,
    onProgress?: (pct: number) => void,
  ): Promise<{ ok: boolean; status: LocalModelStatus }>;
  initializeModel(modelId: string): Promise<boolean>;
  generateResponse(req: LocalGenerateRequest): Promise<string>;
  streamResponse(
    req: LocalGenerateRequest,
    onToken: (chunk: string) => void,
  ): Promise<string>;
  cancelGeneration(): Promise<void>;
  getModelInformation(): Promise<LocalModelInfo>;
  getResourceUsage(): Promise<LocalResourceUsage>;
  releaseModel(): Promise<void>;
  deleteDownloadedModel(modelId: string): Promise<{ ok: boolean; reason?: string }>;
}

interface NativeBloomieLocalAI {
  checkAvailability?: () => Promise<{
    available: boolean;
    engine: string;
    status: string;
    reason: string;
  }>;
  prepareModel?: () => Promise<{ ok: boolean; status: string }>;
  initializeModel?: (modelId: string) => Promise<boolean>;
  generateResponse?: (systemInstruction: string, prompt: string, maxTokens: number) => Promise<string>;
  cancelGeneration?: () => Promise<void>;
  releaseModel?: () => Promise<void>;
  deleteDownloadedModel?: (modelId: string) => Promise<boolean>;
}

function getNativeModule(): NativeBloomieLocalAI | null {
  if (Platform.OS === 'web') return null;
  return (NativeModules?.BloomieLocalAI as NativeBloomieLocalAI | undefined) ?? null;
}

export class OnDeviceLocalAIProvider implements LocalAIProvider {
  private isLoaded = false;

  async checkAvailability(): Promise<{
    available: boolean;
    engine: LocalEngineKind;
    status: LocalModelStatus;
    reason: string;
  }> {
    const native = getNativeModule();
    if (native?.checkAvailability) {
      try {
        const res = await native.checkAvailability();
        return {
          available: res.available,
          engine: (res.engine as LocalEngineKind) || 'deterministic_guide',
          status: (res.status as LocalModelStatus) || 'local_guidance_mode',
          reason: res.reason,
        };
      } catch {
        // Fall through to deterministic mode
      }
    }

    return {
      available: false,
      engine: 'deterministic_guide',
      status: 'local_guidance_mode',
      reason:
        Platform.OS === 'web'
          ? 'Web preview uses deterministic Bloom Local Guide. Native Gemini Nano / Gemma LiteRT-LM require an Expo development build on iOS or Android.'
          : 'Running in Local Guidance Mode (Expo Go or unsupported hardware). Deterministic Bloom Guide is active.',
    };
  }

  async prepareModel(): Promise<{ ok: boolean; status: LocalModelStatus }> {
    const native = getNativeModule();
    if (native?.prepareModel) {
      const res = await native.prepareModel();
      return { ok: res.ok, status: res.status as LocalModelStatus };
    }
    return { ok: false, status: 'local_guidance_mode' };
  }

  async downloadModel(
    _modelId: string,
    _onProgress?: (pct: number) => void,
  ): Promise<{ ok: boolean; status: LocalModelStatus }> {
    const native = getNativeModule();
    if (!native) {
      return { ok: false, status: 'local_guidance_mode' };
    }
    return { ok: true, status: 'download_required' };
  }

  async initializeModel(modelId: string): Promise<boolean> {
    const native = getNativeModule();
    if (native?.initializeModel) {
      const ok = await native.initializeModel(modelId);
      this.isLoaded = ok;
      return ok;
    }
    return false;
  }

  async generateResponse(req: LocalGenerateRequest): Promise<string> {
    const native = getNativeModule();
    if (native?.generateResponse && this.isLoaded) {
      return native.generateResponse(
        req.systemInstruction,
        req.prompt,
        req.maxTokens ?? 256,
      );
    }
    throw new Error('On-device LLM not active; use deterministic fallback.');
  }

  async streamResponse(
    req: LocalGenerateRequest,
    onToken: (chunk: string) => void,
  ): Promise<string> {
    const full = await this.generateResponse(req);
    onToken(full);
    return full;
  }

  async cancelGeneration(): Promise<void> {
    const native = getNativeModule();
    await native?.cancelGeneration?.();
  }

  async getModelInformation(): Promise<LocalModelInfo> {
    const avail = await this.checkAvailability();
    if (avail.engine === 'gemini_nano_aicore') {
      return {
        modelId: 'gemini_nano_aicore',
        engine: 'gemini_nano_aicore',
        displayName: 'Gemini Nano (Android AICore)',
        version: '1.0',
        sizeMb: 0,
        isSystemManaged: true,
        offlineReady: avail.available,
      };
    }
    if (avail.engine === 'gemma_litert_lm') {
      return {
        modelId: 'gemma_4_e2b_litert',
        engine: 'gemma_litert_lm',
        displayName: 'Gemma 4 E2B (LiteRT-LM)',
        version: '4.0-E2B',
        sizeMb: 2580,
        isSystemManaged: false,
        offlineReady: avail.available,
      };
    }
    return {
      modelId: 'deterministic_guide',
      engine: 'deterministic_guide',
      displayName: 'Bloom Local Guide (Rule-Based)',
      version: '1.0',
      sizeMb: 0,
      isSystemManaged: true,
      offlineReady: true,
    };
  }

  async getResourceUsage(): Promise<LocalResourceUsage> {
    return {
      estimatedRamMb: this.isLoaded ? 1450 : 0,
      storageUsedMb: 0,
      isLoaded: this.isLoaded,
    };
  }

  async releaseModel(): Promise<void> {
    const native = getNativeModule();
    await native?.releaseModel?.();
    this.isLoaded = false;
  }

  async deleteDownloadedModel(
    modelId: string,
  ): Promise<{ ok: boolean; reason?: string }> {
    if (modelId === 'gemini_nano_aicore') {
      return {
        ok: false,
        reason: 'Gemini Nano is system-managed by Android AICore and cannot be deleted by the app.',
      };
    }
    const native = getNativeModule();
    if (native?.deleteDownloadedModel) {
      const ok = await native.deleteDownloadedModel(modelId);
      return { ok };
    }
    return { ok: true };
  }
}

export const localAiProvider = new OnDeviceLocalAIProvider();
