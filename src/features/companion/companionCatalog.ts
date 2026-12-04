import { CompanionSpecies, MascotPersonality } from '@/types/domain';

export type ActiveAnimalSpecies =
  | 'red_panda'
  | 'capybara'
  | 'fox'
  | 'penguin'
  | 'rabbit';

export type NamingStyle =
  | 'cute_playful'
  | 'short_modern'
  | 'nature_inspired'
  | 'cozy_comforting'
  | 'elegant'
  | 'funny'
  | 'unique'
  | 'random_surprise';

export interface CompanionDefinition {
  species: ActiveAnimalSpecies;
  label: string;
  defaultName: string;
  suggestedNames: string[];
  defaultPersonality: MascotPersonality;
  personalityTraits: string[];
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  movementStyle: string;
}

export const COMPANION_CATALOG: CompanionDefinition[] = [
  {
    species: 'red_panda',
    label: 'Red Panda',
    defaultName: 'Milo',
    suggestedNames: [
      'Milo',
      'Rusty',
      'Maple',
      'Momo',
      'Poppy',
      'Cinnamon',
      'Teddy',
    ],
    defaultPersonality: 'gentle_companion',
    personalityTraits: ['Playful', 'Curious', 'Friendly', 'Encouraging'],
    tagline: 'Playful, curious, and always cheering for your small steps.',
    primaryColor: '#D96B43',
    secondaryColor: '#FAF2E6',
    movementStyle: 'Tail sway & playful stretching',
  },
  {
    species: 'capybara',
    label: 'Capybara',
    defaultName: 'Mochi',
    suggestedNames: [
      'Mochi',
      'Coco',
      'Chai',
      'Bean',
      'Boba',
      'Peanut',
      'Mellow',
    ],
    defaultPersonality: 'calm_mindfulness',
    personalityTraits: ['Calm', 'Patient', 'Relaxed', 'Comforting'],
    tagline: 'Peaceful, patient, and grounded through busy days.',
    primaryColor: '#A67C52',
    secondaryColor: '#EBD9C3',
    movementStyle: 'Relaxed breathing & gentle head nods',
  },
  {
    species: 'fox',
    label: 'Fox',
    defaultName: 'Finn',
    suggestedNames: [
      'Finn',
      'Ember',
      'Scout',
      'Fable',
      'Copper',
      'Sunny',
      'Blaze',
    ],
    defaultPersonality: 'energetic_motivator',
    personalityTraits: ['Energetic', 'Curious', 'Adventurous', 'Motivating'],
    tagline: 'Bright, adventurous, and excited to explore new routines.',
    primaryColor: '#E0703C',
    secondaryColor: '#FFF5E9',
    movementStyle: 'Expressive ears & lively tail bounce',
  },
  {
    species: 'penguin',
    label: 'Penguin',
    defaultName: 'Pip',
    suggestedNames: [
      'Pip',
      'Pebble',
      'Waddles',
      'Snowy',
      'Bubbles',
      'Pippin',
      'Frosty',
    ],
    defaultPersonality: 'balanced_companion',
    personalityTraits: ['Cheerful', 'Determined', 'Friendly', 'Optimistic'],
    tagline: 'Cheerful, determined, and steady one waddle at a time.',
    primaryColor: '#2F3A42',
    secondaryColor: '#F7F9FA',
    movementStyle: 'Playful waddling & flipper waves',
  },
  {
    species: 'rabbit',
    label: 'Rabbit',
    defaultName: 'Luna',
    suggestedNames: [
      'Luna',
      'Clover',
      'Biscuit',
      'Willow',
      'Cotton',
      'Daisy',
      'Bunbun',
    ],
    defaultPersonality: 'gentle_companion',
    personalityTraits: ['Gentle', 'Thoughtful', 'Optimistic', 'Supportive'],
    tagline: 'Soft, thoughtful, and encouraging on every fresh start.',
    primaryColor: '#E8DDD2',
    secondaryColor: '#F7C9C9',
    movementStyle: 'Ear twitches & gentle hops',
  },
];

export function normalizeSpecies(species: CompanionSpecies | string): ActiveAnimalSpecies {
  if (species === 'milo_red_panda' || species === 'red_panda') return 'red_panda';
  if (species === 'capybara') return 'capybara';
  if (species === 'fox') return 'fox';
  if (species === 'penguin') return 'penguin';
  if (species === 'rabbit') return 'rabbit';
  return 'red_panda';
}

export function getCompanionDefinition(
  species: CompanionSpecies | string,
): CompanionDefinition {
  const normalized = normalizeSpecies(species);
  return (
    COMPANION_CATALOG.find((c) => c.species === normalized) ??
    COMPANION_CATALOG[0]
  );
}

const STYLE_NAME_POOLS: Record<NamingStyle, string[]> = {
  cute_playful: ['Mochi', 'Boba', 'Momo', 'Coco', 'Bean', 'Pippin', 'Biscuit', 'Bunbun'],
  short_modern: ['Finn', 'Pip', 'Koa', 'Nori', 'Rio', 'Lio', 'Zuri', 'Milo'],
  nature_inspired: ['Willow', 'Maple', 'Clover', 'Fern', 'Blossom', 'River', 'Cedar', 'Sage'],
  cozy_comforting: ['Chai', 'Cinnamon', 'Teddy', 'Mellow', 'Honey', 'oatmeal', 'Warmth', 'Sunny'],
  elegant: ['Luna', 'Fable', 'Aurelia', 'Soren', 'Lyra', 'Céleste', 'Iris', 'Rowan'],
  funny: ['Waddles', 'Noodle', 'Pickle', 'Turnip', 'Sprout', 'Pebbles', 'Biscotti', 'Muffin'],
  unique: ['Ember', 'Scout', 'Frosty', 'Copper', 'Zephyr', 'Quill', 'Solstice', 'Tansy'],
  random_surprise: ['Milo', 'Mochi', 'Finn', 'Pip', 'Luna', 'Willow', 'Clover', 'Ember'],
};

export function generateCompanionNameSuggestions(params: {
  species: ActiveAnimalSpecies;
  style?: NamingStyle;
  count?: number;
}): string[] {
  const def = getCompanionDefinition(params.species);
  const style = params.style ?? 'cute_playful';
  const pool = [...def.suggestedNames, ...(STYLE_NAME_POOLS[style] ?? [])];
  const unique = Array.from(new Set(pool));

  if (style === 'random_surprise') {
    const shuffled = [...unique].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, params.count ?? 6);
  }
  return unique.slice(0, params.count ?? 6);
}

export function validateCompanionName(raw: string): {
  valid: boolean;
  sanitized: string;
  error?: string;
} {
  // Preserve Unicode, international characters, spaces, and user capitalization
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>`]/g, '').trim();
  if (cleaned.length === 0) {
    return {
      valid: false,
      sanitized: '',
      error: 'Please enter a name for your companion.',
    };
  }
  if (cleaned.length > 24) {
    return {
      valid: false,
      sanitized: cleaned.slice(0, 24),
      error: 'Name must be 24 characters or fewer.',
    };
  }
  return { valid: true, sanitized: cleaned };
}
