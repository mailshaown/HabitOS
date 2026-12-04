import React from 'react';
import { render } from '@testing-library/react-native';
import { CompanionMascot } from '@/components/CompanionMascot';
import {
  COMPANION_CATALOG,
  generateCompanionNameSuggestions,
  getCompanionDefinition,
  validateCompanionName,
} from '@/features/companion/companionCatalog';
import { OnDeviceLocalAIProvider } from '@/services/localAiProvider';

describe('5-Animal Companion System & On-Device Local AI', () => {
  it('provides exactly 5 free selectable animal companions with expected defaults', () => {
    expect(COMPANION_CATALOG).toHaveLength(5);
    expect(getCompanionDefinition('red_panda').defaultName).toBe('Milo');
    expect(getCompanionDefinition('capybara').defaultName).toBe('Mochi');
    expect(getCompanionDefinition('fox').defaultName).toBe('Finn');
    expect(getCompanionDefinition('penguin').defaultName).toBe('Pip');
    expect(getCompanionDefinition('rabbit').defaultName).toBe('Luna');
  });

  it('generates offline companion name suggestions across styles', () => {
    const nature = generateCompanionNameSuggestions({
      species: 'rabbit',
      style: 'nature_inspired',
    });
    expect(nature.length).toBeGreaterThanOrEqual(5);
    expect(nature).toContain('Willow');
  });

  it('validates Unicode companion names and rejects empty/unsafe names', () => {
    expect(validateCompanionName('Mochi 🌸').valid).toBe(true);
    expect(validateCompanionName('Étoile').valid).toBe(true);
    expect(validateCompanionName('   ').valid).toBe(false);
    expect(validateCompanionName('a'.repeat(30)).valid).toBe(false);
  });

  it('renders animated CompanionMascot for all 5 species with dynamic accessibility labels', async () => {
    for (const def of COMPANION_CATALOG) {
      const { getByRole } = await render(
        <CompanionMascot
          species={def.species}
          companionName={def.defaultName}
          state="greeting"
          reducedMotion={true}
        />,
      );
      const btn = getByRole('button');
      expect(btn.props.accessibilityLabel).toContain(def.defaultName);
    }
  });

  it('falls back cleanly to deterministic local guidance and protects system-managed Gemini Nano', async () => {
    const provider = new OnDeviceLocalAIProvider();
    const avail = await provider.checkAvailability();
    expect(avail.engine).toBe('deterministic_guide');
    expect(avail.status).toBe('local_guidance_mode');

    const delNano = await provider.deleteDownloadedModel('gemini_nano_aicore');
    expect(delNano.ok).toBe(false);
    expect(delNano.reason).toContain('system-managed');
  });
});
