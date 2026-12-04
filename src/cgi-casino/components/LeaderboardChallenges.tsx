import React, { useMemo } from 'react';
import { CheckCircle2, Flame, Medal, Target, Trophy } from 'lucide-react';
import { LanguageCode, TRANSLATIONS } from '../i18n/translations';
import { LeaderboardEntry, UserProfile } from '../types';

export interface ChallengeItem {
  id: string;
  title: string;
  period: 'daily' | 'weekly';
  progress: number;
  target: number;
  rewardTokens: number;
  rewardXp: number;
}

interface LeaderboardChallengesProps {
  username: string;
  xp: number;
  level: number;
  badgesCount: number;
  profile: UserProfile;
  entries: LeaderboardEntry[];
  challenges: ChallengeItem[];
  claimedChallengeIds: string[];
  language: LanguageCode;
  onClaimChallenge: (challenge: ChallengeItem) => void;
}

export const LeaderboardChallenges: React.FC<LeaderboardChallengesProps> = ({
  username,
  xp,
  level,
  badgesCount,
  profile,
  entries,
  challenges,
  claimedChallengeIds,
  language,
  onClaimChallenge,
}) => {
  const t = TRANSLATIONS[language].leaderboard;

  // Fusionne le joueur local avec les joueurs API/communauté pour un comparatif en temps réel
  const rankedList = useMemo(() => {
    const others = entries.filter((e) => e.username !== username);
    const merged: LeaderboardEntry[] = [
      ...others,
      {
        username,
        xp,
        tokens: profile.tokens,
        level,
        avatar_id: profile.avatarId,
        badges: badgesCount,
        is_real_user: true,
      },
    ];
    merged.sort((a, b) => b.xp - a.xp || b.tokens - a.tokens);
    return merged;
  }, [badgesCount, entries, level, profile.avatarId, profile.tokens, username, xp]);

  const top3 = rankedList.slice(0, 3);
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

  return (
    <div style={{ display: 'grid', gap: '1.35rem' }}>
      <div className="ergo-two-col">
        {/* Podium & Classement */}
        <section className="ergo-surface-card" aria-label={t.podiumTitle}>
          <h3 className="panel-section-title">
            <Trophy size={18} aria-hidden="true" />
            {t.podiumTitle}
          </h3>

          <div className="podium-row">
            {podiumOrder.map((player) => {
              const realRank = rankedList.findIndex((p) => p.username === player.username) + 1;
              const isFirst = realRank === 1;
              return (
                <div
                  key={player.username}
                  className={`podium-step ${isFirst ? 'podium-step--first' : ''}`}
                >
                  <div className="podium-rank-badge">#{realRank}</div>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>
                    {player.username}
                    {player.username === username ? ` (${t.you})` : ''}
                    {!player.is_real_user && (
                      <span
                        className="pill-badge pill-badge--demo"
                        style={{ marginLeft: '0.4rem', verticalAlign: 'middle' }}
                        aria-label={t.demoBadgeAria}
                      >
                        {t.demoBadge}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', fontWeight: 700 }}>
                    {player.xp} XP
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
            <table className="ergo-table">
              <thead>
                <tr>
                  <th>{t.rank}</th>
                  <th>{t.player}</th>
                  <th>XP</th>
                  <th>Jetons</th>
                  <th>Badges</th>
                </tr>
              </thead>
              <tbody>
                {rankedList.slice(0, 8).map((row, idx) => {
                  const isMe = row.username === username;
                  return (
                    <tr key={row.username} className={isMe ? 'ergo-table-me' : ''}>
                      <td>#{idx + 1}</td>
                      <td>
                        <strong>{row.username}</strong>{' '}
                        {isMe && <span className="pill-badge">{t.you}</span>}
                        {!row.is_real_user && (
                          <span
                            className="pill-badge pill-badge--demo"
                            aria-label={t.demoBadgeAria}
                          >
                            {t.demoBadge}
                          </span>
                        )}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{row.xp}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{row.tokens}</td>
                      <td>
                        <Medal size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} aria-hidden="true" />
                        {row.badges}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Défis Quotidiens & Hebdomadaires */}
        <section className="ergo-surface-card" aria-label={t.challengesTitle}>
          <h3 className="panel-section-title">
            <Target size={18} aria-hidden="true" />
            {t.challengesTitle}
          </h3>
          <div style={{ display: 'grid', gap: '0.8rem' }}>
            {challenges.map((ch) => {
              const isClaimed = claimedChallengeIds.includes(ch.id);
              const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));
              const ready = ch.progress >= ch.target && !isClaimed;

              return (
                <div key={ch.id} className="ergo-challenge-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="pill-badge">
                      <Flame size={12} aria-hidden="true" />
                      {ch.period === 'daily' ? t.daily : t.weekly}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--accent-gold)', fontWeight: 700 }}>
                      +{ch.rewardTokens} jetons • +{ch.rewardXp} XP
                    </span>
                  </div>

                  <div style={{ fontWeight: 800, margin: '0.45rem 0 0.35rem' }}>{ch.title}</div>

                  <div className="pity-label-row">
                    <span>
                      {Math.min(ch.progress, ch.target)} / {ch.target}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="progress-track" aria-hidden="true">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>

                  <div style={{ marginTop: '0.65rem' }}>
                    <button
                      type="button"
                      className={ready ? 'btn-primary' : 'btn-ghost'}
                      disabled={!ready}
                      onClick={() => onClaimChallenge(ch)}
                    >
                      {isClaimed ? (
                        <>
                          <CheckCircle2 size={16} aria-hidden="true" />
                          {t.claimed}
                        </>
                      ) : (
                        t.claim
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
