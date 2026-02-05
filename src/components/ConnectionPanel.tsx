import type { AgentmailConfig, LlmConfig, LlmProvider } from '../logic/types';

const providerOptions: { id: LlmProvider; label: string }[] = [
  { id: 'local', label: 'Local Rules' },
  { id: 'openai', label: 'OpenAI API Key' },
  { id: 'anthropic', label: 'Claude (Anthropic)' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'opencode', label: 'OpenCode' },
  { id: 'cli-bridge', label: 'Claude Code / CLI Bridge' }
];

type Props = {
  llm: LlmConfig;
  agentmail: AgentmailConfig;
  onLlmChange: (next: LlmConfig) => void;
  onAgentmailChange: (next: AgentmailConfig) => void;
};

export const ConnectionPanel = ({ llm, agentmail, onLlmChange, onAgentmailChange }: Props) => {
  return (
    <div className="panel">
      <strong>Connections</strong>
      <div className="field">
        <label htmlFor="provider-settings">Provider</label>
        <select
          id="provider-settings"
          value={llm.provider}
          onChange={(event) => onLlmChange({ ...llm, provider: event.target.value as LlmProvider })}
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
            <label htmlFor="provider-model">Model</label>
            <input
              id="provider-model"
              placeholder="model name"
              value={llm.model ?? ''}
              onChange={(event) => onLlmChange({ ...llm, model: event.target.value })}
            />
          </div>
          {llm.provider === 'cli-bridge' ? (
            <div className="field">
              <label htmlFor="provider-endpoint">Endpoint</label>
              <input
                id="provider-endpoint"
                placeholder="http://localhost:3939/api/assist"
                value={llm.endpoint ?? ''}
                onChange={(event) => onLlmChange({ ...llm, endpoint: event.target.value })}
              />
            </div>
          ) : (
            <div className="field">
              <label htmlFor="provider-key">API key</label>
              <input
                id="provider-key"
                type="password"
                placeholder="stored locally"
                value={llm.apiKey ?? ''}
                onChange={(event) => onLlmChange({ ...llm, apiKey: event.target.value })}
              />
            </div>
          )}
        </>
      )}

      <div className="field">
        <label htmlFor="agentmail-enabled-settings">AgentMail</label>
        <select
          id="agentmail-enabled-settings"
          value={agentmail.enabled ? 'enabled' : 'disabled'}
          onChange={(event) =>
            onAgentmailChange({ ...agentmail, enabled: event.target.value === 'enabled' })
          }
        >
          <option value="disabled">Disabled</option>
          <option value="enabled">Enabled</option>
        </select>
      </div>
      {agentmail.enabled && (
        <>
          <div className="field">
            <label htmlFor="agentmail-key-settings">API key</label>
            <input
              id="agentmail-key-settings"
              type="password"
              placeholder="add later"
              value={agentmail.apiKey ?? ''}
              onChange={(event) =>
                onAgentmailChange({ ...agentmail, apiKey: event.target.value })
              }
            />
          </div>
          <div className="field">
            <label htmlFor="agentmail-from-settings">From address</label>
            <input
              id="agentmail-from-settings"
              placeholder="tama@yourdomain.com"
              value={agentmail.fromEmail ?? ''}
              onChange={(event) =>
                onAgentmailChange({ ...agentmail, fromEmail: event.target.value })
              }
            />
          </div>
        </>
      )}
    </div>
  );
};
