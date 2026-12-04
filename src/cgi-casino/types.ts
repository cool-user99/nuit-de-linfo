export type CardRarity = 'commune' | 'rare' | 'epique' | 'legendaire';

export type ExplanationLevel = 'debutant' | 'confirme' | 'expert';

export type CardSuit = 'coeur' | 'carreau' | 'pique' | 'trefle';

export type DealerAvatarId = 'croupier' | 'stratege' | 'explorateur' | 'flamboyant';

export interface BluffPrompt {
  /** Affirmation présentée par le Croupier IA */
  statement: string;
  /** true si l'affirmation est vraie, false si c'est un bluff */
  isTrue: boolean;
  /** Indice subtil donné avant la mise */
  subtleHint: string;
  /** Explication pédagogique révélée après le verdict */
  explanation: string;
}

export interface CasinoCard {
  id: string;
  title: string;
  category: string;
  suit: CardSuit;
  rarity: CardRarity;
  /** Coût en jetons pour un tirage ciblé ou bonus de découverte */
  tokenReward: number;
  /** Contenu adapté dynamiquement par l'IA selon le profil */
  levels: Record<ExplanationLevel, string>;
  /** Action concrète / conseil applicable immédiatement */
  actionableTip: string;
  /** Mot-clé pour calculer les synergies de deck */
  tags: string[];
  /** Défi "Bluff ou Vérité" associé à la carte */
  bluff: BluffPrompt;
  /** Carte issue de la génération IA Gemini */
  isAiGenerated?: boolean;
  /** Carte secrète Easter Egg */
  isEasterEgg?: boolean;
}

export interface DeckPack {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  /** Nom de la monnaie non-monétaire (ex. "Jetons Focus") */
  tokenLabel: string;
  accentColor?: string;
  cards: CasinoCard[];
  /** Carte secrète optionnelle débloquée via Easter Egg */
  secretCard?: CasinoCard;
}

export interface CategoryMastery {
  category: string;
  /** Probabilité estimée de maîtrise entre 0.05 et 0.99 (Bayesian Knowledge Tracing) */
  mastery: number;
  exposures: number;
  wins: number;
  bluffsCaught: number;
}

export interface UserProfile {
  tokens: number;
  totalEarned: number;
  totalStaked: number;
  flippedCardIds: string[];
  collectedCardIds: string[];
  /** Compteur de sabot pour le pity timer (garantit une carte >= épique après 6 tirages sans) */
  pityCounter: number;
  drawCount: number;
  /** Calibration de prise de risque (-1 prudent, 0 équilibré, +1 audacieux) */
  riskAppetite: number;
  preferredLevel: ExplanationLevel | 'auto';
  categoryMastery: Record<string, CategoryMastery>;
  avatarId: DealerAvatarId;
  unlockedEasterEggs: string[];
}

export interface CardDealWeight {
  cardId: string;
  title: string;
  category: string;
  rarity: CardRarity;
  weight: number;
  probabilityPercent: number;
  reason: string;
}

export interface DealResult {
  hand: CasinoCard[];
  weights: CardDealWeight[];
  dealerMessage: string;
  recommendedCardId: string;
  pityTriggered: boolean;
  isRandomMode: boolean;
}

export interface SynergyBonus {
  id: string;
  name: string;
  description: string;
  pokerRank: string;
  bonusTokens: number;
  cardIds: string[];
}

export type AppTab =
  | 'profile'
  | 'roulette'
  | 'cards'
  | 'leaderboard'
  | 'challenges'
  | 'stats'
  | 'assistant'
  | 'settings'
  | 'collection';

export type ThemeMode = 'dark' | 'light';

export interface RewardHistoryEntry {
  id: string;
  label: string;
  tokensDelta: number;
  xpDelta: number;
  source: 'card' | 'bluff' | 'roulette' | 'synergy' | 'challenge' | 'easter_egg';
  timestamp: string;
}

export interface SpinHistoryEntry {
  id: string;
  sliceLabel: string;
  rewardText: string;
  probabilityPercent: number;
  timestamp: string;
}

export interface LeaderboardEntry {
  username: string;
  xp: number;
  tokens: number;
  level: number;
  avatar_id: string;
  badges: number;
  is_real_user: boolean;
}

export interface AccessibilitySettings {
  themeMode: ThemeMode;
  highContrast: boolean;
  reducedMotion: boolean;
  dyslexicFont: boolean;
  soundEnabled: boolean;
  largeText: boolean;
}

export interface CasinoEvent {
  type:
    | 'card_flipped'
    | 'card_collected'
    | 'bluff_resolved'
    | 'deal_drawn'
    | 'synergy_unlocked'
    | 'easter_egg_unlocked'
    | 'ai_card_generated';
  payload: Record<string, unknown>;
}

export interface CasinoDeckHubProps {
  pack: DeckPack;
  /** Liste optionnelle des packs thématiques pour le sélecteur dans Paramètres */
  availablePacks?: DeckPack[];
  /** Callback de changement de pack thématique */
  onSelectPack?: (packId: string) => void;
  /** Clé API Gemini optionnelle si fournie par l'application hôte */
  geminiApiKey?: string;
  /** Jetons initiaux (aucun argent réel) */
  initialTokens?: number;
  /** Callback pour synchroniser la progression avec le site principal */
  onEvent?: (event: CasinoEvent) => void;
  /** Callback quand l'utilisateur demande la page 404 thématisée */
  onTrigger404?: () => void;
}
