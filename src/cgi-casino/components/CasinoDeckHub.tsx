import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Accessibility,
  BarChart3,
  Bell,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Compass,
  FileJson,
  Heart,
  Layers,
  Moon,
  Search,
  Settings,
  Sun,
  Trophy,
  User,
} from 'lucide-react';
import {
  createInitialProfile,
  DEALER_AVATARS,
  dealAdaptiveHand,
  detectSynergies,
  updateMasteryBKT,
} from '../ai/adaptiveEngine';
import { generateBonusCardWithGemini } from '../ai/geminiService';
import {
  AuthSession,
  BackendHealth,
  checkBackendHealth,
  fetchLeaderboard,
  fetchRemoteProfile,
  forgeCardViaBackend,
  loadStoredSession,
  requestPythonSklearnDeal,
  sendBackendEvent,
  syncRemoteProfile,
} from '../api/backendClient';
import { casinoSounds } from '../audio/casinoSounds';
import { LanguageCode, TRANSLATIONS } from '../i18n/translations';
import { AiCopilotView } from './AiCopilotView';
import { AuthBanner } from './AuthBanner';
import { BluffDuelModal } from './BluffDuelModal';
import { CroupierPanel } from './CroupierPanel';
import { DeckCollection } from './DeckCollection';
import { ChallengeItem, LeaderboardChallenges } from './LeaderboardChallenges';
import { BadgeItem, ProfileDashboard } from './ProfileDashboard';
import { SmartCardsTable } from './SmartCardsTable';
import { SmartRoulette, WheelSlice } from './SmartRoulette';
import {
  AccessibilitySettings,
  AppTab,
  CasinoCard,
  CasinoDeckHubProps,
  DealResult,
  DealerAvatarId,
  DeckPack,
  ExplanationLevel,
  LeaderboardEntry,
  RewardHistoryEntry,
  SpinHistoryEntry,
  SynergyBonus,
  UserProfile,
} from '../types';
import '../styles/casino.css';

const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

