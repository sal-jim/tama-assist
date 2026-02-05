import type { Personality, SpriteId } from './commandParser';

export type LlmProvider = 'local' | 'openai' | 'anthropic' | 'gemini' | 'opencode' | 'cli-bridge';

export type LlmConfig = {
  provider: LlmProvider;
  apiKey?: string;
  model?: string;
  endpoint?: string;
};

export type AgentmailConfig = {
  enabled: boolean;
  apiKey?: string;
  fromEmail?: string;
  domain?: string;
};

export type Profile = {
  name: string;
  personality: Personality;
  sprite: SpriteId;
};
