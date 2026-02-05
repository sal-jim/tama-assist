import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import './styles.css';
import { Onboarding } from './components/Onboarding';
import { ConnectionPanel } from './components/ConnectionPanel';
import { StatBar } from './components/StatBar';
import { parseCommand } from './logic/commandParser';
import { applyAction, defaultStats, moodLabel, tick, type TamaAction, type TamaStats } from './logic/tamaEngine';
import {
  getDayPhase,
  phasePalettes,
  sceneLabels,
  scenePalettes,
  type SceneId
} from './logic/environment';
import { playSfx } from './logic/sound';
import type { AgentmailConfig, LlmConfig, Profile } from './logic/types';

const PROFILE_KEY = 'tama-assist.profile';
const LLM_KEY = 'tama-assist.llm';
const AGENTMAIL_KEY = 'tama-assist.agentmail';
const STATS_KEY = 'tama-assist.stats';
const HATCH_STATE_KEY = 'tama-assist.hatchState';
const HATCH_AT_KEY = 'tama-assist.hatchAt';
const SCENE_KEY = 'tama-assist.scene';

const canUseStorage = () => {
  if (typeof window === 'undefined') return false;
  try {
    const storage = window.localStorage;
    return (
      !!storage &&
      typeof storage.getItem === 'function' &&
      typeof storage.setItem === 'function'
    );
  } catch {
    return false;
  }
};

const loadJson = <T,>(key: string, fallback: T): T => {
  if (!canUseStorage()) return fallback;
  const stored = window.localStorage.getItem(key);
  if (!stored) return fallback;
  try {
    return JSON.parse(stored) as T;
  } catch {
    return fallback;
  }
};

const defaultProfile: Profile = {
  name: '',
  personality: 'cyborg',
  sprite: 'default'
};

const defaultLlm: LlmConfig = {
  provider: 'local'
};

const defaultAgentmail: AgentmailConfig = {
  enabled: false
};

type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
};

type HatchStatus = 'egg' | 'incubating' | 'hatched';

type BridgeResponse = {
  reply?: string;
  action?: TamaAction;
  rename?: string;
  personality?: Profile['personality'];
  sprite?: Profile['sprite'];
};

const spriteMap = {
  default: '/sprites/default.svg',
  'black-cat': '/sprites/black-cat.svg',
  dragon: '/sprites/dragon.svg'
};

const personalityTone = {
  dragon: {
    prefix: 'Roar-ready.',
    verbs: ['guard', 'forge', 'ignite']
  },
  cyborg: {
    prefix: 'Systems online.',
    verbs: ['optimize', 'compile', 'calibrate']
  },
  secretary: {
    prefix: 'At your service.',
    verbs: ['organize', 'prioritize', 'coordinate']
  }
};

const actionScenes: Record<TamaAction, SceneId> = {
  feed: 'kitchen',
  play: 'yard',
  clean: 'bathroom',
  rest: 'home',
  focus: 'home'
};

const activityEffectMap: Record<TamaStats['activity'], TamaAction | null> = {
  idle: null,
  feeding: 'feed',
  playing: 'play',
  cleaning: 'clean',
  resting: 'rest',
  focused: 'focus'
};

const poopPositions = [
  { left: '72%', top: '72%' },
  { left: '20%', top: '76%' },
  { left: '48%', top: '80%' },
  { left: '84%', top: '83%' }
];

const bubblePositions = [
  { left: '18%', top: '25%' },
  { left: '65%', top: '18%' },
  { left: '78%', top: '36%' },
  { left: '40%', top: '14%' },
  { left: '30%', top: '38%' },
  { left: '55%', top: '48%' }
];

const sceneOrder: SceneId[] = ['home', 'kitchen', 'bathroom', 'yard'];

const statusLine = (stats: TamaStats) => {
  return `Hunger ${stats.hunger} | Energy ${stats.energy} | Mood ${stats.mood} | Cleanliness ${stats.cleanliness} | Mess ${stats.poopCount}`;
};