export const CasinoDeckHub: React.FC<CasinoDeckHubProps> = ({
  pack,
  availablePacks = [],
  onSelectPack,
  onImportCustomPack,
  geminiApiKey = '',
  initialTokens = 2350,
  onEvent,
  onTrigger404,
}) => {
  const [customCards, setCustomCards] = useState<CasinoCard[]>([]);
  const [profile, setProfile] = useState<UserProfile>(() =>
    createInitialProfile(pack, initialTokens)
  );
  const [activeTab, setActiveTab] = useState<AppTab>('profile');
  const [language, setLanguage] = useState<LanguageCode>('fr');
  const [bluffCard, setBluffCard] = useState<CasinoCard | null>(null);
  const [claimedSynergies, setClaimedSynergies] = useState<string[]>([]);
  const [claimedChallenges, setClaimedChallenges] = useState<string[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');
  const [llmApiKey, setLlmApiKey] = useState<string>(geminiApiKey);
  const [isGeneratingCard, setIsGeneratingCard] = useState<boolean>(false);
  const [llmError, setLlmError] = useState<string | null>(null);

  // Identité personnalisable inspirée du design
  const [displayName, setDisplayName] = useState<string>('Chaima Monastiri');
  const [bio, setBio] = useState<string>('Développeuse • Passionnée par l’IA & la Tech 🚀');
  const [location, setLocation] = useState<string>('Tunis, Tunisie');

  // XP initialisé pour afficher un profil vivant (Niveau 7 • 1 250 / 2 000 XP)
  const [xp, setXp] = useState<number>(13250);
  const [bluffWins, setBluffWins] = useState<number>(4);
  const [challengesDoneCount, setChallengesDoneCount] = useState<number>(12);
  const [playMinutes, setPlayMinutes] = useState<number>(24 * 60);

  const [rewardHistory, setRewardHistory] = useState<RewardHistoryEntry[]>([
    {
      id: 'init-1',
      label: 'Vous avez tourné la roulette',
      tokensDelta: 0,
      xpDelta: 50,
      source: 'roulette',
      timestamp: 'Il y a 2 min',
    },
    {
      id: 'init-2',
      label: 'Défi quotidien terminé : "Apprendre l’IA"',
      tokensDelta: 0,
      xpDelta: 100,
      source: 'challenge',
      timestamp: 'Il y a 1 h',
    },
    {
      id: 'init-3',
      label: 'Récompense débloquée : Jetons bonus',
      tokensDelta: 200,
      xpDelta: 0,
      source: 'card',
      timestamp: 'Il y a 3 h',
    },
  ]);

  const [spinHistory, setSpinHistory] = useState<SpinHistoryEntry[]>([]);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [toast, setToast] = useState<{ message: string; kind: 'success' | 'info' } | null>(null);

  // États UI Topbar & Sidebar
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const [showA11yMenu, setShowA11yMenu] = useState(false);
  const [jsonDraft, setJsonDraft] = useState(() => JSON.stringify(pack, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);

  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [session, setSession] = useState<AuthSession | null>(() => loadStoredSession());

  const [a11y, setA11y] = useState<AccessibilitySettings>(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return {
      themeMode: 'dark',
      highContrast: false,
      reducedMotion: Boolean(prefersReduced),
      dyslexicFont: false,
      soundEnabled: true,
      largeText: false,
    };
  });

  const level = Math.max(1, Math.floor(xp / 2000) + 1);
  const effectiveUsername = session?.username ?? displayName;
  const navLabels = TRANSLATIONS[language].nav;

  const showFeedbackToast = useCallback((message: string, kind: 'success' | 'info' = 'success') => {
    setToast({ message, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Compteur léger de temps de session
  useEffect(() => {
    const id = setInterval(() => setPlayMinutes((m) => m + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const appendHistory = useCallback(
    (
      label: string,
      tokensDelta: number,
      xpDelta: number,
      source: RewardHistoryEntry['source']
    ) => {
      setRewardHistory((prev) =>
        [
          {
            id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            label,
            tokensDelta,
            xpDelta,
            source,
            timestamp: "À l'instant",
          },
          ...prev,
        ].slice(0, 15)
      );
      setUnreadCount((c) => Math.min(9, c + 1));
    },
    []
  );

  const allCards = useMemo(() => [...pack.cards, ...customCards], [pack.cards, customCards]);

  const effectivePack = useMemo(
    () => ({
      ...pack,
      cards: allCards,
    }),
    [pack, allCards]
  );

  const [deal, setDeal] = useState<DealResult>(() =>
    dealAdaptiveHand(effectivePack, createInitialProfile(pack, initialTokens))
  );

  useEffect(() => {
    let active = true;
    void checkBackendHealth().then((h) => {
      if (!active) return;
      setHealth(h);
      if (h) {
        void fetchLeaderboard()
          .then((entries) => {
            if (active) setLeaderboardEntries(entries);
          })
          .catch(() => {});
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const freshProfile = createInitialProfile(pack, initialTokens);
    setCustomCards([]);
    setProfile(freshProfile);
    setBluffCard(null);
    setClaimedSynergies([]);
    setDeal(dealAdaptiveHand(pack, freshProfile));
    setJsonDraft(JSON.stringify(pack, null, 2));
    setLiveAnnouncement(`Nouveau sabot chargé : ${pack.name}.`);

    if (session?.accessToken) {
      void fetchRemoteProfile(session.accessToken, pack.id)
        .then((remote) => {
          if (!remote.exists) return;
          if (typeof remote.xp === 'number' && remote.xp > 0) setXp(remote.xp);
          setProfile((prev) => ({
            ...prev,
            tokens: remote.tokens ?? prev.tokens,
            totalEarned: remote.total_earned ?? prev.totalEarned,
            totalStaked: remote.total_staked ?? prev.totalStaked,
            pityCounter: remote.pity_counter ?? prev.pityCounter,
            drawCount: remote.draw_count ?? prev.drawCount,
            preferredLevel: remote.preferred_level ?? prev.preferredLevel,
            avatarId: remote.avatar_id ?? prev.avatarId,
            categoryMastery:
              remote.mastery && Object.keys(remote.mastery).length > 0
                ? remote.mastery
                : prev.categoryMastery,
            flippedCardIds: remote.flipped_card_ids ?? prev.flippedCardIds,
            collectedCardIds: remote.collected_card_ids ?? prev.collectedCardIds,
          }));
          if (remote.claimed_synergies) {
            setClaimedSynergies(remote.claimed_synergies);
          }
        })
        .catch(() => {});
    }
  }, [pack, initialTokens, session?.accessToken]);

  useEffect(() => {
    if (!session?.accessToken || !health) return;
    const timer = setTimeout(() => {
      void syncRemoteProfile(
        session.accessToken,
        pack.id,
        profile,
        claimedSynergies,
        xp,
        level
      ).catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [session?.accessToken, health, pack.id, profile, claimedSynergies, xp, level]);

  const synergies = useMemo(() => {
    const collected = allCards.filter((c) => profile.collectedCardIds.includes(c.id));
    return detectSynergies(collected);
  }, [allCards, profile.collectedCardIds]);

  const badges: BadgeItem[] = useMemo(
    () => [
      {
        id: 'explorateur',
        name: 'Explorateur',
        subtitle: '(1er défi)',
        description: 'Débloqué après votre premier défi réussi.',
        unlocked: challengesDoneCount >= 1,
        icon: '🚀',
        color: '#38bdf8',
      },
      {
        id: 'curieux',
        name: 'Curieux',
        subtitle: '(5 défis)',
        description: 'Réussir au moins 5 défis ou cartes.',
        unlocked: challengesDoneCount >= 5,
        icon: '🧠',
        color: '#c08a28',
      },
      {
        id: 'champion',
        name: 'Champion',
        subtitle: '(10 défis)',
        description: 'Atteindre 10 défis accomplis.',
        unlocked: challengesDoneCount >= 10,
        icon: '👑',
        color: '#facc15',
      },
      {
        id: 'expert-ia',
        name: 'Expert IA',
        subtitle: '(20 défis)',
        description: 'Explorer l’IA adaptative et atteindre 20 défis ou Niveau 7.',
        unlocked: level >= 7 || challengesDoneCount >= 20,
        icon: '⭐',
        color: '#b8860b',
      },
      {
        id: 'soon',
        name: 'Bientôt...',
        subtitle: '(CGI 50 ans)',
        description: 'Easter Egg Konami Code (↑↑↓↓←→←→BA) ou carte collector CGI 1976.',
        unlocked:
          profile.unlockedEasterEggs.length > 0 ||
          allCards.some((c) => c.id === 'cgi-1976-legend' && profile.collectedCardIds.includes(c.id)),
        icon: '🏅',
        color: '#7a1f2b',
      },
    ],
    [
      allCards,
      challengesDoneCount,
      level,
      profile.collectedCardIds,
      profile.unlockedEasterEggs.length,
    ]
  );

  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  const challenges: ChallengeItem[] = useMemo(
    () => [
      {
        id: 'daily-flip-3',
        title: 'Retourner 3 cartes mystères',
        period: 'daily',
        progress: profile.flippedCardIds.length,
        target: 3,
        rewardTokens: 100,
        rewardXp: 75,
      },
      {
        id: 'daily-roulette-1',
        title: 'Tourner la Roulette Intelligente',
        period: 'daily',
        progress: spinHistory.length,
        target: 1,
        rewardTokens: 80,
        rewardXp: 50,
      },
      {
        id: 'weekly-bluff-2',
        title: 'Démasquer 2 bluffs du Croupier IA',
        period: 'weekly',
        progress: bluffWins,
        target: 2,
        rewardTokens: 150,
        rewardXp: 120,
      },
      {
        id: 'weekly-synergy-1',
        title: 'Activer une combinaison Poker (Paire / Quinte)',
        period: 'weekly',
        progress: synergies.length,
        target: 1,
        rewardTokens: 200,
        rewardXp: 160,
      },
    ],
    [bluffWins, profile.flippedCardIds.length, spinHistory.length, synergies.length]
  );

  const successRate = useMemo(() => {
    const vals = Object.values(profile.categoryMastery);
    const exposures = vals.reduce((s, v) => s + v.exposures, 0);
    const wins = vals.reduce((s, v) => s + v.wins, 0);
    if (exposures === 0) return 85;
    return Math.min(99, Math.max(50, Math.round((wins / exposures) * 100)));
  }, [profile.categoryMastery]);

  const handleDeal = useCallback(
    async (randomMode = false) => {
      casinoSounds.playShuffle(a11y.soundEnabled);

      let nextDeal: DealResult;
      if (health) {
        try {
          nextDeal = await requestPythonSklearnDeal(effectivePack, profile, randomMode);
        } catch {
          nextDeal = dealAdaptiveHand(effectivePack, profile, { randomMode });
        }
      } else {
        nextDeal = dealAdaptiveHand(effectivePack, profile, { randomMode });
      }

      const hasHighTier = nextDeal.hand.some(
        (c) => c.rarity === 'epique' || c.rarity === 'legendaire'
      );

      setProfile((prev) => ({
        ...prev,
        drawCount: prev.drawCount + 1,
        pityCounter: hasHighTier ? 0 : prev.pityCounter + 1,
      }));
      setDeal(nextDeal);
      setLiveAnnouncement(
        randomMode
          ? 'Coup de Poker : 3 cartes tirées de façon purement aléatoire.'
          : `Nouveau tirage adaptatif du Croupier. ${nextDeal.dealerMessage}`
      );
      const evtPayload = { randomMode, cardIds: nextDeal.hand.map((c) => c.id) };
      onEvent?.({ type: 'deal_drawn', payload: evtPayload });
      void sendBackendEvent(pack.id, 'deal_drawn', evtPayload, session?.accessToken);
    },
    [a11y.soundEnabled, effectivePack, health, onEvent, pack.id, profile, session?.accessToken]
  );

  const handleFlipCard = useCallback(
    (card: CasinoCard) => {
      casinoSounds.playCardFlip(a11y.soundEnabled);

      const isNewFlip = !profile.flippedCardIds.includes(card.id);
      if (isNewFlip) {
        setXp((prev) => prev + 25);
        appendHistory(`Carte retournée : ${card.title}`, 0, 25, 'card');
      }

      setProfile((prev) => {
        if (prev.flippedCardIds.includes(card.id)) return prev;
        return {
          ...prev,
          flippedCardIds: [...prev.flippedCardIds, card.id],
        };
      });

      setLiveAnnouncement(`Carte retournée : ${card.title}, catégorie ${card.category}.`);
      const payload = { cardId: card.id, title: card.title };
      onEvent?.({ type: 'card_flipped', payload });
      void sendBackendEvent(pack.id, 'card_flipped', payload, session?.accessToken);
    },
    [a11y.soundEnabled, appendHistory, onEvent, pack.id, profile.flippedCardIds, session?.accessToken]
  );

  const handleCollectCard = useCallback(
    (card: CasinoCard) => {
      if (profile.collectedCardIds.includes(card.id)) return;
      casinoSounds.playChipBet(a11y.soundEnabled);

      setProfile((prev) => {
        const updated = updateMasteryBKT(prev, card.category, true, false);
        return {
          ...updated,
          tokens: updated.tokens + card.tokenReward,
          totalEarned: updated.totalEarned + card.tokenReward,
          collectedCardIds: [...updated.collectedCardIds, card.id],
        };
      });

      setXp((prev) => prev + 50);
      setChallengesDoneCount((c) => c + 1);
      appendHistory(`Carte collectée : ${card.title}`, card.tokenReward, 50, 'card');
      showFeedbackToast(`+${card.tokenReward} ${pack.tokenLabel} & +50 XP`);
      setLiveAnnouncement(
        `Carte ${card.title} ajoutée à votre Deck ! +${card.tokenReward} ${pack.tokenLabel}.`
      );
      const payload = { cardId: card.id, reward: card.tokenReward };
      onEvent?.({ type: 'card_collected', payload });
      void sendBackendEvent(pack.id, 'card_collected', payload, session?.accessToken);
    },
    [
      a11y.soundEnabled,
      appendHistory,
      onEvent,
      pack.id,
      pack.tokenLabel,
      profile.collectedCardIds,
      session?.accessToken,
      showFeedbackToast,
    ]
  );

  const handleResolveBluff = useCallback(
    (result: {
      card: CasinoCard;
      stake: number;
      guessedTrue: boolean;
      isCorrect: boolean;
      netDelta: number;
    }) => {
      if (result.isCorrect) {
        casinoSounds.playWinJackpot(a11y.soundEnabled);
        setBluffWins((prev) => prev + 1);
        setChallengesDoneCount((c) => c + 1);
        setXp((prev) => prev + 75);
        appendHistory(`Bluff gagné : ${result.card.title}`, result.netDelta, 75, 'bluff');
        showFeedbackToast(`Bluff réussi ! +${result.netDelta} jetons & +75 XP`);
      } else {
        casinoSounds.playSoftMiss(a11y.soundEnabled);
        setXp((prev) => prev + 15);
        appendHistory(`Apprentissage Bluff : ${result.card.title}`, result.netDelta, 15, 'bluff');
        showFeedbackToast(`+15 XP d'apprentissage BKT`, 'info');
      }

      setProfile((prev) => {
        const updated = updateMasteryBKT(
          prev,
          result.card.category,
          result.isCorrect,
          result.isCorrect && !result.card.bluff.isTrue
        );

        let nextTokens = Math.max(0, updated.tokens + result.netDelta);
        if (nextTokens < 10) {
          nextTokens += 15;
        }

        const nextCollected =
          result.isCorrect && !updated.collectedCardIds.includes(result.card.id)
            ? [...updated.collectedCardIds, result.card.id]
            : updated.collectedCardIds;

        return {
          ...updated,
          tokens: nextTokens,
          totalStaked: updated.totalStaked + result.stake,
          totalEarned:
            result.netDelta > 0 ? updated.totalEarned + result.netDelta : updated.totalEarned,
          collectedCardIds: nextCollected,
        };
      });

      const payload = {
        cardId: result.card.id,
        stake: result.stake,
        isCorrect: result.isCorrect,
        netDelta: result.netDelta,
      };
      onEvent?.({ type: 'bluff_resolved', payload });
      void sendBackendEvent(pack.id, 'bluff_resolved', payload, session?.accessToken);
    },
    [a11y.soundEnabled, appendHistory, onEvent, pack.id, session?.accessToken, showFeedbackToast]
  );

  const handleRouletteResult = useCallback(
    (slice: WheelSlice) => {
      casinoSounds.playWinJackpot(a11y.soundEnabled);
      setProfile((prev) => ({
        ...prev,
        tokens: prev.tokens + slice.tokensDelta,
        totalEarned: prev.totalEarned + slice.tokensDelta,
      }));
      setXp((prev) => prev + slice.xpDelta);
      setChallengesDoneCount((c) => c + 1);
      setSpinHistory((prev) => [
        {
          id: `spin-${Date.now()}`,
          sliceLabel: slice.label,
          rewardText: `+${slice.tokensDelta} / +${slice.xpDelta} XP`,
          probabilityPercent: slice.probability,
          timestamp: "À l'instant",
        },
        ...prev,
      ]);
      appendHistory(`Vous avez tourné la roulette (${slice.shortLabel})`, slice.tokensDelta, slice.xpDelta, 'roulette');
      showFeedbackToast(`Roulette : ${slice.label} !`);
      void sendBackendEvent(pack.id, 'roulette_spun', { slice: slice.id }, session?.accessToken);
    },
    [a11y.soundEnabled, appendHistory, pack.id, session?.accessToken, showFeedbackToast]
  );

  const handleClaimChallenge = useCallback(
    (ch: ChallengeItem) => {
      if (claimedChallenges.includes(ch.id) || ch.progress < ch.target) return;
      casinoSounds.playWinJackpot(a11y.soundEnabled);
      setClaimedChallenges((prev) => [...prev, ch.id]);
      setProfile((prev) => ({
        ...prev,
        tokens: prev.tokens + ch.rewardTokens,
        totalEarned: prev.totalEarned + ch.rewardTokens,
      }));
      setXp((prev) => prev + ch.rewardXp);
      setChallengesDoneCount((c) => c + 1);
      appendHistory(`Défi terminé : "${ch.title}"`, ch.rewardTokens, ch.rewardXp, 'challenge');
      showFeedbackToast(`Défi accompli ! +${ch.rewardTokens} jetons & +${ch.rewardXp} XP`);
    },
    [a11y.soundEnabled, appendHistory, claimedChallenges, showFeedbackToast]
  );

  const handleClaimSynergy = useCallback(
    (synergy: SynergyBonus) => {
      if (claimedSynergies.includes(synergy.id)) return;
      casinoSounds.playWinJackpot(a11y.soundEnabled);
      setClaimedSynergies((prev) => [...prev, synergy.id]);
      setProfile((prev) => ({
        ...prev,
        tokens: prev.tokens + synergy.bonusTokens,
        totalEarned: prev.totalEarned + synergy.bonusTokens,
      }));
      setXp((prev) => prev + 60);
      appendHistory(`Synergie : ${synergy.name}`, synergy.bonusTokens, 60, 'synergy');
      showFeedbackToast(`Synergie ${synergy.name} : +${synergy.bonusTokens} jetons & +60 XP !`);
      onEvent?.({ type: 'synergy_unlocked', payload: { synergyId: synergy.id } });
    },
    [a11y.soundEnabled, appendHistory, claimedSynergies, onEvent, showFeedbackToast]
  );

  const handleSelectAvatar = (avatarId: DealerAvatarId) => {
    casinoSounds.playChipBet(a11y.soundEnabled);
    setProfile((prev) => ({ ...prev, avatarId }));
  };

  const handleChangePreferredLevel = (lvl: ExplanationLevel | 'auto') => {
    setProfile((prev) => ({ ...prev, preferredLevel: lvl }));
  };

  const handleGenerateAiCard = async () => {
    setLlmError(null);
    setIsGeneratingCard(true);
    try {
      let generated: CasinoCard;
      let sourceLabel = 'Gemini';

      if (llmApiKey.trim().startsWith('AIza')) {
        generated = await generateBonusCardWithGemini(llmApiKey, effectivePack, profile);
      } else if (health) {
        const res = await forgeCardViaBackend(
          effectivePack,
          profile,
          llmApiKey,
          session?.accessToken
        );
        generated = res.card;
        sourceLabel = res.source;
      } else {
        throw new Error('Connectez FastAPI ou fournissez une clé API Gemini / OpenAI.');
      }

      casinoSounds.playWinJackpot(a11y.soundEnabled);
      setCustomCards((prev) => [...prev, generated]);
      setDeal((prev) => ({
        ...prev,
        hand: [generated, ...prev.hand.slice(0, 2)],
        recommendedCardId: generated.id,
        dealerMessage: `${DEALER_AVATARS[profile.avatarId].name} (${sourceLabel}) a forgé : « ${generated.title} » !`,
      }));
      showFeedbackToast(`Carte forgée (${sourceLabel}) : ${generated.title}`);
      onEvent?.({ type: 'ai_card_generated', payload: { cardId: generated.id, source: sourceLabel } });
    } catch (err) {
      setLlmError(
        err instanceof Error ? err.message : 'Impossible de forger une carte pour le moment.'
      );
    } finally {
      setIsGeneratingCard(false);
    }
  };

  useEffect(() => {
    let buffer: string[] = [];

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isInput) return;

      if (!bluffCard && activeTab === 'cards') {
        if (e.key === '1' && deal.hand[0]) {
          handleFlipCard(deal.hand[0]);
        } else if (e.key === '2' && deal.hand[1]) {
          handleFlipCard(deal.hand[1]);
        } else if (e.key === '3' && deal.hand[2]) {
          handleFlipCard(deal.hand[2]);
        } else if (e.key.toLowerCase() === 'd') {
          void handleDeal(false);
        } else if (e.key.toLowerCase() === 'r') {
          void handleDeal(true);
        }
      }

      const normalized = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      buffer = [...buffer, normalized].slice(-KONAMI_SEQUENCE.length);
      if (
        buffer.length === KONAMI_SEQUENCE.length &&
        buffer.every((val, idx) => val === KONAMI_SEQUENCE[idx])
      ) {
        if (pack.secretCard && !customCards.some((c) => c.id === pack.secretCard?.id)) {
          const secret = pack.secretCard;
          casinoSounds.playWinJackpot(a11y.soundEnabled);
          setCustomCards((prev) => [...prev, secret]);
          setProfile((prev) => ({
            ...prev,
            collectedCardIds: prev.collectedCardIds.includes(secret.id)
              ? prev.collectedCardIds
              : [...prev.collectedCardIds, secret.id],
            tokens: prev.tokens + secret.tokenReward,
            unlockedEasterEggs: [...prev.unlockedEasterEggs, 'konami-cgi-50'],
          }));
          setXp((prev) => prev + 100);
          appendHistory(`Easter Egg : ${secret.title}`, secret.tokenReward, 100, 'easter_egg');
          showFeedbackToast(`Konami Code ! Carte légendaire « ${secret.title} » débloquée !`);
          onEvent?.({ type: 'easter_egg_unlocked', payload: { id: 'konami-cgi-50' } });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    a11y.soundEnabled,
    activeTab,
    appendHistory,
    bluffCard,
    customCards,
    deal.hand,
    handleDeal,
    handleFlipCard,
    onEvent,
    pack.secretCard,
    showFeedbackToast,
  ]);

  const avatar = DEALER_AVATARS[profile.avatarId];

  const sidebarMenu: Array<{ id: AppTab; label: string; icon: React.ReactNode }> = [
    { id: 'profile', label: navLabels.profile, icon: <User size={17} aria-hidden="true" /> },
    { id: 'roulette', label: navLabels.roulette, icon: <Compass size={17} aria-hidden="true" /> },
    { id: 'cards', label: navLabels.cards, icon: <Layers size={17} aria-hidden="true" /> },
    { id: 'leaderboard', label: navLabels.leaderboard, icon: <Trophy size={17} aria-hidden="true" /> },
    { id: 'challenges', label: navLabels.challenges, icon: <Heart size={17} aria-hidden="true" /> },
    { id: 'stats', label: navLabels.stats, icon: <BarChart3 size={17} aria-hidden="true" /> },
    { id: 'assistant', label: navLabels.assistant, icon: <Bot size={17} aria-hidden="true" /> },
    { id: 'settings', label: navLabels.settings, icon: <Settings size={17} aria-hidden="true" /> },
  ];

  const searchableItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return sidebarMenu.filter((item) => item.label.toLowerCase().includes(q));
  }, [searchQuery, sidebarMenu]);

  const handleApplyJson = () => {
    setJsonError(null);
    try {
      const parsed = JSON.parse(jsonDraft) as DeckPack;
      if (!parsed.id || !parsed.name || !Array.isArray(parsed.cards) || parsed.cards.length === 0) {
        throw new Error('Le JSON doit contenir id, name et un tableau cards non vide.');
      }
      onImportCustomPack?.(parsed);
      showFeedbackToast(`Pack « ${parsed.name} » chargé dans le TCG !`);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'JSON invalide.');
    }
  };

  return (
    <MotionConfig reducedMotion={a11y.reducedMotion ? 'always' : 'user'}>
      <section
        className="casino-root"
        data-theme={a11y.themeMode}
        data-high-contrast={a11y.highContrast}
        data-reduced-motion={a11y.reducedMotion}
        data-dyslexic={a11y.dyslexicFont}
        data-large-text={a11y.largeText}
        aria-label={`CGI Play Learn Progress : ${pack.name}`}
      >
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>

        <div className="cgi-app-shell">
          {/* SIDEBAR GAUCHE (Design exact CGI Play • Learn • Progress) */}
          <aside className="cgi-sidebar" aria-label="Navigation principale">
            <div>
              <div className="cgi-brand">
                <div className="cgi-logo-spade" aria-hidden="true">
                  ♠
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 900, fontSize: '1.15rem', letterSpacing: '0.02em' }}>
                    Andiamo<span style={{ color: '#f0d57a' }}> Bet</span>
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'rgba(226,232,240,0.72)' }}>
                    Play • Learn • Progress
                  </div>
                </div>
                <ChevronLeft size={16} color="#94a3b8" aria-hidden="true" />
              </div>

              <nav className="cgi-nav-list" aria-label="Menu principal">
                {sidebarMenu.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="cgi-nav-btn"
                    aria-current={activeTab === item.id ? 'page' : undefined}
                    onClick={() => setActiveTab(item.id)}
                  >
                    <span className="cgi-nav-left">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                  </button>
                ))}

                {/* Accordéon Accessibilité dans la sidebar */}
                <div>
                  <button
                    type="button"
                    className="cgi-nav-btn"
                    aria-expanded={showA11yMenu}
                    onClick={() => setShowA11yMenu((p) => !p)}
                  >
                    <span className="cgi-nav-left">
                      <Accessibility size={17} aria-hidden="true" />
                      <span>Accessibilité</span>
                    </span>
                    <ChevronDown
                      size={15}
                      style={{
                        transform: showA11yMenu ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.18s',
                      }}
                      aria-hidden="true"
                    />
                  </button>

                  {showA11yMenu && (
                    <div className="cgi-a11y-submenu">
                      <button
                        type="button"
                        className="cgi-a11y-mini-btn"
                        aria-pressed={a11y.highContrast}
                        onClick={() => setA11y((p) => ({ ...p, highContrast: !p.highContrast }))}
                      >
                        <span>Contraste élevé</span>
                        <span>{a11y.highContrast ? 'ON' : 'OFF'}</span>
                      </button>
                      <button
                        type="button"
                        className="cgi-a11y-mini-btn"
                        aria-pressed={a11y.reducedMotion}
                        onClick={() => setA11y((p) => ({ ...p, reducedMotion: !p.reducedMotion }))}
                      >
                        <span>Mouvement réduit</span>
                        <span>{a11y.reducedMotion ? 'ON' : 'OFF'}</span>
                      </button>
                      <button
                        type="button"
                        className="cgi-a11y-mini-btn"
                        aria-pressed={a11y.dyslexicFont}
                        onClick={() => setA11y((p) => ({ ...p, dyslexicFont: !p.dyslexicFont }))}
                      >
                        <span>Confort lecture</span>
                        <span>{a11y.dyslexicFont ? 'ON' : 'OFF'}</span>
                      </button>
                      <button
                        type="button"
                        className="cgi-a11y-mini-btn"
                        aria-pressed={a11y.largeText}
                        onClick={() => setA11y((p) => ({ ...p, largeText: !p.largeText }))}
                      >
                        <span>Texte agrandi</span>
                        <span>{a11y.largeText ? 'ON' : 'OFF'}</span>
                      </button>
                      <button
                        type="button"
                        className="cgi-a11y-mini-btn"
                        aria-pressed={a11y.soundEnabled}
                        onClick={() => setA11y((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
                      >
                        <span>Effets sonores</span>
                        <span>{a11y.soundEnabled ? 'ON' : 'OFF'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </nav>
            </div>

            {/* Bas de sidebar : Switch Soleil/Lune + Carte Cadeau + Connexion */}
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              <button
                type="button"
                className="cgi-theme-switch"
                aria-pressed={a11y.themeMode === 'dark'}
                aria-label="Basculer entre mode clair et mode sombre"
                onClick={() =>
                  setA11y((p) => ({
                    ...p,
                    themeMode: p.themeMode === 'dark' ? 'light' : 'dark',
                  }))
                }
              >
                <Sun size={14} color="#facc15" aria-hidden="true" />
                <div className="cgi-switch-track">
                  <div className="cgi-switch-thumb" />
                </div>
                <Moon size={14} color="#cbd5e1" aria-hidden="true" />
              </button>

              <button
                type="button"
                className="cgi-promo-gift-card"
                onClick={() => setActiveTab('challenges')}
              >
                <span style={{ fontSize: '1.1rem' }} aria-hidden="true">
                  👑
                </span>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, lineHeight: 1.35 }}>
                  Relevez plus de défis et gagnez des récompenses !
                </span>
                <span style={{ fontSize: '2rem' }} aria-hidden="true">
                  🎁
                </span>
              </button>

              <AuthBanner
                session={session}
                health={health}
                onSessionChange={setSession}
              />
            </div>
          </aside>

          {/* WORKSPACE DROIT */}
          <div className="cgi-workspace">
            {/* TOPBAR : Recherche centrée + Cloche + Avatar */}
            <header className="cgi-topbar">
              <div className="cgi-search-wrap">
                <Search
                  size={16}
                  color="#94a3b8"
                  style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
                  aria-hidden="true"
                />
                <label htmlFor="cgi-search-input" className="sr-only">
                  Rechercher une fonctionnalité
                </label>
                <input
                  id="cgi-search-input"
                  type="search"
                  className="cgi-search-input"
                  placeholder="Rechercher une fonctionnalité..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchableItems.length > 0 && (
                  <div className="cgi-search-dropdown" role="listbox">
                    {searchableItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="cgi-nav-btn"
                        onClick={() => {
                          setActiveTab(item.id);
                          setSearchQuery('');
                        }}
                      >
                        <span className="cgi-nav-left">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="cgi-topbar-actions">
                <button
                  type="button"
                  className="cgi-bell-btn"
                  aria-label="Notifications"
                  aria-expanded={showNotifications}
                  onClick={() => {
                    setShowNotifications((p) => !p);
                    setUnreadCount(0);
                  }}
                >
                  <Bell size={17} aria-hidden="true" />
                  {unreadCount > 0 && <span className="cgi-bell-badge">{unreadCount}</span>}
                </button>

                {showNotifications && (
                  <div
                    className="cgi-search-dropdown"
                    style={{ width: '280px', left: 'auto', right: 0, padding: '0.75rem' }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '0.84rem', marginBottom: '0.45rem' }}>
                      Notifications récentes
                    </div>
                    {rewardHistory.slice(0, 3).map((r) => (
                      <div
                        key={r.id}
                        style={{
                          fontSize: '0.78rem',
                          padding: '0.35rem 0',
                          borderBottom: '1px solid var(--border-subtle)',
                        }}
                      >
                        {r.label}
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="cgi-user-chip"
                  onClick={() => setActiveTab('profile')}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #d4af37, #7a1f2b)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.9rem',
                    }}
                  >
                    👩‍💻
                  </span>
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* CONTENU PRINCIPAL */}
            <main className="cgi-main-content">
              <AnimatePresence mode="wait">
                {activeTab === 'profile' && (
                  <motion.div
                    key="profile-view"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                  >
                    <ProfileDashboard
                      username={effectiveUsername}
                      bio={bio}
                      location={location}
                      memberSince="Déc. 2026"
                      pack={effectivePack}
                      profile={profile}
                      xp={xp}
                      level={level}
                      challengesCompleted={challengesDoneCount}
                      successRate={successRate}
                      playMinutes={playMinutes}
                      badges={badges}
                      rewardHistory={rewardHistory}
                      language={language}
                      onUpdateIdentity={(next) => {
                        setDisplayName(next.username);
                        setBio(next.bio);
                        setLocation(next.location);
                        showFeedbackToast('Profil mis à jour !');
                      }}
                      onGoToRoulette={() => setActiveTab('roulette')}
                      onGoToStats={() => setActiveTab('stats')}
                    />
                  </motion.div>
                )}

                {activeTab === 'roulette' && (
                  <motion.div
                    key="roulette-view"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                  >
                    <SmartRoulette
                      pack={effectivePack}
                      profile={profile}
                      reducedMotion={a11y.reducedMotion}
                      spinHistory={spinHistory}
                      language={language}
                      onSpinResult={handleRouletteResult}
                      onOpenCards={() => setActiveTab('cards')}
                    />
                  </motion.div>
                )}

                {activeTab === 'cards' && (
                  <motion.div
                    key="cards-view"
                    className="casino-layout"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                  >
                    <SmartCardsTable
                      pack={effectivePack}
                      hand={deal.hand}
                      recommendedCardId={deal.recommendedCardId}
                      dealerMessage={deal.dealerMessage}
                      dealerName={avatar.name}
                      dealerBadge={avatar.badge}
                      profile={profile}
                      onDeal={(randomMode) => void handleDeal(randomMode)}
                      onFlipCard={handleFlipCard}
                      onCollectCard={handleCollectCard}
                      onOpenBluff={setBluffCard}
                    />

                    <CroupierPanel
                      profile={profile}
                      weights={deal.weights}
                      llmApiKey={llmApiKey}
                      isGeneratingCard={isGeneratingCard}
                      llmError={llmError}
                      backendOnline={Boolean(health)}
                      onSelectAvatar={handleSelectAvatar}
                      onChangePreferredLevel={handleChangePreferredLevel}
                      onLlmApiKeyChange={setLlmApiKey}
                      onGenerateAiCard={() => void handleGenerateAiCard()}
                    />
                  </motion.div>
                )}

                {(activeTab === 'leaderboard' || activeTab === 'challenges') && (
                  <motion.div
                    key="leaderboard-view"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                  >
                    <LeaderboardChallenges
                      username={effectiveUsername}
                      xp={xp}
                      level={level}
                      badgesCount={unlockedBadgesCount}
                      profile={profile}
                      entries={leaderboardEntries}
                      challenges={challenges}
                      claimedChallengeIds={claimedChallenges}
                      language={language}
                      onClaimChallenge={handleClaimChallenge}
                    />
                  </motion.div>
                )}

                {(activeTab === 'stats' || activeTab === 'collection') && (
                  <motion.div
                    key="stats-view"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                  >
                    <DeckCollection
                      pack={effectivePack}
                      allCards={allCards}
                      profile={profile}
                      synergies={synergies}
                      claimedSynergyIds={claimedSynergies}
                      onClaimSynergy={handleClaimSynergy}
                      onOpenBluff={setBluffCard}
                    />
                  </motion.div>
                )}

                {activeTab === 'assistant' && (
                  <motion.div
                    key="assistant-view"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                  >
                    <AiCopilotView
                      pack={effectivePack}
                      profile={profile}
                      xp={xp}
                      level={level}
                      badgesCount={unlockedBadgesCount}
                      language={language}
                      openAiKey={llmApiKey}
                      onNavigateTab={setActiveTab}
                    />
                  </motion.div>
                )}

                {activeTab === 'settings' && (
                  <motion.div
                    key="settings-view"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    style={{ display: 'grid', gap: '1.15rem' }}
                  >
                    <section className="glass-card">
                      <h3 className="section-card-title" style={{ marginBottom: '0.85rem' }}>
                        <Settings size={18} color="#f0d57a" aria-hidden="true" />
                        Paramètres, Langue &amp; Thème du contenu
                      </h3>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
                        {(['fr', 'en', 'es'] as LanguageCode[]).map((code) => (
                          <button
                            key={code}
                            type="button"
                            className="level-chip"
                            aria-pressed={language === code}
                            onClick={() => setLanguage(code)}
                          >
                            Langue : {code.toUpperCase()}
                          </button>
                        ))}
                        {onTrigger404 && (
                          <button type="button" className="btn-secondary" onClick={onTrigger404}>
                            Tester la page 404 Casino
                          </button>
                        )}
                      </div>

                      {availablePacks.length > 0 && onSelectPack && (
                        <div style={{ marginBottom: '1rem' }}>
                          <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                            Thématique du sabot TCG :
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            {availablePacks.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                className="level-chip"
                                aria-pressed={p.id === pack.id}
                                onClick={() => onSelectPack(p.id)}
                              >
                                {p.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {onImportCustomPack && (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.45rem' }}>
                            <FileJson size={16} color="#facc15" aria-hidden="true" />
                            Adapter au JSON de votre projet principal
                          </div>
                          <textarea
                            aria-label="JSON du pack TCG"
                            value={jsonDraft}
                            onChange={(e) => setJsonDraft(e.target.value)}
                            rows={7}
                            style={{
                              width: '100%',
                              padding: '0.75rem',
                              borderRadius: '10px',
                              border: '1px solid var(--border-subtle)',
                              background: 'var(--surface-soft)',
                              color: 'var(--text-primary)',
                              fontFamily: 'monospace',
                              fontSize: '0.8rem',
                            }}
                          />
                          {jsonError && (
                            <p role="alert" style={{ color: '#fb7185', margin: '0.4rem 0 0' }}>
                              {jsonError}
                            </p>
                          )}
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ marginTop: '0.65rem' }}
                            onClick={handleApplyJson}
                          >
                            Charger ce contenu dans le TCG
                          </button>
                        </div>
                      )}
                    </section>
                  </motion.div>
                )}
              </AnimatePresence>
            </main>
          </div>
        </div>

        <AnimatePresence>
          {bluffCard && (
            <BluffDuelModal
              card={bluffCard}
              availableTokens={profile.tokens}
              tokenLabel={pack.tokenLabel}
              onClose={() => setBluffCard(null)}
              onResolve={handleResolveBluff}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div
              className="ergo-toast"
              role="status"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
            >
              <CheckCircle2 size={18} color="#34d399" aria-hidden="true" />
              <span>{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </MotionConfig>
  );
};
