import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, Send, Sparkles } from 'lucide-react';
import { sendAiChat } from '../api/backendClient';
import { LanguageCode, TRANSLATIONS } from '../i18n/translations';
import { AppTab, DeckPack, UserProfile } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedTab?: AppTab;
  suggestedChallenge?: string | null;
  source?: string;
}

interface AiCopilotViewProps {
  pack: DeckPack;
  profile: UserProfile;
  xp: number;
  level: number;
  badgesCount: number;
  language: LanguageCode;
  openAiKey: string;
  onNavigateTab: (tab: AppTab) => void;
}

export const AiCopilotView: React.FC<AiCopilotViewProps> = ({
  pack,
  profile,
  xp,
  level,
  badgesCount,
  language,
  openAiKey,
  onNavigateTab,
}) => {
  const t = TRANSLATIONS[language].assistant;
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const askAssistant = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await sendAiChat({
        message: trimmed,
        pack,
        profile,
        xp,
        level,
        badgesCount,
        language,
        openAiKey,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          suggestedTab: res.suggested_tab,
          suggestedChallenge: res.suggested_challenge,
          source: res.source,
        },
      ]);
    } catch {
      // Fallback local intelligent si backend arrêté
      const weakest = Object.values(profile.categoryMastery).sort((a, b) => a.mastery - b.mastery)[0];
      const cat = weakest?.category ?? pack.cards[0]?.category ?? 'Accessibilité';
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `Conseil local (BKT) : avec ${xp} XP et ${profile.tokens} ${pack.tokenLabel}, renforcez « ${cat} » en retournant une carte mystère ou en lançant la Roulette IA.`,
          suggestedTab: 'cards',
          suggestedChallenge: `Défi adapté : réussissez 1 duel Bluff sur « ${cat} »`,
          source: 'local-bkt',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="nebula-shell" aria-label={t.title}>
      <div className="nebula-header">
        <div className="nebula-orb" aria-hidden="true">
          ✦
        </div>
        <h3 style={{ margin: '0.65rem 0 0.25rem', fontSize: '1.45rem', fontWeight: 800 }}>
          {t.title}
        </h3>
        <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: '560px' }}>{t.subtitle}</p>

        {/* Suggestions rapides façon Nebula */}
        <div className="nebula-quick-grid">
          {[t.quick1, t.quick2, t.quick3, t.quick4].map((q) => (
            <button
              key={q}
              type="button"
              className="nebula-quick-card"
              onClick={() => void askAssistant(q)}
            >
              <Sparkles size={15} color="#e3c76b" aria-hidden="true" />
              <span>{q}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Fil de discussion */}
      {messages.length > 0 && (
        <div className="nebula-messages" aria-live="polite">
          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`nebula-bubble ${
                m.role === 'user' ? 'nebula-bubble--user' : 'nebula-bubble--ai'
              }`}
            >
              <p style={{ margin: 0 }}>{m.text}</p>
              {m.suggestedChallenge && (
                <div className="card-tip-box" style={{ marginTop: '0.55rem' }}>
                  <strong>{t.challengePrefix}</strong> {m.suggestedChallenge}
                </div>
              )}
              {m.role === 'assistant' && m.suggestedTab && (
                <div style={{ marginTop: '0.55rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: '36px', padding: '0.3rem 0.75rem', fontSize: '0.82rem' }}
                    onClick={() => onNavigateTab(m.suggestedTab!)}
                  >
                    <Compass size={14} aria-hidden="true" />
                    {t.goToSection} ({TRANSLATIONS[language].nav[m.suggestedTab]})
                  </button>
                  {m.source && (
                    <small style={{ color: 'var(--text-muted)' }}>({m.source})</small>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Zone de saisie */}
      <form
        className="nebula-input-bar"
        onSubmit={(e) => {
          e.preventDefault();
          void askAssistant(input);
        }}
      >
        <label htmlFor="ai-copilot-input" className="sr-only">
          {t.placeholder}
        </label>
        <input
          id="ai-copilot-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.placeholder}
          className="nebula-input"
        />
        <button type="submit" className="btn-primary" disabled={loading || !input.trim()}>
          <Send size={16} aria-hidden="true" />
          {t.send}
        </button>
      </form>
    </section>
  );
};
