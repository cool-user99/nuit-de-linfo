import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Box, Info, Sparkles, Trophy, Zap } from 'lucide-react';
import { LanguageCode } from '../i18n/translations';
import { DeckPack, SpinHistoryEntry, UserProfile } from '../types';

export interface WheelSlice {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  probability: number; // Somme = 100
  color: string;
  tokensDelta: number;
  xpDelta: number;
  chestDelta?: number;
  spinsDelta?: number;
  badgeDelta?: number;
  challengePrompt?: string;
}

const WHEEL_SLICES: WheelSlice[] = [
  {
    id: 'chest',
    label: 'Coffre Mystère',
    shortLabel: 'COFFRE',
    icon: '🧰',
    probability: 8,
    color: '#7a1f2b',
    tokensDelta: 40,
    xpDelta: 60,
    chestDelta: 1,
    challengePrompt: 'Un Coffre Mystère a été ajouté à votre onglet COFFRE !',
  },
  {
    id: 'badge-ia',
    label: 'Badge Roulette IA',
    shortLabel: 'BADGE',
    icon: '🏅',
    probability: 7,
    color: '#5c1420',
    tokensDelta: 35,
    xpDelta: 75,
    badgeDelta: 1,
  },
  {
    id: 'tokens-200',
    label: '+200 Jetons Bonus',
    shortLabel: '200 JETONS',
    icon: '🎁',
    probability: 8,
    color: '#8a6d1f',
    tokensDelta: 200,
    xpDelta: 40,
  },
  {
    id: 'spins-5',
    label: '+2 Tours Bonus',
    shortLabel: '+2 TOURS',
    icon: '🎰',
    probability: 10,
    color: '#e8c04f',
    tokensDelta: 20,
    xpDelta: 30,
    spinsDelta: 2,
  },
  {
    id: 'xp-100',
    label: '+100 XP Savoir',
    shortLabel: '+100 XP',
    icon: '⚡',
    probability: 11,
    color: '#6b1420',
    tokensDelta: 25,
    xpDelta: 100,
  },
  {
    id: 'defi-ia',
    label: 'Défi IA Éclair',
    shortLabel: 'DÉFI IA',
    icon: '🎯',
    probability: 10,
    color: '#c08a28',
    tokensDelta: 60,
    xpDelta: 85,
    challengePrompt: 'Relevez un duel Bluff dans Cartes Mystères pour doubler vos XP !',
  },
  {
    id: 'tokens-100',
    label: '+100 Jetons Bonus',
    shortLabel: '100 JETONS',
    icon: '🎁',
    probability: 11,
    color: '#5c1420',
    tokensDelta: 100,
    xpDelta: 35,
  },
  {
    id: 'xp-50',
    label: '+50 XP Focus',
    shortLabel: '+50 XP',
    icon: '✨',
    probability: 11,
    color: '#a9842c',
    tokensDelta: 30,
    xpDelta: 50,
  },
  {
    id: 'respin',
    label: 'Relance Gratuite',
    shortLabel: 'RELANCE',
    icon: '🔄',
    probability: 8,
    color: '#7a1f2b',
    tokensDelta: 15,
    xpDelta: 25,
    spinsDelta: 1,
  },
  {
    id: 'tokens-150',
    label: '+150 Jetons Or',
    shortLabel: '150 JETONS',
    icon: '🪙',
    probability: 7,
    color: '#6b1420',
    tokensDelta: 150,
    xpDelta: 45,
  },
  {
    id: 'tokens-300',
    label: '+300 Jetons Master',
    shortLabel: '300 JETONS',
    icon: '💰',
    probability: 5,
    color: '#b8860b',
    tokensDelta: 300,
    xpDelta: 90,
  },
  {
    id: 'jackpot-500',
    label: 'JACKPOT +500 Jetons',
    shortLabel: '500 JETONS',
    icon: '👑',
    probability: 4,
    color: '#d4af37',
    tokensDelta: 500,
    xpDelta: 180,
    badgeDelta: 1,
  },
];