const usePersistentState = <T,>(key: string, fallback: T) => {
  const [value, setValue] = useState<T>(() => loadJson(key, fallback));
  useEffect(() => {
    if (!canUseStorage()) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue] as const;
};

export default function App() {
  const [profile, setProfile] = usePersistentState(PROFILE_KEY, defaultProfile);
  const [llm, setLlm] = usePersistentState(LLM_KEY, defaultLlm);
  const [agentmail, setAgentmail] = usePersistentState(AGENTMAIL_KEY, defaultAgentmail);
  const [stats, setStats] = usePersistentState(STATS_KEY, defaultStats);
  const [hatchStatus, setHatchStatus] = usePersistentState<HatchStatus>(HATCH_STATE_KEY, 'egg');
  const [hatchAt, setHatchAt] = usePersistentState<number | null>(HATCH_AT_KEY, null);
  const [scene, setScene] = usePersistentState<SceneId>(SCENE_KEY, 'home');
  const [now, setNow] = useState(Date.now());
  const [clock, setClock] = useState(Date.now());

  const [systemPrompt, setSystemPrompt] = usePersistentState(
    'tama-assist.systemPrompt',
    'You are Tama-Assist, a virtual pet companion. Respond warmly, briefly, and in-character as a helpful tamagotchi. Encourage care actions and report status when asked.'
  );
  const [messages, setMessages] = useState<Message[]>([
    {
      id: crypto.randomUUID(),
      role: 'system',
      text: systemPrompt
    }
  ]);
  const deathNotified = useRef(false);
  const [input, setInput] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(profile.name.trim().length === 0);

  const addMessage = useCallback((role: Message['role'], text: string) => {
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role, text }]);
  }, []);

  useEffect(() => {
    if (stats.poopCount === undefined || stats.isAlive === undefined) {
      setStats((current) => ({
        ...defaultStats,
        ...current,
        poopCount: current.poopCount ?? 0,
        isAlive: current.isAlive ?? true
      }));
    }
  }, [stats.poopCount, stats.isAlive, setStats]);

  useEffect(() => {
    setMessages((prev) => {
      const next = [...prev];
      const index = next.findIndex((message) => message.role === 'system');
      if (index >= 0) {
        next[index] = { ...next[index], text: systemPrompt };
        return next;
      }
      return [{ id: crypto.randomUUID(), role: 'system', text: systemPrompt }, ...next];
    });
  }, [systemPrompt]);

  useEffect(() => {
    if (stats.isAlive) {
      deathNotified.current = false;
      return;
    }
    if (!deathNotified.current) {
      addMessage('assistant', 'I ran out of energy from hunger. Re-onboard to start over.');
      deathNotified.current = true;
    }
  }, [addMessage, stats.isAlive]);

  useEffect(() => {
    if (hatchStatus !== 'hatched' || showOnboarding) return;
    const interval = window.setInterval(() => {
      setStats((current) => tick(current));
    }, 4500);
    return () => window.clearInterval(interval);
  }, [hatchStatus, showOnboarding, setStats]);

  useEffect(() => {
    if (hatchStatus !== 'incubating' || !hatchAt || showOnboarding) return;
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, [hatchStatus, hatchAt, showOnboarding]);

  useEffect(() => {
    const interval = window.setInterval(() => setClock(Date.now()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  const hatchCountdown = useMemo(() => {
    if (hatchStatus !== 'incubating' || !hatchAt) return null;
    return Math.max(0, Math.ceil((hatchAt - now) / 1000));
  }, [hatchStatus, hatchAt, now]);

  const dayPhase = getDayPhase(clock);
  const phasePalette = phasePalettes[dayPhase];
  const scenePalette = scenePalettes[scene];
  const sceneStyle = {
    '--scene-sky': phasePalette.sky,
    '--scene-glow': phasePalette.glow,
    '--scene-haze': phasePalette.haze,
    '--scene-stars': phasePalette.stars,
    '--scene-ground': scenePalette.ground,
    '--scene-detail': scenePalette.detail,
    '--scene-accent': scenePalette.accent,
    '--scene-prop': scenePalette.prop
  } as CSSProperties;
  const activeEffect = activityEffectMap[stats.activity];
  const isDirty = stats.cleanliness < 40 || stats.poopCount > 0;
  const isSleepy = stats.energy < 30;
  const isDead = !stats.isAlive;

  const speech = useMemo(() => {
    if (showOnboarding) return 'Complete onboarding to meet your assistant.';
    if (hatchStatus === 'egg') return `${profile.name || 'Your assistant'} is ready to hatch.`;
    if (hatchStatus === 'incubating')
      return `Incubating... ${hatchCountdown ?? 0}s until hatch.`;
    if (isDead) return `${profile.name || 'Your assistant'} has passed out from hunger. Re-onboard to start over.`;
    const tone = personalityTone[profile.personality];
    const verb = tone.verbs[(stats.age + stats.mood) % tone.verbs.length];
    return `${tone.prefix} ${sceneLabels[scene]} feels ${dayPhase}. Mood: ${moodLabel(stats.mood)}. Ready to ${verb}.`;
  }, [
    dayPhase,
    hatchStatus,
    hatchCountdown,
    isDead,
    profile.name,
    profile.personality,
    scene,
    showOnboarding,
    stats.age,
    stats.mood
  ]);

  const handleSceneSelect = useCallback(
    (nextScene: SceneId) => {
      if (scene === nextScene) return;
      setScene(nextScene);
      playSfx('scene');
    },
    [scene, setScene]
  );

  const runAction = (action: TamaAction, note: string) => {
    if (showOnboarding || hatchStatus !== 'hatched') {
      addMessage('assistant', 'I need to hatch before I can act. Tap Start Hatch.');
      return;
    }
    if (!stats.isAlive) {
      addMessage('assistant', 'I am too weak to act. Re-onboard to try again.');
      return;
    }
    const requiredScene = actionScenes[action];
    if (scene !== requiredScene) {
      setScene(requiredScene);
      addMessage('assistant', `Switching to the ${sceneLabels[requiredScene]} to ${action}.`);
      playSfx('scene');
    }
    playSfx(action);
    setStats((current) => applyAction(current, action));
    addMessage('assistant', note);
  };

  const startHatch = useCallback(() => {
    if (showOnboarding) {
      addMessage('assistant', 'Finish onboarding before hatching.');
      return;
    }
    if (!stats.isAlive) {
      addMessage('assistant', 'I cannot hatch again. Re-onboard to start fresh.');
      return;
    }
    if (hatchStatus === 'incubating') {
      addMessage('assistant', 'The egg is already incubating.');
      return;
    }
    if (hatchStatus === 'hatched') {
      addMessage('assistant', 'Already hatched and ready.');
      return;
    }
    const duration = 15000 + Math.floor(Math.random() * 15000);
    setHatchStatus('incubating');
    setHatchAt(Date.now() + duration);
    playSfx('hatch');
    addMessage('assistant', 'Wait for your egg to hatch.');
  }, [addMessage, hatchStatus, setHatchAt, setHatchStatus, showOnboarding, stats.isAlive]);

  const callBridge = async (command: string): Promise<BridgeResponse | null> => {
    if (llm.provider !== 'cli-bridge' || !llm.endpoint) return null;
    try {
      const response = await fetch(llm.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, profile, stats, hatchStatus, systemPrompt })
      });
      if (!response.ok) return null;
      return (await response.json()) as BridgeResponse;
    } catch {
      return null;
    }
  };

  const handleCommand = async () => {
    const command = input.trim();
    if (!command) return;
    addMessage('user', command);
    setInput('');

    const bridgePayload = await callBridge(command);
    if (bridgePayload) {
      if (bridgePayload.rename) setProfile((current) => ({ ...current, name: bridgePayload.rename }));
      if (bridgePayload.personality) {
        setProfile((current) => ({ ...current, personality: bridgePayload.personality }));
      }
      if (bridgePayload.sprite) setProfile((current) => ({ ...current, sprite: bridgePayload.sprite }));
      if (bridgePayload.action) runAction(bridgePayload.action, bridgePayload.reply ?? 'Action received.');
      if (bridgePayload.reply && !bridgePayload.action) addMessage('assistant', bridgePayload.reply);
      return;
    }

    const intent = parseCommand(command);
    const tone = personalityTone[profile.personality];

    switch (intent.type) {
      case 'action': {
        if (showOnboarding || hatchStatus !== 'hatched') {
          addMessage('assistant', 'I need to hatch before I can act. Tap Start Hatch on the device.');
          return;
        }
        const actionLines: Record<TamaAction, string> = {
          feed: `${tone.prefix} Fuel acquired.`,
          play: `${tone.prefix} Play mode engaged.`,
          clean: `${tone.prefix} Sanitizing now.`,
          rest: `${tone.prefix} Entering rest cycle.`,
          focus: `${tone.prefix} Focus protocol enabled.`
        };
        runAction(intent.action, actionLines[intent.action]);
        return;
      }
      case 'hatch':
        startHatch();
        return;
      case 'status': {
        const stage =
          hatchStatus === 'hatched'
            ? 'Hatched'
            : hatchStatus === 'incubating'
              ? `Incubating (${hatchCountdown ?? 0}s)`
              : 'Egg';
        addMessage(
          'assistant',
          `${tone.prefix} ${statusLine(stats)} | Stage: ${stage} | Scene: ${sceneLabels[scene]} | ${dayPhase}`
        );
        return;
      }
      case 'rename':
        setProfile((current) => ({ ...current, name: intent.name }));
        addMessage('assistant', `${tone.prefix} Updated. I will answer to ${intent.name}.`);
        return;
      case 'personality':
        setProfile((current) => ({ ...current, personality: intent.personality }));
        addMessage('assistant', `Personality switched to ${intent.personality}.`);
        return;
      case 'sprite':
        setProfile((current) => ({ ...current, sprite: intent.sprite }));
        addMessage('assistant', `Sprite updated to ${intent.sprite}.`);
        return;
      case 'email':
        if (!agentmail.enabled) {
          addMessage('assistant', 'AgentMail is disabled. Enable it in Connections to send email.');
          return;
        }
        if (!agentmail.apiKey || !agentmail.fromEmail) {
          addMessage('assistant', 'AgentMail needs an API key and from address. Add them in Connections.');
          return;
        }
        addMessage(
          'assistant',
          `AgentMail queued. To: ${intent.to ?? 'unspecified'}. Subject: ${intent.subject ?? 'none'}.`
        );
        return;
      default:
        addMessage(
          'assistant',
          `${tone.prefix} I can feed, play, clean, rest, focus, report status, rename, or email.`
        );
    }
  };

  const handleOnboardingComplete = (nextProfile: Profile, nextLlm: LlmConfig, nextAgent: AgentmailConfig) => {
    setProfile(nextProfile);
    setLlm(nextLlm);
    setAgentmail(nextAgent);
    setShowOnboarding(false);
    setHatchStatus('egg');
    setHatchAt(null);
    setStats(defaultStats);
    setScene('home');
    addMessage('system', `Profile locked in. Tap Start Hatch to begin with ${nextProfile.name}.`);
  };

  useEffect(() => {
    if (hatchStatus !== 'incubating' || !hatchAt || showOnboarding) return;
    if (now < hatchAt) return;
    setHatchStatus('hatched');
    setHatchAt(null);
    addMessage('assistant', 'Hatch complete. Ready for commands.');
    playSfx('hatch');
  }, [addMessage, hatchAt, hatchStatus, now, setHatchAt, setHatchStatus, showOnboarding]);

  const actionDisabled = hatchStatus !== 'hatched' || showOnboarding || !stats.isAlive;

  const providerHint =
    llm.provider === 'local'
      ? 'Local rules are active. Configure another provider when ready.'
      : llm.provider === 'cli-bridge'
        ? llm.endpoint
          ? 'CLI bridge connected. Commands will POST to your endpoint.'
          : 'Add a local CLI bridge endpoint to enable real LLM control.'
        : 'API keys are stored locally. Direct browser calls may need a local proxy.';

  return (
    <div className="app">
      <div className="title">Tama-Assist</div>

      <div className="dashboard">
        <div className="device device--xl">
          <div
            className={`screen scene scene-${scene} phase-${dayPhase}${isDirty ? ' is-dirty' : ''}${
              isSleepy ? ' is-sleepy' : ''
            }${hatchStatus === 'incubating' ? ' is-incubating' : ''}${isDead ? ' is-dead' : ''}`}
            style={sceneStyle}
          >
            <div className="scene-sky">
              <div className="sky-gradient" />
              <div className="sky-haze" />
              <div className={`sky-body ${dayPhase === 'night' ? 'moon' : 'sun'}`} />
              {dayPhase === 'night' ? <div className="stars" /> : <div className="clouds" />}
            </div>
            <div className="scene-ground">
              <div className="ground-floor" />
              <div className="ground-pattern" />
            </div>
            <div className="scene-props">
              <div className="prop prop-left" />
              <div className="prop prop-right" />
            </div>
            <div className="scene-meta">
              <span>{sceneLabels[scene]}</span>
              <span>{dayPhase}</span>
            </div>
            {stats.poopCount > 0 && (
              <div className="poop-layer">
                {poopPositions.slice(0, stats.poopCount).map((pos, index) => (
                  <div key={`poop-${index}`} className="poop" style={{ left: pos.left, top: pos.top }} />
                ))}
              </div>
            )}
            {activeEffect === 'feed' && (
              <div className="effect effect-feed">
                <div className="food-bowl" />
                <div className="food-steam" />
              </div>
            )}
            {activeEffect === 'clean' && (
              <div className="effect effect-clean">
                {bubblePositions.map((pos, index) => (
                  <span key={`bubble-${index}`} className="bubble" style={{ left: pos.left, top: pos.top }} />
                ))}
              </div>
            )}
            {activeEffect === 'play' && (
              <div className="effect effect-play">
                <div className="toy-ball" />
              </div>
            )}
            {activeEffect === 'rest' && (
              <div className="effect effect-rest">
                <span>Z</span>
                <span>Z</span>
                <span>Z</span>
              </div>
            )}
            {activeEffect === 'focus' && (
              <div className="effect effect-focus">
                <div className="focus-grid" />
              </div>
            )}
            <div className="sprite-wrapper">
              <img
                className={`sprite ${hatchStatus === 'incubating' ? 'incubating' : ''} ${
                  stats.activity !== 'idle' ? 'active' : ''
                }`}
                src={hatchStatus === 'hatched' ? spriteMap[profile.sprite] : '/sprites/egg.svg'}
                alt="tamagotchi sprite"
              />
            </div>
            <div className="speech">{speech}</div>
            {hatchStatus === 'incubating' && <div className="hatch-timer">{hatchCountdown ?? 0}s</div>}
            {isDead && <div className="death-banner">Needs food • Restart to revive</div>}
          </div>

          <div className="hud">
            <div className="stats stats--wide">
              <StatBar label="Hunger" value={stats.hunger} />
              <StatBar label="Energy" value={stats.energy} />
              <StatBar label="Mood" value={stats.mood} />
              <StatBar label="Cleanliness" value={stats.cleanliness} />
              <div className="stat stat--mini">
                <div className="stat-label">Mess</div>
                <div className="stat-value">{stats.poopCount}/4</div>
              </div>
              <div className="stat stat--mini">
                <div className="stat-label">Scene</div>
                <div className="stat-value">{sceneLabels[scene]}</div>
              </div>
            </div>

            <div className="scene-tabs">
              {sceneOrder.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  className={`scene-tab ${scene === entry ? 'active' : ''}`}
                  onClick={() => handleSceneSelect(entry)}
                >
                  {sceneLabels[entry]}
                </button>
              ))}
            </div>

            <div className="actions actions--dock">
              <button
                type="button"
                className="button button--hatch"
                onClick={startHatch}
                disabled={hatchStatus !== 'egg' || showOnboarding}
              >
                {hatchStatus === 'incubating'
                  ? 'Hatching...'
                  : hatchStatus === 'hatched'
                    ? 'Hatched'
                    : 'Start Hatch'}
              </button>
              <button
                type="button"
                className="button action-button"
                data-action="feed"
                onClick={() => runAction('feed', 'Snack delivered.')}
                disabled={actionDisabled}
              >
                Feed
                <span className="button-meta">Kitchen</span>
              </button>
              <button
                type="button"
                className="button action-button"
                data-action="play"
                onClick={() => runAction('play', 'Play session initiated.')}
                disabled={actionDisabled}
              >
                Play
                <span className="button-meta">Yard</span>
              </button>
              <button
                type="button"
                className="button action-button"
                data-action="clean"
                onClick={() => runAction('clean', 'Cleaning cycle complete.')}
                disabled={actionDisabled}
              >
                Clean
                <span className="button-meta">Bathroom</span>
              </button>
              <button
                type="button"
                className="button action-button"
                data-action="rest"
                onClick={() => runAction('rest', 'Rest mode engaged.')}
                disabled={actionDisabled}
              >
                Rest
                <span className="button-meta">Home</span>
              </button>
              <button
                type="button"
                className="button action-button"
                data-action="focus"
                onClick={() => runAction('focus', 'Focus mode engaged.')}
                disabled={actionDisabled}
              >
                Focus
                <span className="button-meta">Home</span>
              </button>
            </div>
          </div>
        </div>

        <div className="console">
          <div className="console-header">
            <strong>Assistant Console</strong>
            <button type="button" className="button" onClick={() => setShowOnboarding(true)}>
              Re-Onboard
            </button>
          </div>
          <div className="hints">
            {providerHint} Try: hatch, feed, play, clean, rest, focus, status, rename &lt;name&gt;, email.
          </div>
          <div className="field">
            <label htmlFor="system-prompt">System prompt</label>
            <textarea
              id="system-prompt"
              value={systemPrompt}
              onChange={(event) => setSystemPrompt(event.target.value)}
              placeholder="Define the assistant personality and rules..."
              rows={2}
            />
          </div>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Type instructions for your Tama-assistant..."
          />
          <button type="button" className="button" onClick={() => void handleCommand()}>
            Send Command
          </button>
          <div className="log">
            {messages.map((message) => (
              <div key={message.id} className="log-line">
                <strong>{message.role}:</strong> {message.text}
              </div>
            ))}
          </div>
          <ConnectionPanel
            llm={llm}
            agentmail={agentmail}
            onLlmChange={setLlm}
            onAgentmailChange={setAgentmail}
          />
        </div>
      </div>

      <Onboarding
        open={showOnboarding}
        initialProfile={profile}
        initialLlm={llm}
        initialAgentmail={agentmail}
        onComplete={handleOnboardingComplete}
      />
    </div>
  );
}
