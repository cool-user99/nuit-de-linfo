import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, X, XCircle } from 'lucide-react';
import { computeBluffPayout, RARITY_LABELS } from '../ai/adaptiveEngine';
import { CasinoCard } from '../types';

interface BluffDuelModalProps {
  card: CasinoCard | null;
  availableTokens: number;
  tokenLabel: string;
  onClose: () => void;
  onResolve: (result: {
    card: CasinoCard;
    stake: number;
    guessedTrue: boolean;
    isCorrect: boolean;
    netDelta: number;
    rewardTokens: number;
  }) => void;
}

export const BluffDuelModal: React.FC<BluffDuelModalProps> = ({
  card,
  availableTokens,
  tokenLabel,
  onClose,
  onResolve,
}) => {
  const [selectedTier, setSelectedTier] = useState<'prudent' | 'confiant' | 'allin'>('prudent');
  const [showHint, setShowHint] = useState(false);
  const [verdict, setVerdict] = useState<{
    guessedTrue: boolean;
    isCorrect: boolean;
    stake: number;
    netDelta: number;
    rewardTokens: number;
  } | null>(null);

  useEffect(() => {
    setSelectedTier('prudent');
    setShowHint(false);
    setVerdict(null);
  }, [card?.id]);

  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, onClose]);

  if (!card) return null;

  const prudentStake = Math.min(10, Math.max(5, availableTokens));
  const confiantStake = Math.min(25, Math.max(10, availableTokens));
  const allInStake = Math.max(10, Math.round(availableTokens * 0.5));

  const stakeMap = {
    prudent: prudentStake,
    confiant: confiantStake,
    allin: Math.min(availableTokens, allInStake),
  };

  const activeStake = Math.min(availableTokens, stakeMap[selectedTier]);
  const previewWin = computeBluffPayout(activeStake, true, card.rarity);

  const handleGuess = (guessedTrue: boolean) => {
    if (verdict) return;
    const isCorrect = guessedTrue === card.bluff.isTrue;
    const payout = computeBluffPayout(activeStake, isCorrect, card.rarity);

    setVerdict({
      guessedTrue,
      isCorrect,
      stake: activeStake,
      netDelta: payout.netDelta,
      rewardTokens: payout.rewardTokens,
    });

    onResolve({
      card,
      stake: activeStake,
      guessedTrue,
      isCorrect,
      netDelta: payout.netDelta,
      rewardTokens: payout.rewardTokens,
    });
  };

  return (
    <motion.div
      className="casino-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bluff-modal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        className="casino-modal"
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '0.75rem',
          }}
        >
          <div>
            <span className={`rarity-pill rarity-pill--${card.rarity}`}>
              {RARITY_LABELS[card.rarity]} • Cote ×{previewWin.multiplier.toFixed(1)}
            </span>
            <h3 id="bluff-modal-title" style={{ margin: '0.4rem 0 0' }}>
              Duel Bluff ou Vérité — {card.title}
            </h3>
          </div>
          <button
            type="button"
            className="btn-ghost"
            aria-label="Fermer le duel de bluff"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.5rem 0 1rem' }}>
          Zéro argent réel : vos {tokenLabel} mesurent votre confiance et débloquent des synergies.
        </p>

        <blockquote
          style={{
            margin: '0 0 1rem',
            padding: '1rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(255, 255, 255, 0.06)',
            borderLeft: '4px solid var(--accent-gold)',
            fontSize: '1.05rem',
            fontWeight: 600,
          }}
        >
          « {card.bluff.statement} »
        </blockquote>

        {!verdict ? (
          <>
            <div style={{ marginBottom: '0.85rem' }}>
              <button
                type="button"
                className="btn-ghost"
                aria-expanded={showHint}
                onClick={() => setShowHint((prev) => !prev)}
              >
                <HelpCircle size={16} aria-hidden="true" />
                {showHint ? 'Masquer l’indice du Croupier' : 'Indice gratuit du Croupier'}
              </button>
              {showHint && (
                <p
                  style={{
                    margin: '0.5rem 0 0',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(56, 189, 248, 0.12)',
                    fontSize: '0.88rem',
                  }}
                >
                  Indice : {card.bluff.subtleHint}
                </p>
              )}
            </div>

            <div>
              <p style={{ margin: '0 0 0.35rem', fontSize: '0.88rem', fontWeight: 700 }}>
                1. Calibrez votre mise ({availableTokens} {tokenLabel} disponibles) :
              </p>
              <div className="stake-grid" role="group" aria-label="Choix de mise en jetons">
                <button
                  type="button"
                  className="stake-btn"
                  aria-pressed={selectedTier === 'prudent'}
                  onClick={() => setSelectedTier('prudent')}
                >
                  <span>Prudent</span>
                  <small>{stakeMap.prudent} jetons</small>
                </button>
                <button
                  type="button"
                  className="stake-btn"
                  aria-pressed={selectedTier === 'confiant'}
                  onClick={() => setSelectedTier('confiant')}
                >
                  <span>Confiant</span>
                  <small>{stakeMap.confiant} jetons</small>
                </button>
                <button
                  type="button"
                  className="stake-btn"
                  aria-pressed={selectedTier === 'allin'}
                  onClick={() => setSelectedTier('allin')}
                >
                  <span>All-In 50%</span>
                  <small>{stakeMap.allin} jetons</small>
                </button>
              </div>
              <p style={{ fontSize: '0.82rem', color: 'var(--accent-emerald)', margin: '0 0 1rem' }}>
                Gain potentiel si correct : +{previewWin.netDelta} {tokenLabel} nets (retour total{' '}
                {previewWin.rewardTokens})
              </p>
            </div>

            <div>
              <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem', fontWeight: 700 }}>
                2. Le Croupier dit-il la vérité ou bluffe-t-il ?
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => handleGuess(true)}
                >
                  <CheckCircle2 size={18} aria-hidden="true" />
                  C’est Vrai
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => handleGuess(false)}
                >
                  <ShieldAlert size={18} aria-hidden="true" />
                  C’est un Bluff !
                </button>
              </div>
            </div>
          </>
        ) : (
          <div
            role="status"
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${
                verdict.isCorrect ? 'var(--accent-emerald)' : 'var(--accent-crimson)'
              }`,
              background: verdict.isCorrect
                ? 'rgba(52, 211, 153, 0.12)'
                : 'rgba(251, 113, 133, 0.12)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 800 }}>
              {verdict.isCorrect ? (
                <>
                  <CheckCircle2 size={20} color="#34d399" aria-hidden="true" />
                  <span>
                    Bien joué ! +{verdict.netDelta} {tokenLabel} nets (Maîtrise IA renforcée)
                  </span>
                </>
              ) : (
                <>
                  {verdict.stake > 0 ? (
                    <XCircle size={20} color="#fb7185" aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={20} color="#facc15" aria-hidden="true" />
                  )}
                  <span>
                    Le Croupier vous a eu ! ({verdict.netDelta} {tokenLabel}) — L’IA adapte le
                    prochain tirage.
                  </span>
                </>
              )}
            </div>

            <p style={{ margin: '0.75rem 0 0', fontSize: '0.94rem' }}>{card.bluff.explanation}</p>

            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn-primary" onClick={onClose}>
                Continuer à la table
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