interface SmartRouletteProps {
  pack: DeckPack;
  profile: UserProfile;
  reducedMotion: boolean;
  spinHistory: SpinHistoryEntry[];
  language: LanguageCode;
  onSpinResult: (slice: WheelSlice) => void;
  onOpenCards?: () => void;
  isAuthenticated: boolean;
  onAuthRequired: () => void;
}

export const SmartRoulette: React.FC<SmartRouletteProps> = ({
  pack,
  profile,
  reducedMotion,
  spinHistory,
  onSpinResult,
  onOpenCards,
  isAuthenticated,
  onAuthRequired,
}) => {
  const [subTab, setSubTab] = useState<'wheel' | 'chest'>('wheel');
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [turboMode, setTurboMode] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [bonusSpins, setBonusSpins] = useState(3);
  const [chestsCount, setChestsCount] = useState(1);
  const [wheelMedals, setWheelMedals] = useState(5);
  const [lastWon, setLastWon] = useState<WheelSlice | null>(null);
  const [chestOpenedReward, setChestOpenedReward] = useState<string | null>(null);
  const [showBadgeInfo, setShowBadgeInfo] = useState(false);
  const autoTimerRef = useRef<number | null>(null);

  const aiRecommendedSlice = useMemo(() => {
    const weakest = Object.values(profile.categoryMastery).sort((a, b) => a.mastery - b.mastery)[0];
    if (profile.tokens < 150) return WHEEL_SLICES[6];
    if (weakest && weakest.mastery < 0.45) return WHEEL_SLICES[5];
    return WHEEL_SLICES[0];
  }, [profile.categoryMastery, profile.tokens]);

  // 12 parts visuelles régulières (30° chacune) pour un rendu symétrique fidèle à la maquette,
  // tout en utilisant les vraies probabilités pondérées lors du tirage aléatoire !
  const sliceCount = WHEEL_SLICES.length;
  const sweepDeg = 360 / sliceCount;

  const segments = useMemo(() => {
    return WHEEL_SLICES.map((slice, idx) => {
      const startAngle = idx * sweepDeg - sweepDeg / 2;
      const endAngle = startAngle + sweepDeg;
      const midAngle = idx * sweepDeg;
      return { slice, startAngle, endAngle, midAngle };
    });
  }, [sweepDeg]);

  const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const describeArc = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 0 0 ${end.x} ${end.y} Z`;
  };

  const triggerSpin = () => {
    if (isSpinning) return;
    if (!isAuthenticated) {
      onAuthRequired();
      return;
    }
    setIsSpinning(true);
    setBonusSpins((s) => Math.max(0, s - 1));

    // Tirage pondéré selon la probabilité réelle de chaque lot
    const totalProb = WHEEL_SLICES.reduce((sum, s) => sum + s.probability, 0);
    let roll = Math.random() * totalProb;
    let picked = segments[segments.length - 1];
    for (const seg of segments) {
      roll -= seg.slice.probability;
      if (roll <= 0) {
        picked = seg;
        break;
      }
    }

    const targetMod = (360 - picked.midAngle) % 360;
    const turns = reducedMotion ? 0 : turboMode ? 360 * 2 : 360 * 5;
    const nextRotation = rotation - (rotation % 360) + turns + targetMod;
    setRotation(nextRotation);

    const spinMs = reducedMotion ? 80 : turboMode ? 550 : 2500;
    window.setTimeout(() => {
      setIsSpinning(false);
      setLastWon(picked.slice);
      if (picked.slice.chestDelta) {
        setChestsCount((c) => c + picked.slice.chestDelta!);
      }
      if (picked.slice.spinsDelta) {
        setBonusSpins((s) => s + picked.slice.spinsDelta!);
      }
      if (picked.slice.badgeDelta) {
        setWheelMedals((m) => Math.min(8, m + picked.slice.badgeDelta!));
      }
      onSpinResult(picked.slice);
    }, spinMs);
  };

  // Gestion Auto Spin propre
  useEffect(() => {
    if (!autoSpin || isSpinning || subTab !== 'wheel') return;
    autoTimerRef.current = window.setTimeout(() => {
      triggerSpin();
    }, 850);
    return () => {
      if (autoTimerRef.current) window.clearTimeout(autoTimerRef.current);
    };
  });

  const handleOpenChest = () => {
    if (chestsCount <= 0) return;
    if (!isAuthenticated) {
      onAuthRequired();
      return;
    }
    setChestsCount((c) => c - 1);
    const chestSlice: WheelSlice = {
      id: 'chest-open',
      label: 'Coffre Ouvert (+180 Jetons & +120 XP)',
      shortLabel: 'COFFRE OUVERT',
      icon: '✨',
      probability: 100,
      color: '#d4af37',
      tokensDelta: 180,
      xpDelta: 120,
      badgeDelta: 1,
    };
    setWheelMedals((m) => Math.min(8, m + 1));
    setChestOpenedReward('Trésor découvert : +180 Jetons de Savoir, +120 XP & +1 Médaille Roulette !');
    onSpinResult(chestSlice);
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      {/* Bandeau conseil IA discret */}
      <div className="dealer-banner" role="status" style={{ marginBottom: 0 }}>
        <div className="dealer-avatar-badge" aria-hidden="true">
          🎯
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '0.78rem', color: '#e8c66b', fontWeight: 800 }}>
            Croupier IA • Recommandation personnalisée (0 € réel)
          </div>
          <div style={{ fontSize: '0.88rem' }}>
            Lot idéal pour votre profil : <strong>{aiRecommendedSlice.label}</strong> (
            {aiRecommendedSlice.probability}% de chance) — vos gains alimentent directement vos{' '}
            {pack.tokenLabel} et XP.
          </div>
        </div>
      </div>

      {/* Grille 3 Colonnes exacte : Prize List | Wonder Wheel / Chest | Results + Badges */}
      <div className="wonder-grid">
        {/* COLONNE GAUCHE : PRIZE LIST */}
        <aside className="wonder-side-card" aria-label="Liste des lots de la roulette">
          <h3 className="wonder-side-title">
            <span>Liste des lots</span>
            <span style={{ color: '#f0d57a' }}>Proba %</span>
          </h3>
          <ul className="wonder-prize-list">
            {WHEEL_SLICES.map((s) => (
              <li key={s.id} className="wonder-prize-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.05rem' }} aria-hidden="true">
                    {s.icon}
                  </span>
                  <span>{s.label}</span>
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', color: '#e8c66b', fontSize: '0.74rem' }}>
                  {s.probability}%
                </span>
              </li>
            ))}
          </ul>
        </aside>

        {/* COLONNE CENTRALE : WONDER WHEEL / COFFRE */}
        <section className="wonder-center-stage" aria-label="Roue Merveille et Coffres">
          <div className="wonder-mode-tabs" role="tablist" aria-label="Mode Roulette ou Coffre">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'wheel'}
              className="wonder-mode-tab"
              onClick={() => setSubTab('wheel')}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>WONDER WHEEL</span>
              <span className="wonder-tab-count">{Math.max(1, bonusSpins)}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'chest'}
              className="wonder-mode-tab"
              onClick={() => setSubTab('chest')}
            >
              <Box size={15} aria-hidden="true" />
              <span>COFFRE</span>
              <span className="wonder-tab-count">{chestsCount}</span>
            </button>
          </div>

          {subTab === 'wheel' ? (
            <>
              <div className="wonder-wheel-glow">
                {/* Pin doré en haut à 12h */}
                <svg
                  width="30"
                  height="38"
                  viewBox="0 0 30 38"
                  className="wonder-pointer-pin"
                  aria-hidden="true"
                >
                  <path
                    d="M15 36 C15 36 3 20 3 12 A12 12 0 1 1 27 12 C27 20 15 36 15 36 Z"
                    fill="#fde047"
                    stroke="#713f12"
                    strokeWidth="2"
                  />
                  <circle cx="15" cy="12" r="4" fill="#fffbeb" />
                </svg>

                <motion.svg
                  width="340"
                  height="340"
                  viewBox="0 0 340 340"
                  animate={{ rotate: rotation }}
                  transition={
                    reducedMotion
                      ? { duration: 0.05 }
                      : { duration: turboMode ? 0.5 : 2.4, ease: [0.16, 0.88, 0.22, 1] }
                  }
                  role="img"
                  aria-label="Roue lumineuse à 12 lots avec probabilités transparentes"
                >
                  <defs>
                    <linearGradient id="rimNeon" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#f0d57a" />
                      <stop offset="50%" stopColor="#d4af37" />
                      <stop offset="100%" stopColor="#7a1f2b" />
                    </linearGradient>
                  </defs>

                  {/* Anneau extérieur néon */}
                  <circle cx="170" cy="170" r="164" fill="#1e103c" stroke="url(#rimNeon)" strokeWidth="6" />

                  {segments.map(({ slice, startAngle, endAngle, midAngle }) => {
                    const textPos = polarToCartesian(170, 170, 102, midAngle);
                    const iconPos = polarToCartesian(170, 170, 134, midAngle);
                    const pegPos = polarToCartesian(170, 170, 155, startAngle);
                    return (
                      <g key={slice.id}>
                        <path
                          d={describeArc(170, 170, 152, startAngle, endAngle)}
                          fill={slice.color}
                          stroke="rgba(255,255,255,0.28)"
                          strokeWidth="1.5"
                        />
                        <text
                          x={textPos.x}
                          y={textPos.y}
                          fill="#ffffff"
                          fontSize="8.8"
                          fontWeight="800"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${midAngle - 90}, ${textPos.x}, ${textPos.y})`}
                        >
                          {slice.shortLabel}
                        </text>
                        <text
                          x={iconPos.x}
                          y={iconPos.y}
                          fontSize="14"
                          textAnchor="middle"
                          dominantBaseline="middle"
                        >
                          {slice.icon}
                        </text>
                        <circle cx={pegPos.x} cy={pegPos.y} r="3.2" fill="#fde047" />
                      </g>
                    );
                  })}
                </motion.svg>

                {/* Bouton central doré SPIN */}
                <button
                  type="button"
                  className="wonder-spin-hub"
                  disabled={isSpinning}
                  onClick={triggerSpin}
                  aria-label="Lancer la roulette"
                >
                  <span style={{ fontSize: '1.05rem', letterSpacing: '0.04em' }}>
                    {isSpinning ? '...' : 'SPIN'}
                  </span>
                  <span style={{ fontSize: '0.78rem', opacity: 0.85 }}>
                    x{Math.max(1, bonusSpins)}
                  </span>
                </button>
              </div>

              {/* Boutons AUTO SPIN & TURBO MODE */}
              <div className="wonder-bottom-controls">
                <button
                  type="button"
                  className={`wonder-ctrl-btn ${autoSpin ? 'wonder-ctrl-btn--active' : ''}`}
                  aria-pressed={autoSpin}
                  onClick={() => setAutoSpin((p) => !p)}
                >
                  {autoSpin ? 'AUTO SPIN : ON' : 'AUTO SPIN'}
                </button>
                <button
                  type="button"
                  className={`wonder-ctrl-btn ${turboMode ? 'wonder-ctrl-btn--active' : ''}`}
                  aria-pressed={turboMode}
                  onClick={() => setTurboMode((p) => !p)}
                >
                  <Zap size={14} style={{ verticalAlign: '-2px', marginRight: 5 }} aria-hidden="true" />
                  {turboMode ? 'TURBO : ON' : 'TURBO MODE'}
                </button>
              </div>

              {lastWon && (
                <motion.div
                  role="status"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '12px',
                    border: '1px solid #f0d57a',
                    background: 'rgba(212, 175, 55, 0.16)',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontWeight: 800 }}>
                    {lastWon.icon} {lastWon.label} (+{lastWon.tokensDelta} jetons • +{lastWon.xpDelta} XP)
                  </div>
                  {lastWon.challengePrompt && (
                    <div style={{ marginTop: '0.35rem', fontSize: '0.82rem' }}>
                      {lastWon.challengePrompt}{' '}
                      {onOpenCards && (
                        <button type="button" className="level-chip" onClick={onOpenCards}>
                          Ouvrir Cartes Mystères
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
              <div style={{ fontSize: '4rem' }} aria-hidden="true">
                🧰
              </div>
              <h3 style={{ margin: 0 }}>Coffres Mystères disponibles : {chestsCount}</h3>
              <p style={{ margin: 0, maxWidth: '380px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Ouvrez vos coffres gagnés sur la Wonder Wheel pour obtenir de gros bonus de Jetons,
                d’XP et des médailles de maîtrise !
              </p>
              <button
                type="button"
                className="btn-pink-cta"
                disabled={chestsCount <= 0}
                onClick={handleOpenChest}
              >
                {chestsCount > 0 ? 'Ouvrir un Coffre Mystère' : 'Gagnez un coffre sur la roue !'}
              </button>
              {chestOpenedReward && (
                <div className="card-tip-box" role="status">
                  {chestOpenedReward}
                </div>
              )}
            </div>
          )}
        </section>

        {/* COLONNE DROITE : RÉSULTATS & BADGE RESULT */}
        <div style={{ display: 'grid', gap: '1rem' }}>
          <section className="wonder-side-card" aria-label="Résultats récents">
            <h3 className="wonder-side-title">
              <span>Résultats tirages</span>
              <Trophy size={15} color="#facc15" aria-hidden="true" />
            </h3>

            {spinHistory.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Cliquez sur le bouton central <strong>SPIN</strong> pour lancer votre premier tour !
              </p>
            ) : (
              <div>
                {spinHistory.slice(0, 6).map((entry) => (
                  <div key={entry.id} className="wonder-result-row">
                    <div>
                      <div style={{ fontWeight: 800, color: '#f8fafc' }}>{entry.sliceLabel}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        Probabilité : {entry.probabilityPercent}%
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, color: '#34d399' }}>{entry.rewardText}</div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                        {entry.timestamp}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="wonder-side-card" aria-label="Progression badges roulette">
            <h3 className="wonder-side-title">
              <span>Résultat Badges ({wheelMedals}/8)</span>
              <button
                type="button"
                className="btn-ghost"
                style={{ minHeight: 28, padding: '0 6px' }}
                aria-label="Information sur les médailles roulette"
                onClick={() => setShowBadgeInfo((p) => !p)}
              >
                <Info size={14} aria-hidden="true" />
              </button>
            </h3>

            {showBadgeInfo && (
              <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', margin: '0 0 0.6rem' }}>
                Obtenez 8 médailles en tombant sur « Badge », « Jackpot » ou en ouvrant des Coffres !
              </p>
            )}

            <div className="wonder-medal-row">
              {Array.from({ length: 8 }).map((_, idx) => {
                const won = idx < wheelMedals;
                return (
                  <div
                    key={idx}
                    className={`wonder-medal ${won ? 'wonder-medal--won' : ''}`}
                    title={won ? `Médaille #${idx + 1} débloquée` : `Médaille #${idx + 1} à débloquer`}
                  >
                    <Award size={14} color={won ? '#e9d5ff' : '#94a3b8'} aria-hidden="true" />
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
