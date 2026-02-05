import { useEffect, useState } from 'react';
import type { AgentmailConfig, LlmConfig, LlmProvider, Profile } from '../logic/types';

const spriteOptions = [
  { id: 'default', label: 'Default', src: '/sprites/default.svg' },
  { id: 'black-cat', label: 'Black Cat', src: '/sprites/black-cat.svg' },
  { id: 'dragon', label: 'Dragon', src: '/sprites/dragon.svg' }
] as const;

const personalityOptions = [
  { id: 'dragon', label: 'Dragon' },
  { id: 'cyborg', label: 'Cyborg' },
  { id: 'secretary', label: 'Efficient Secretary' }
] as const;

const providerOptions: { id: LlmProvider; label: string }[] = [
  { id: 'local', label: 'Local Rules (Recommended)' },
  { id: 'openai', label: 'OpenAI API Key' },
  { id: 'anthropic', label: 'Claude (Anthropic)' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'opencode', label: 'OpenCode' },
  { id: 'cli-bridge', label: 'Claude Code / CLI Bridge' }
];

type Props = {
  open: boolean;
  initialProfile: Profile;
  initialLlm: LlmConfig;
  initialAgentmail: AgentmailConfig;
  onComplete: (profile: Profile, llm: LlmConfig, agentmail: AgentmailConfig) => void;
};

export const Onboarding = ({ open, initialProfile, initialLlm, initialAgentmail, onComplete }: Props) => {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [llm, setLlm] = useState<LlmConfig>(initialLlm);
  const [agentmail, setAgentmail] = useState<AgentmailConfig>(initialAgentmail);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setProfile(initialProfile);
    setLlm(initialLlm);
    setAgentmail(initialAgentmail);
  }, [open, initialProfile, initialLlm, initialAgentmail]);

  if (!open) return null;

  const canContinue = () => {
    if (step === 0) return profile.name.trim().length > 0;
    return true;
  };

  const next = () => {
    if (!canContinue()) return;
    if (step < 3) setStep((prev) => prev + 1);
  };

  const back = () => {
    if (step > 0) setStep((prev) => prev - 1);
  };

  const finish = () => {
    if (!canContinue()) return;
    onComplete(profile, llm, agentmail);
  };

  return (
    <div className="onboarding">
      <div className="onboarding-card">
        <div className="onboarding-title">Tama-Assist Onboarding</div>

        {step === 0 && (
          <>
            <div>
              I&apos;m your virtual assistant, but you haven&apos;t named me yet... What should I answer to?
            </div>
            <div className="field">
              <label htmlFor="name">Assistant name</label>
              <input
                id="name"
                placeholder="Nova, Mochi, or Ada..."
                value={profile.name}
                onChange={(event) => setProfile({ ...profile, name: event.target.value })}
              />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              What is my personality? Am I a dragon? A cyborg? Or an efficient secretary?
            </div>
            <div className="choice-grid">
              {personalityOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`choice ${profile.personality === option.id ? 'selected' : ''}`}
                  onClick={() => setProfile({ ...profile, personality: option.id })}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>Choose my look. You can swap sprites later.</div>
            <div className="choice-grid">
              {spriteOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`choice ${profile.sprite === option.id ? 'selected' : ''}`}
                  onClick={() => setProfile({ ...profile, sprite: option.id })}
                >
                  <img src={option.src} alt={option.label} />
                  <div>{option.label}</div>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>Connect my brain. Choose how I should interpret your commands.</div>
            <div className="field">
              <label htmlFor="provider">Provider</label>
              <select
                id="provider"
                value={llm.provider}
                onChange={(event) => setLlm({ ...llm, provider: event.target.value as LlmProvider })}
              >
                {providerOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            {llm.provider !== 'local' && (
              <>
                <div className="field">
                  <label htmlFor="model">Model (optional)</label>
                  <input
                    id="model"
                    placeholder="gpt-4o-mini, claude-3.5-sonnet, gemini-1.5-flash..."
                    value={llm.model ?? ''}
                    onChange={(event) => setLlm({ ...llm, model: event.target.value })}
                  />
                </div>
                {llm.provider === 'cli-bridge' ? (
                  <div className="field">
                    <label htmlFor="endpoint">Local endpoint</label>
                    <input
                      id="endpoint"
                      placeholder="http://localhost:3939/api/assist"
                      value={llm.endpoint ?? ''}
                      onChange={(event) => setLlm({ ...llm, endpoint: event.target.value })}
                    />
                  </div>
                ) : (
                  <div className="field">
                    <label htmlFor="apiKey">API key</label>
                    <input
                      id="apiKey"
                      type="password"
                      placeholder="paste key for local use"
                      value={llm.apiKey ?? ''}
                      onChange={(event) => setLlm({ ...llm, apiKey: event.target.value })}
                    />
                  </div>
                )}
              </>
            )}

            <div className="panel">
              <div className="badge">AgentMail (optional)</div>
              <div className="field">
                <label htmlFor="agentmail-enabled">Enable AgentMail</label>
                <select
                  id="agentmail-enabled"
                  value={agentmail.enabled ? 'yes' : 'no'}
                  onChange={(event) =>
                    setAgentmail({ ...agentmail, enabled: event.target.value === 'yes' })
                  }
                >
                  <option value="no">Not yet</option>
                  <option value="yes">Enable</option>
                </select>
              </div>
              {agentmail.enabled && (
                <>
                  <div className="field">
                    <label htmlFor="agentmail-key">AgentMail API key</label>
                    <input
                      id="agentmail-key"
                      type="password"
                      placeholder="add later"
                      value={agentmail.apiKey ?? ''}
                      onChange={(event) => setAgentmail({ ...agentmail, apiKey: event.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="agentmail-from">From address</label>
                    <input
                      id="agentmail-from"
                      placeholder="tama@yourdomain.com"
                      value={agentmail.fromEmail ?? ''}
                      onChange={(event) =>
                        setAgentmail({ ...agentmail, fromEmail: event.target.value })
                      }
                    />
                  </div>
                </>
              )}
            </div>
          </>
        )}

        <div className="onboarding-actions">
          <button type="button" className="button" onClick={back} disabled={step === 0}>
            Back
          </button>
          {step < 3 ? (
            <button type="button" className="button" onClick={next} disabled={!canContinue()}>
              Next
            </button>
          ) : (
            <button type="button" className="button" onClick={finish} disabled={!canContinue()}>
              Finish & Hatch
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
