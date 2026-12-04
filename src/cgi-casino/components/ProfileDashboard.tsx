import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BadgeCheck,
  Calendar,
  Clock,
  Coins,
  Dices,
  Gift,
  Lock,
  MapPin,
  Pencil,
  Star,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { LanguageCode } from '../i18n/translations';
import { DeckPack, RewardHistoryEntry, UserProfile } from '../types';

export interface BadgeItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  unlocked: boolean;
  icon: string;
  color: string;
}

interface ProfileDashboardProps {
  username: string;
  bio: string;
  location: string;
  memberSince: string;
  pack: DeckPack;
  profile: UserProfile;
  xp: number;
  level: number;
  challengesCompleted: number;
  successRate: number;
  playMinutes: number;
  badges: BadgeItem[];
  rewardHistory: RewardHistoryEntry[];
  language: LanguageCode;
  onUpdateIdentity: (next: { username: string; bio: string; location: string }) => void;
  onGoToRoulette: () => void;
  onGoToStats: () => void;
}

export const ProfileDashboard: React.FC<ProfileDashboardProps> = ({
  username,
  bio,
  location,
  memberSince,
  profile,
  xp,
  level,
  challengesCompleted,
  successRate,
  playMinutes,
  badges,
  rewardHistory,
  onUpdateIdentity,
  onGoToRoulette,
  onGoToStats,
}) => {
  const [range, setRange] = useState<'7j' | '30j' | 'tout'>('7j');
  const [showAllBadges, setShowAllBadges] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(username);
  const [draftBio, setDraftBio] = useState(bio);
  const [draftLoc, setDraftLoc] = useState(location);

  const levelSpan = 2000;
  const xpInLevel = xp % levelSpan;
  const xpRemaining = levelSpan - xpInLevel;
  const xpPct = Math.min(100, Math.max(6, Math.round((xpInLevel / levelSpan) * 100)));

  const formattedTime =
    playMinutes >= 60
      ? `${Math.floor(playMinutes / 60)}h`
      : `${Math.max(1, playMinutes)}m`;

  const chartSeries = useMemo(() => {
    const baseTail = Math.min(1480, Math.max(320, xpInLevel));
    if (range === '7j') {
      return {
        labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
        values: [260, 520, 740, 960, 580, 920, baseTail],
      };
    }
    if (range === '30j') {
      return {
        labels: ['S1', 'S2', 'S3', 'S4'],
        values: [410, 790, 1080, Math.min(1500, baseTail + 140)],
      };
    }
    return {
      labels: ['Oct', 'Nov', 'Déc'],
      values: [480, 980, Math.min(1500, baseTail + 180)],
    };
  }, [range, xpInLevel]);

  // Calcul des coordonnées SVG du graphique de progression
  const svgW = 380;
  const svgH = 148;
  const padL = 36;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const points = chartSeries.values.map((v, idx) => {
    const x =
      padL +
      (chartSeries.values.length > 1
        ? (idx / (chartSeries.values.length - 1)) * plotW
        : plotW / 2);
    const y = padT + plotH - (Math.min(1500, v) / 1500) * plotH;
    return { x, y, v, label: chartSeries.labels[idx] };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const visibleBadges = showAllBadges ? badges : badges.slice(0, 5);
  const displayedActivity = showAllActivity ? rewardHistory : rewardHistory.slice(0, 3);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateIdentity({
      username: draftName.trim() || username,
      bio: draftBio.trim() || bio,
      location: draftLoc.trim() || location,
    });
    setEditing(false);
  };

  return (
    <div>
      {/* LIGNE 1 : Identité Profil + Niveau / XP */}
      <div className="profile-top-grid">
        <motion.section
          className="glass-card profile-identity-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          aria-label="Identité du profil"
        >
          <div className="avatar-crown-wrap">
            <span className="avatar-crown-icon" aria-hidden="true">
              👑
            </span>
            <div className="avatar-neon-ring">
              <div className="avatar-inner" aria-hidden="true">
                👩‍💻
              </div>
            </div>
            <button
              type="button"
              className="avatar-edit-btn"
              aria-label="Modifier le profil"
              onClick={() => {
                setDraftName(username);
                setDraftBio(bio);
                setDraftLoc(location);
                setEditing(true);
              }}
            >
              <Pencil size={13} aria-hidden="true" />
            </button>
          </div>

          <div style={{ flex: 1, minWidth: '210px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800 }}>{username}</h2>
              <BadgeCheck size={19} color="#d4af37" aria-label="Profil vérifié" />
            </div>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              {bio}
            </p>

            <div className="profile-meta-pills">
              <span className="meta-pill meta-pill--gold">
                <Star size={12} fill="#facc15" color="#facc15" aria-hidden="true" />
                Niveau {level}
              </span>
              <span className="meta-pill">
                <Calendar size={12} aria-hidden="true" />
                Membre depuis : {memberSince}
              </span>
              <span className="meta-pill">
                <MapPin size={12} aria-hidden="true" />
                {location}
              </span>
            </div>
          </div>
        </motion.section>

        <motion.section
          className="glass-card xp-level-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          aria-label="Progression XP et Niveau"
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem' }}>
              <span style={{ fontSize: '1.55rem', fontWeight: 900, fontFamily: 'var(--font-mono)' }}>
                {xpInLevel.toLocaleString('fr-FR')}
              </span>
              <span style={{ fontSize: '0.95rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                / {levelSpan.toLocaleString('fr-FR')} XP
              </span>
            </div>

            <div className="xp-neon-track" aria-label={`Barre XP à ${xpPct}%`}>
              <motion.div
                className="xp-neon-fill"
                animate={{ width: `${xpPct}%` }}
                transition={{ duration: 0.45 }}
              />
            </div>

            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Encore {xpRemaining.toLocaleString('fr-FR')} XP pour atteindre le niveau {level + 1} ! 🎯
            </p>
          </div>

          <div className="hex-level-shield" aria-label={`Niveau ${level}`}>
            <svg width="82" height="88" viewBox="0 0 82 88" aria-hidden="true">
              <defs>
                <linearGradient id="hexGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
              <polygon
                points="41,4 77,23 77,65 41,84 5,65 5,23"
                fill="rgba(24, 18, 42, 0.9)"
                stroke="url(#hexGold)"
                strokeWidth="4"
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                textAlign: 'center',
                lineHeight: 1.05,
              }}
            >
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#fde047' }}>Niveau</div>
                <div style={{ fontSize: '1.55rem', fontWeight: 900, color: '#ffffff' }}>{level}</div>
              </div>
            </div>
          </div>
        </motion.section>
      </div>

      {/* LIGNE 2 : 4 Cartes Statistiques KPI */}
      <div className="kpi-four-grid">
        <div className="glass-card kpi-stat-card">
          <div className="kpi-stat-left">
            <Coins size={28} color="#facc15" aria-hidden="true" />
            <div>
              <div className="kpi-big-num">{profile.tokens.toLocaleString('fr-FR')}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Jetons</div>
            </div>
          </div>
          <span className="kpi-delta-green">+100 ↑</span>
        </div>

        <div className="glass-card kpi-stat-card">
          <div className="kpi-stat-left">
            <Trophy size={28} color="#facc15" aria-hidden="true" />
            <div>
              <div className="kpi-big-num">{challengesCompleted}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Défis réussis</div>
            </div>
          </div>
          <span className="kpi-delta-green">+1 ↑</span>
        </div>

        <div className="glass-card kpi-stat-card">
          <div className="kpi-stat-left">
            <Star size={28} fill="#facc15" color="#facc15" aria-hidden="true" />
            <div>
              <div className="kpi-big-num">{successRate}%</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Taux de réussite</div>
            </div>
          </div>
          <svg width="42" height="24" viewBox="0 0 42 24" aria-hidden="true">
            <path d="M2 20 L12 13 L22 16 L32 7 L40 4 L40 22 L2 22 Z" fill="rgba(212,175,55,0.28)" />
            <path d="M2 20 L12 13 L22 16 L32 7 L40 4" fill="none" stroke="#d4af37" strokeWidth="2" />
          </svg>
        </div>

        <div className="glass-card kpi-stat-card">
          <div className="kpi-stat-left">
            <Clock size={28} color="#e3c76b" aria-hidden="true" />
            <div>
              <div className="kpi-big-num">{formattedTime}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Temps de jeu</div>
            </div>
          </div>
          <svg width="36" height="24" viewBox="0 0 36 24" aria-hidden="true">
            <rect x="2" y="14" width="6" height="8" rx="2" fill="#8a6d1f" />
            <rect x="11" y="10" width="6" height="12" rx="2" fill="#a9842c" />
            <rect x="20" y="6" width="6" height="16" rx="2" fill="#c08a28" />
            <rect x="29" y="2" width="6" height="20" rx="2" fill="#d4af37" />
          </svg>
        </div>
      </div>

      {/* LIGNE 3 : Mes Badges (Hexagones) + Ma Progression (Graphique) */}
      <div className="profile-mid-grid">
        <section className="glass-card" aria-label="Mes Badges">
          <div className="section-card-head">
            <h3 className="section-card-title">
              <Trophy size={17} color="#facc15" aria-hidden="true" />
              Mes Badges
            </h3>
            <button
              type="button"
              className="link-action-btn"
              onClick={() => setShowAllBadges((p) => !p)}
            >
              {showAllBadges ? 'Réduire' : 'Voir tous →'}
            </button>
          </div>

          <div className="hex-badges-row">
            {visibleBadges.map((b) => (
              <div key={b.id} className="hex-badge-item">
                <div
                  className={`hex-badge-shape ${!b.unlocked ? 'hex-badge-shape--locked' : ''}`}
                  style={
                    b.unlocked
                      ? {
                          background: `linear-gradient(155deg, ${b.color}38, rgba(17,14,32,0.95))`,
                          boxShadow: `0 0 18px ${b.color}55`,
                          border: `2px solid ${b.color}`,
                        }
                      : undefined
                  }
                  title={b.description}
                >
                  {b.unlocked ? b.icon : <Lock size={20} color="#94a3b8" aria-label="Verrouillé" />}
                </div>
                <div style={{ fontSize: '0.78rem', fontWeight: 800 }}>
                  {b.unlocked ? b.name : b.id === 'soon' ? 'Bientôt...' : b.name}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  {b.subtitle}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card" aria-label="Ma Progression">
          <div className="section-card-head">
            <h3 className="section-card-title">
              <span aria-hidden="true">📊</span>
              Ma Progression
            </h3>
            <div className="chart-range-pills" role="group" aria-label="Période du graphique">
              {(['7j', '30j', 'tout'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  className="range-pill"
                  aria-pressed={range === r}
                  onClick={() => setRange(r)}
                >
                  {r === 'tout' ? 'Tout' : r}
                </button>
              ))}
            </div>
          </div>

          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label="Courbe d'évolution des XP"
          >
            <defs>
              <linearGradient id="pinkArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4af37" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#d4af37" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {[0, 500, 1000, 1500].map((val) => {
              const y = padT + plotH - (val / 1500) * plotH;
              return (
                <g key={val}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={svgW - padR}
                    y2={y}
                    stroke="rgba(148,163,184,0.16)"
                    strokeDasharray="3 3"
                  />
                  <text x={padL - 6} y={y + 3} textAnchor="end" fill="#94a3b8" fontSize="9.5">
                    {val >= 1000 ? `${val / 1000}k` : val}
                  </text>
                </g>
              );
            })}

            <path d={areaPath} fill="url(#pinkArea)" />
            <path d={linePath} fill="none" stroke="#f0d57a" strokeWidth="2.8" strokeLinecap="round" />

            {points.map((p) => (
              <g key={p.label}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4.2"
                  fill="#f3e2a8"
                  stroke="#d4af37"
                  strokeWidth="2"
                />
                <text x={p.x} y={svgH - 6} textAnchor="middle" fill="#94a3b8" fontSize="9.5">
                  {p.label}
                </text>
              </g>
            ))}
          </svg>
        </section>
      </div>

      {/* LIGNE 4 : Activité Récente + CTA Robot Roulette */}
      <div className="profile-mid-grid">
        <section className="glass-card" aria-label="Activité Récente">
          <div className="section-card-head">
            <h3 className="section-card-title">
              <Zap size={17} color="#facc15" aria-hidden="true" />
              Activité Récente
            </h3>
            <button
              type="button"
              className="link-action-btn"
              onClick={() => (rewardHistory.length > 3 ? setShowAllActivity((p) => !p) : onGoToStats())}
            >
              {showAllActivity ? 'Réduire' : 'Voir tout →'}
            </button>
          </div>

          <div className="activity-list">
            {displayedActivity.map((item) => (
              <div key={item.id} className="activity-row">
                <div className="activity-left">
                  <div
                    className="activity-icon-circle"
                    style={{
                      background:
                        item.source === 'roulette'
                          ? 'rgba(139, 92, 246, 0.25)'
                          : item.source === 'challenge'
                          ? 'rgba(52, 211, 153, 0.22)'
                          : 'rgba(234, 179, 8, 0.2)',
                    }}
                    aria-hidden="true"
                  >
                    {item.source === 'roulette' ? (
                      <Dices size={15} color="#e8c66b" />
                    ) : item.source === 'challenge' ? (
                      <Star size={15} color="#34d399" />
                    ) : (
                      <Gift size={15} color="#facc15" />
                    )}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{item.label}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      {item.timestamp}
                    </div>
                  </div>
                </div>

                {item.tokensDelta > 0 && item.xpDelta === 0 ? (
                  <span className="reward-pill-tokens">+{item.tokensDelta} jetons</span>
                ) : item.tokensDelta >= 100 ? (
                  <span className="reward-pill-tokens">+{item.tokensDelta} jetons</span>
                ) : (
                  <span className="reward-pill-xp">+{item.xpDelta} XP</span>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card cta-robot-card" aria-label="Prochaine mission">
          {/* Mascotte Robot IA couronnée façon illustration 3D */}
          <svg
            width="112"
            height="120"
            viewBox="0 0 112 120"
            style={{ flexShrink: 0 }}
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="botBody" cx="40%" cy="30%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#e8c66b" />
              </radialGradient>
            </defs>
            {/* Couronne */}
            <polygon points="38,24 44,10 56,19 68,10 74,24" fill="#facc15" stroke="#eab308" strokeWidth="1.5" />
            {/* Tête robot */}
            <rect x="26" y="24" width="60" height="44" rx="20" fill="url(#botBody)" />
            <rect x="34" y="34" width="44" height="24" rx="11" fill="#0f172a" />
            {/* Yeux heureux */}
            <path d="M42 46 Q46 41 50 46" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            <path d="M62 46 Q66 41 70 46" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            {/* Corps */}
            <rect x="34" y="70" width="44" height="34" rx="14" fill="url(#botBody)" />
            <circle cx="56" cy="87" r="7" fill="#b8860b" />
            {/* Étoile dorée tenue */}
            <polygon
              points="92,58 96,67 106,68 98,74 100,84 92,79 84,84 86,74 78,68 88,67"
              fill="#fde047"
            />
          </svg>

          <div style={{ flex: 1 }}>
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.2rem', fontWeight: 800, color: '#ffffff' }}>
              Prêt pour un nouveau défi ?
            </h3>
            <p style={{ margin: '0 0 0.9rem', fontSize: '0.86rem', color: '#cbd5e1' }}>
              Faites tourner la roulette et découvrez votre prochaine mission !
            </p>
            <button type="button" className="btn-pink-cta" onClick={onGoToRoulette}>
              <Gift size={17} aria-hidden="true" />
              Tourner la Roulette →
            </button>
          </div>
        </section>
      </div>

      {/* Modal d'édition de profil */}
      {editing && (
        <div
          className="casino-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(false);
          }}
        >
          <div className="casino-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 id="edit-profile-title" style={{ margin: 0 }}>
                Modifier mon profil
              </h3>
              <button
                type="button"
                className="btn-ghost"
                aria-label="Fermer"
                onClick={() => setEditing(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} style={{ display: 'grid', gap: '0.75rem', marginTop: '0.85rem' }}>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.85rem' }}>
                Nom complet
                <input
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  style={{
                    minHeight: '42px',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--surface-soft)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.85rem' }}>
                Titre / Bio
                <input
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  style={{
                    minHeight: '42px',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--surface-soft)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.85rem' }}>
                Localisation
                <input
                  value={draftLoc}
                  onChange={(e) => setDraftLoc(e.target.value)}
                  style={{
                    minHeight: '42px',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--surface-soft)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>
              <button type="submit" className="btn-primary">
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
