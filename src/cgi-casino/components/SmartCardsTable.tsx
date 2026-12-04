import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  Dices,
  Heart,
  Info,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { RARITY_LABELS, resolveExplanationLevel } from '../ai/adaptiveEngine';
import { CardSuit, CasinoCard, DeckPack, ExplanationLevel, UserProfile } from '../types';

const SUIT_META: Record<CardSuit, { symbol: string; color: string; label: string }> = {
  coeur: { symbol: '♥', color: '#dc2626', label: 'Cœur' },
  carreau: { symbol: '♦', color: '#dc2626', label: 'Carreau' },
  pique: { symbol: '♠', color: '#0f172a', label: 'Pique' },
  trefle: { symbol: '♣', color: '#0f172a', label: 'Trèfle' },
};

const LEVEL_LABELS: Record<ExplanationLevel, string> = {
  debutant: 'Débutant',
  confirme: 'Confirmé',
  expert: 'Expert',
};

const RANK_BY_RARITY = ['2', '6', '7', '8', '10', 'J', 'Q', 'K', 'A'];

function getCardRank(card: CasinoCard, index: number): string {
  if (card.rarity === 'legendaire') return 'A';
  if (card.rarity === 'epique') return 'K';
  if (card.rarity === 'rare') return index % 2 === 0 ? 'J' : 'Q';
  return RANK_BY_RARITY[index % 5];
}

interface SmartCardsTableProps {
  pack: DeckPack;
  hand: CasinoCard[];
  recommendedCardId: string;
  dealerMessage: string;
  dealerName: string;
  dealerBadge: string;
  profile: UserProfile;
  onDeal: (randomMode: boolean) => void;
  onFlipCard: (card: CasinoCard) => void;
  onCollectCard: (card: CasinoCard) => void;
  onOpenBluff: (card: CasinoCard) => void;
  isAuthenticated: boolean;
  onAuthRequired: () => void;
}

