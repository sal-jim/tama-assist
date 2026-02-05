import type { TamaAction } from './tamaEngine';

export type Personality = 'dragon' | 'cyborg' | 'secretary';
export type SpriteId = 'default' | 'black-cat' | 'dragon';

export type CommandIntent =
  | { type: 'action'; action: TamaAction }
  | { type: 'hatch' }
  | { type: 'status' }
  | { type: 'rename'; name: string }
  | { type: 'personality'; personality: Personality }
  | { type: 'sprite'; sprite: SpriteId }
  | { type: 'email'; to?: string; subject?: string; body?: string }
  | { type: 'unknown' };

const pickPersonality = (input: string): Personality | null => {
  if (input.includes('dragon')) return 'dragon';
  if (input.includes('cyborg')) return 'cyborg';
  if (input.includes('secretary')) return 'secretary';
  return null;
};

const pickSprite = (input: string): SpriteId | null => {
  if (input.includes('cat')) return 'black-cat';
  if (input.includes('dragon')) return 'dragon';
  if (input.includes('default') || input.includes('assistant')) return 'default';
  return null;
};

export const parseCommand = (raw: string): CommandIntent => {
  const input = raw.trim();
  const lower = input.toLowerCase();

  if (!input) return { type: 'unknown' };

  if (/\b(feed|snack|meal)\b/.test(lower)) return { type: 'action', action: 'feed' };
  if (/\b(play|game|fun)\b/.test(lower)) return { type: 'action', action: 'play' };
  if (/\b(clean|wash|bath|shower)\b/.test(lower)) return { type: 'action', action: 'clean' };
  if (/\b(sleep|rest|nap)\b/.test(lower)) return { type: 'action', action: 'rest' };
  if (/\b(focus|work|study)\b/.test(lower)) return { type: 'action', action: 'focus' };
  if (/\b(hatch|incubate)\b/.test(lower)) return { type: 'hatch' };
  if (/\b(status|stats|how are you)\b/.test(lower)) return { type: 'status' };

  if (/\b(name|rename|call you)\b/.test(lower)) {
    const match = input.match(/(?:name|rename|call you)\s+(.*)$/i);
    if (match?.[1]) return { type: 'rename', name: match[1].trim() };
  }

  if (lower.includes('personality') || lower.includes('be a') || lower.includes('act as')) {
    const personality = pickPersonality(lower);
    if (personality) return { type: 'personality', personality };
  }

  if (lower.includes('sprite') || lower.includes('character')) {
    const sprite = pickSprite(lower);
    if (sprite) return { type: 'sprite', sprite };
  }

  if (/\b(email|mail)\b/.test(lower)) {
    const toMatch = input.match(/to\s+([\w.-]+@[\w.-]+)\b/i);
    const subjectMatch = input.match(/subject\s*[:-]\s*([^;]+)/i);
    const bodyMatch = input.match(/body\s*[:-]\s*([\s\S]+)/i);
    return {
      type: 'email',
      to: toMatch?.[1],
      subject: subjectMatch?.[1]?.trim(),
      body: bodyMatch?.[1]?.trim()
    };
  }

  return { type: 'unknown' };
};
