import {
  CardDealWeight,
  CasinoCard,
  CategoryMastery,
  DealResult,
  DealerAvatarId,
  DeckPack,
  LeaderboardEntry,
  UserProfile,
} from '../types';

export interface AuthSession {
  accessToken: string;
  username: string;
  email: string;
  authProvider: string;
  avatarId: string;
}

export interface BackendHealth {
  status: string;
  backend: string;
  database_dialect: string;
  ai_engine: string;
  auth: string[];
  keycloak_configured: boolean;
}

// Clé localStorage volontairement laissée sous l'ancien nom du projet ("all_in_ux") :
// la renommer déconnecterait silencieusement tous les joueurs ayant déjà une session
// enregistrée dans leur navigateur, sans aucun bénéfice pour l'utilisateur.
const TOKEN_STORAGE_KEY = 'all_in_ux_jwt_session';

export function loadStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: AuthSession | null) {
  if (typeof window === 'undefined') return;
  if (!session) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } else {
    localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(session));
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = (await res.json()) as { detail?: string };
      if (errBody.detail) detail = errBody.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export async function checkBackendHealth(): Promise<BackendHealth | null> {
  try {
    return await apiFetch<BackendHealth>('/api/health');
  } catch {
    return null;
  }
}

export async function registerJwtUser(
  username: string,
  email: string,
  password: string
): Promise<AuthSession> {
  const res = await apiFetch<{
    access_token: string;
    username: string;
    email: string;
    auth_provider: string;
    avatar_id: string;
  }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password }),
  });

  const session: AuthSession = {
    accessToken: res.access_token,
    username: res.username,
    email: res.email,
    authProvider: res.auth_provider,
    avatarId: res.avatar_id,
  };
  saveStoredSession(session);
  return session;
}

export async function loginJwtUser(username: string, password: string): Promise<AuthSession> {
  const res = await apiFetch<{
    access_token: string;
    username: string;
    email: string;
    auth_provider: string;
    avatar_id: string;
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });

  const session: AuthSession = {
    accessToken: res.access_token,
    username: res.username,
    email: res.email,
    authProvider: res.auth_provider,
    avatarId: res.avatar_id,
  };
  saveStoredSession(session);
  return session;
}

export async function fetchRemoteProfile(
  token: string,
  packId: string
): Promise<{
  exists: boolean;
  tokens?: number;
  xp?: number;
  level?: number;
  total_earned?: number;
  total_staked?: number;
  pity_counter?: number;
  draw_count?: number;
  preferred_level?: UserProfile['preferredLevel'];
  avatar_id?: DealerAvatarId;
  mastery?: Record<string, CategoryMastery>;
  flipped_card_ids?: string[];
  collected_card_ids?: string[];
  claimed_synergies?: string[];
}> {
  return apiFetch(`/api/profile/${encodeURIComponent(packId)}`, {}, token);
}

export async function syncRemoteProfile(
  token: string,
  packId: string,
  profile: UserProfile,
  claimedSynergies: string[],
  xp = 0,
  level = 1
): Promise<void> {
  await apiFetch(
    `/api/profile/${encodeURIComponent(packId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        pack_id: packId,
        tokens: profile.tokens,
        xp,
        level,
        total_earned: profile.totalEarned,
        total_staked: profile.totalStaked,
        pity_counter: profile.pityCounter,
        draw_count: profile.drawCount,
        preferred_level: profile.preferredLevel,
        avatar_id: profile.avatarId,
        mastery: profile.categoryMastery,
        flipped_card_ids: profile.flippedCardIds,
        collected_card_ids: profile.collectedCardIds,
        claimed_synergies: claimedSynergies,
      }),
    },
    token
  );
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const res = await apiFetch<{ entries: LeaderboardEntry[] }>('/api/leaderboard');
  return res.entries;
}

export async function sendAiChat(params: {
  message: string;
  pack: DeckPack;
  profile: UserProfile;
  xp: number;
  level: number;
  badgesCount: number;
  language: string;
  openAiKey?: string;
}): Promise<{
  reply: string;
  suggested_tab: 'profile' | 'roulette' | 'cards' | 'leaderboard' | 'assistant';
  suggested_challenge?: string | null;
  source: string;
}> {
  return apiFetch('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({
      message: params.message,
      pack_id: params.pack.id,
      pack_name: params.pack.name,
      cards: params.pack.cards,
      mastery: params.profile.categoryMastery,
      tokens: params.profile.tokens,
      xp: params.xp,
      level: params.level,
      badges_count: params.badgesCount,
      language: params.language,
      openai_api_key: params.openAiKey?.trim() || null,
    }),
  });
}

export async function requestPythonSklearnDeal(
  pack: DeckPack,
  profile: UserProfile,
  randomMode: boolean
): Promise<DealResult & { engine: string }> {
  const res = await apiFetch<{
    hand: CasinoCard[];
    weights: CardDealWeight[];
    dealer_message: string;
    recommended_card_id: string;
    pity_triggered: boolean;
    is_random_mode: boolean;
    engine: string;
  }>('/api/ai/deal', {
    method: 'POST',
    body: JSON.stringify({
      pack_id: pack.id,
      cards: pack.cards,
      mastery: profile.categoryMastery,
      flipped_card_ids: profile.flippedCardIds,
      collected_card_ids: profile.collectedCardIds,
      pity_counter: profile.pityCounter,
      avatar_id: profile.avatarId,
      random_mode: randomMode,
      hand_size: 3,
    }),
  });

  return {
    hand: res.hand,
    weights: res.weights,
    dealerMessage: res.dealer_message,
    recommendedCardId: res.recommended_card_id,
    pityTriggered: res.pity_triggered,
    isRandomMode: res.is_random_mode,
    engine: res.engine,
  };
}

export async function forgeCardViaBackend(
  pack: DeckPack,
  profile: UserProfile,
  openAiKey: string,
  token?: string | null
): Promise<{ card: CasinoCard; source: string }> {
  return apiFetch<{ card: CasinoCard; source: string }>(
    '/api/ai/forge-card',
    {
      method: 'POST',
      body: JSON.stringify({
        pack_id: pack.id,
        pack_name: pack.name,
        pack_description: pack.description,
        cards: pack.cards,
        mastery: profile.categoryMastery,
        openai_api_key: openAiKey.trim() || null,
      }),
    },
    token
  );
}

export async function sendBackendEvent(
  packId: string,
  eventType: string,
  payload: Record<string, unknown>,
  token?: string | null
): Promise<void> {
  try {
    await apiFetch(
      '/api/events',
      {
        method: 'POST',
        body: JSON.stringify({ pack_id: packId, event_type: eventType, payload }),
      },
      token
    );
  } catch {
    // Non-blocking telemetry/sync
  }
}