export const SmartCardsTable: React.FC<SmartCardsTableProps> = ({
  pack,
  hand,
  recommendedCardId,
  dealerMessage,
  dealerName,
  dealerBadge,
  profile,
  onDeal,
  onFlipCard,
  onCollectCard,
  onOpenBluff,
  isAuthenticated,
  onAuthRequired,
}) => {
  const [gameMode, setGameMode] = useState<'idle' | 'play' | 'learn'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [lives, setLives] = useState(4);
  const [tableScore, setTableScore] = useState(0);
  const [activeCard, setActiveCard] = useState<CasinoCard | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<ExplanationLevel>('debutant');
  const [clickedHistory, setClickedHistory] = useState<CasinoCard[]>([]);
  const [selectedTray, setSelectedTray] = useState<CasinoCard[]>([]);
  const [showRuleInfo, setShowRuleInfo] = useState(false);

  // Cartes visibles sur le tapis (main de 3 cartes IA + 2 cartes complémentaires du pack pour un tapis vivant de 5-6 cartes !)
  const tableCards = useMemo(() => {
    const extras = pack.cards.filter((c) => !hand.some((h) => h.id === c.id)).slice(0, 3);
    return [...hand, ...extras].slice(0, 6);
  }, [hand, pack.cards]);

  // Chrono en mode Jeu uniquement
  useEffect(() => {
    if (gameMode !== 'play') return;
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [gameMode, secondsLeft]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  // Calcul de progression de main cible : Paire Thématique (2 cartes de même catégorie)
  const pairProgress = useMemo(() => {
    const counts = new Map<string, number>();
    let best = 0;
    for (const c of selectedTray) {
      const next = (counts.get(c.category) ?? 0) + 1;
      counts.set(c.category, next);
      if (next > best) best = next;
    }
    return Math.min(2, best);
  }, [selectedTray]);

  const handleStartMode = (mode: 'play' | 'learn') => {
    setGameMode(mode);
    setSecondsLeft(120);
    setLives(4);
  };

  const handleInspectCard = (card: CasinoCard) => {
    if (gameMode === 'idle') {
      setGameMode('learn');
    }
    setActiveCard(card);
    setSelectedLevel(resolveExplanationLevel(profile, card));
    onFlipCard(card);
    setClickedHistory((prev) => [card, ...prev.filter((c) => c.id !== card.id)].slice(0, 3));
  };

  const handleValidateCard = (card: CasinoCard) => {
    onCollectCard(card);
    setTableScore((s) => s + card.tokenReward);
    setSelectedTray((prev) => {
      if (prev.some((c) => c.id === card.id)) return prev;
      return [...prev, card].slice(-5);
    });
    setActiveCard(null);
  };

  return (
    <div style={{ display: 'grid', gap: '0.9rem' }}>
      {/* Barre d'actions Sabot IA + Pity Timer */}
      <div className="table-toolbar" style={{ marginBottom: 0 }}>
        <div className="table-actions">
          <button type="button" className="btn-primary" onClick={() => onDeal(false)}>
            <RefreshCw size={17} aria-hidden="true" />
            Distribuer (Sabot IA — D)
          </button>

          <button type="button" className="btn-secondary" onClick={() => onDeal(true)}>
            <Dices size={17} aria-hidden="true" />
            Coup de Poker (Aléatoire — R)
          </button>
        </div>

        <div className="dealer-banner" role="status" style={{ margin: 0, flex: '1 1 280px', padding: '0.5rem 0.85rem' }}>
          <div className="dealer-avatar-badge" aria-hidden="true" style={{ width: 34, height: 34, fontSize: '1.05rem' }}>
            {dealerBadge}
          </div>
          <div style={{ fontSize: '0.82rem' }}>
            <strong style={{ color: '#e8c66b' }}>{dealerName} :</strong> {dealerMessage}
          </div>
        </div>
      </div>

      {/* TABLE POKER ÉMERAUDE (Design Poker Skill Drop + Smart Cards documentées) */}
      <section className="poker-table-shell" aria-label="Table Smart Cards — Poker Skill Drop">
        {/* HUD Haut */}
        <div className="poker-hud-bar">
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div className="poker-hud-pill">
              <span style={{ color: '#6ee7b7' }}>SCORE</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.95rem' }}>{tableScore}</span>
            </div>
            <div className="poker-hud-pill">
              <span style={{ color: '#6ee7b7' }}>TEMPS</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.95rem' }}>
                {gameMode === 'learn' ? '∞ Libre' : formatTimer(secondsLeft)}
              </span>
            </div>
          </div>

          <div className="poker-hud-pill" style={{ borderColor: '#fde047' }}>
            <span>Main cible : Paire Thématique (2 cartes même thème)</span>
            <button
              type="button"
              onClick={() => setShowRuleInfo((p) => !p)}
              aria-label="Explication de la règle"
              style={{
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                borderRadius: '50%',
                width: 20,
                height: 20,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <Info size={12} aria-hidden="true" />
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <div className="poker-hud-pill">
              <span style={{ color: '#6ee7b7' }}>VIES</span>
              {gameMode === 'learn' ? (
                <span style={{ color: '#93c5fd' }}>Illimité</span>
              ) : (
                <span style={{ display: 'inline-flex', gap: '2px' }}>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Heart
                      key={i}
                      size={14}
                      fill={i < lives ? '#ef4444' : 'transparent'}
                      color="#ef4444"
                      aria-hidden="true"
                    />
                  ))}
                </span>
              )}
            </div>

            {gameMode !== 'idle' && (
              <button
                type="button"
                className="poker-hud-pill"
                style={{ cursor: 'pointer', color: '#fde047' }}
                onClick={() => setGameMode(gameMode === 'play' ? 'learn' : 'play')}
              >
                {gameMode === 'play' ? 'Mode Apprentissage' : 'Mode Chrono'}
              </button>
            )}

            {gameMode !== 'idle' && (
              <button
                type="button"
                className="poker-hud-pill"
                aria-label="Quitter la partie"
                style={{ cursor: 'pointer', color: '#fca5a5', borderColor: '#fca5a5' }}
                onClick={() => {
                  setGameMode('idle');
                  setActiveCard(null);
                }}
              >
                <LogOut size={13} aria-hidden="true" />
                Quitter
              </button>
            )}
          </div>
        </div>

        {showRuleInfo && (
          <div className="card-tip-box" style={{ margin: 0 }}>
            Cliquez sur une carte du tapis pour lire son explication documentée (Débutant / Confirmé /
            Expert). Collectez 2 cartes d’un même thème pour former une <strong>Paire</strong> et
            remporter des {pack.tokenLabel} !
          </div>
        )}

        {/* Tapis Émeraude Quadrillé avec les Cartes à Jouer Thématiques */}
        <div className="poker-felt-canvas">
          {gameMode === 'idle' && (
            <div className="poker-start-overlay">
              <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, letterSpacing: '0.04em' }}>
                SMART CARDS — POKER SKILL DROP
              </h3>
              <p style={{ margin: 0, maxWidth: '460px', fontSize: '0.88rem', color: '#cbd5e1' }}>
                Explorez les cartes thématiques à 3 niveaux de difficulté avec explications
                documentées et duels Bluff IA.
              </p>
              <button
                type="button"
                className="poker-play-btn"
                onClick={() => {
                  if (!isAuthenticated) {
                    onAuthRequired();
                    return;
                  }
                  handleStartMode('play');
                }}
              >
                PLAY GAME
              </button>
              <button
                type="button"
                className="poker-learn-btn"
                onClick={() => handleStartMode('learn')}
              >
                Learn Mode (Sans chrono • Sans vies • À votre rythme)
              </button>
            </div>
          )}

          {tableCards.map((card, idx) => {
            const suit = SUIT_META[card.suit];
            const rank = getCardRank(card, idx);
            const isRecommended = card.id === recommendedCardId;
            const isCollected = profile.collectedCardIds.includes(card.id);
            const adaptiveLvl = resolveExplanationLevel(profile, card);

            return (
              <motion.button
                key={card.id}
                type="button"
                className={`playing-card-btn ${
                  isRecommended ? 'playing-card-btn--recommended' : ''
                } ${isCollected ? 'playing-card-btn--collected' : ''}`}
                initial={{ opacity: 0, y: -18, rotate: (idx % 2 === 0 ? -1 : 1) * 2 }}
                animate={{ opacity: 1, y: 0, rotate: (idx % 2 === 0 ? -1 : 1) * 1.5 }}
                transition={{ duration: 0.25, delay: idx * 0.05 }}
                onClick={() => handleInspectCard(card)}
                aria-label={`Ouvrir la carte ${card.title}, niveau ${LEVEL_LABELS[adaptiveLvl]}`}
              >
                <div className="playing-card-corner" style={{ color: suit.color }}>
                  <span>{rank}</span>
                  <span>{suit.symbol}</span>
                </div>

                <div className="playing-card-center">
                  {isRecommended && (
                    <span
                      style={{
                        fontSize: '0.62rem',
                        fontWeight: 900,
                        background: '#fef08a',
                        color: '#713f12',
                        padding: '0.1rem 0.4rem',
                        borderRadius: '999px',
                      }}
                    >
                      ★ IA CONSEIL
                    </span>
                  )}
                  <span className="playing-card-suit" style={{ color: suit.color }} aria-hidden="true">
                    {suit.symbol}
                  </span>
                  <span className="playing-card-title">{card.title}</span>
                  <span className="playing-card-lvl-tag">
                    {LEVEL_LABELS[adaptiveLvl]} • {card.category}
                  </span>
                </div>

                <div
                  className="playing-card-corner playing-card-corner--bottom"
                  style={{ color: suit.color }}
                >
                  <span>{rank}</span>
                  <span>{suit.symbol}</span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Plateau Bas : Déjà cliquées + Main sélectionnée 0/5 */}
        <div className="poker-bottom-tray">
          <div className="poker-tray-box">
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#cbd5e1' }}>
              Déjà cliquées ({clickedHistory.length}/3)
            </div>
            <div className="mini-cards-strip">
              {clickedHistory.length === 0 ? (
                <span style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                  Cliquez une carte sur le tapis
                </span>
              ) : (
                clickedHistory.map((c, i) => {
                  const s = SUIT_META[c.suit];
                  return (
                    <div key={c.id} className="mini-playing-card" style={{ color: s.color }}>
                      <span>{getCardRank(c, i)}</span>
                      <span style={{ textAlign: 'center', fontSize: '1.15rem' }}>{s.symbol}</span>
                      <span style={{ textAlign: 'right' }}>{s.symbol}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div
            className="poker-tray-box"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'grid', gap: '0.35rem' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800 }}>
                Sélectionnées {selectedTray.length}/5
              </div>
              <div className="poker-hud-pill" style={{ borderColor: '#facc15', fontSize: '0.74rem' }}>
                Règle : Main Thématique (Paire)
              </div>
              <div className="poker-hud-pill" style={{ fontSize: '0.74rem' }}>
                Progression Paire : {pairProgress}/2
              </div>
            </div>

            <div className="mini-cards-strip" style={{ marginTop: 0 }}>
              {Array.from({ length: 5 }).map((_, idx) => {
                const c = selectedTray[idx];
                if (!c) {
                  return (
                    <div key={idx} className="mini-playing-card mini-playing-card--empty">
                      ?
                    </div>
                  );
                }
                const s = SUIT_META[c.suit];
                return (
                  <div key={c.id} className="mini-playing-card" style={{ color: s.color }}>
                    <span>{getCardRank(c, idx)}</span>
                    <span style={{ textAlign: 'center', fontSize: '1.15rem' }}>{s.symbol}</span>
                    <span style={{ textAlign: 'right' }}>{c.category.slice(0, 5)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Modale d'Explication Documentée Multi-Niveaux quand on clique une carte */}
      {activeCard && (
        <div
          className="casino-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="smart-card-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveCard(null);
          }}
        >
          <div className="casino-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
              <div>
                <span className={`rarity-pill rarity-pill--${activeCard.rarity}`}>
                  <Sparkles size={12} aria-hidden="true" />
                  {RARITY_LABELS[activeCard.rarity]} • {activeCard.category}
                </span>
                <h3 id="smart-card-modal-title" style={{ margin: '0.45rem 0 0' }}>
                  {activeCard.title}
                </h3>
              </div>
              <button
                type="button"
                className="btn-ghost"
                aria-label="Fermer la carte"
                onClick={() => setActiveCard(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div style={{ marginTop: '0.85rem' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '0.35rem' }}>
                Niveau de difficulté &amp; explication documentée :
              </div>
              <div className="level-switcher" role="group" aria-label="Choisir le niveau de difficulté">
                {(['debutant', 'confirme', 'expert'] as ExplanationLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className="level-chip"
                    aria-pressed={selectedLevel === lvl}
                    onClick={() => setSelectedLevel(lvl)}
                  >
                    {LEVEL_LABELS[lvl]}
                    {resolveExplanationLevel(profile, activeCard) === lvl ? ' (Conseillé IA)' : ''}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                marginTop: '0.65rem',
                padding: '0.9rem 1rem',
                borderRadius: '12px',
                background: 'var(--surface-soft)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 800, fontSize: '0.84rem', color: '#e8c66b', marginBottom: '0.35rem' }}>
                <BookOpen size={15} aria-hidden="true" />
                Explication documentée ({LEVEL_LABELS[selectedLevel]})
              </div>
              <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.55 }}>
                {activeCard.levels[selectedLevel]}
              </p>
            </div>

            <div className="card-tip-box">
              <strong>Référence &amp; Conseil pratique :</strong> {activeCard.actionableTip}
              <div style={{ marginTop: '0.4rem', display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                {activeCard.tags.map((tag) => (
                  <span key={tag} className="level-chip" style={{ minHeight: 24, fontSize: '0.7rem' }}>
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '1rem' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  const target = activeCard;
                  setActiveCard(null);
                  onOpenBluff(target);
                }}
              >
                <ShieldAlert size={16} aria-hidden="true" />
                Défier le Bluff du Croupier
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                disabled={profile.collectedCardIds.includes(activeCard.id)}
                onClick={() => handleValidateCard(activeCard)}
              >
                {profile.collectedCardIds.includes(activeCard.id) ? (
                  <>
                    <CheckCircle2 size={16} aria-hidden="true" />
                    Déjà dans ma Main
                  </>
                ) : (
                  <>
                    <Coins size={16} aria-hidden="true" />
                    Valider (+{activeCard.tokenReward} {pack.tokenLabel})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
