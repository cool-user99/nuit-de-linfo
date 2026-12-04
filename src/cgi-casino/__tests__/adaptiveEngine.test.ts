import { describe, expect, it } from 'vitest';
import {
  computeBluffPayout,
  computeDealWeights,
  createInitialProfile,
  dealAdaptiveHand,
  detectSynergies,
  resolveExplanationLevel,
  synthesizeDeckSummary,
  updateMasteryBKT,
} from '../ai/adaptiveEngine';
import numeriqueResponsable from '../../data/decks/numeriqueResponsable.json';
import type { DeckPack } from '../types';

const pack = numeriqueResponsable as DeckPack;

describe('Adaptive AI Engine (BKT + UCB1 + Synergies)', () => {
  it('initializes category mastery and default tokens without real money', () => {
    const profile = createInitialProfile(pack, 120);
    expect(profile.tokens).toBe(120);
    expect(Object.keys(profile.categoryMastery).length).toBeGreaterThanOrEqual(3);
    expect(profile.categoryMastery['Accessibilité']?.mastery).toBe(0.25);
  });

  it('updates mastery upward on win and adapts explanation depth', () => {
    let profile = createInitialProfile(pack, 100);
    const card = pack.cards.find((c) => c.category === 'Accessibilité')!;

    expect(resolveExplanationLevel(profile, card)).toBe('debutant');

    profile = updateMasteryBKT(profile, 'Accessibilité', true, false);
    profile = updateMasteryBKT(profile, 'Accessibilité', true, true);
    expect(profile.categoryMastery['Accessibilité'].mastery).toBeGreaterThan(0.5);
    expect(['confirme', 'expert']).toContain(resolveExplanationLevel(profile, card));
  });

  it('triggers pity timer at >= 5 draws and deals 3 distinct cards', () => {
    const profile = {
      ...createInitialProfile(pack, 120),
      pityCounter: 5,
    };

    const { weights, pityTriggered } = computeDealWeights(pack.cards, profile, false);
    expect(pityTriggered).toBe(true);

    const totalProb = weights.reduce((sum, w) => sum + w.probabilityPercent, 0);
    expect(totalProb).toBeGreaterThan(98);
    expect(totalProb).toBeLessThan(102);

    const deal = dealAdaptiveHand(pack, profile, { rng: () => 0.1 });
    expect(deal.hand).toHaveLength(3);
    expect(new Set(deal.hand.map((c) => c.id)).size).toBe(3);
    expect(['epique', 'legendaire']).toContain(deal.hand[0].rarity);
  });

  it('supports pure uniform random mode (Coup de Poker)', () => {
    const profile = createInitialProfile(pack, 120);
    const { weights, pityTriggered } = computeDealWeights(pack.cards, profile, true);
    expect(pityTriggered).toBe(false);
    const firstWeight = weights[0].weight;
    expect(weights.every((w) => w.weight === firstWeight)).toBe(true);
  });

  it('computes bluff payouts fairly with rarity multipliers', () => {
    const win = computeBluffPayout(20, true, 'legendaire');
    expect(win.rewardTokens).toBe(60);
    expect(win.netDelta).toBe(40);

    const loss = computeBluffPayout(20, false, 'commune');
    expect(loss.netDelta).toBe(-20);
  });

  it('detects Poker-style TCG synergies and synthesizes deck summary', () => {
    const profile = createInitialProfile(pack, 120);
    const subset = pack.cards.slice(0, 5);
    const synergies = detectSynergies(subset);
    expect(synergies.length).toBeGreaterThan(0);

    const summary = synthesizeDeckSummary(pack, subset, profile);
    expect(summary.headline).toContain('Deck de 5 carte(s)');
    expect(summary.takeaways.length).toBeGreaterThan(0);
  });

  // Exemple de test du jeu "Smart Cards" (Poker Skill Drop) : collecter 2 cartes
  // du même thème doit former une "Paire" au sens poker, avec son bonus de jetons.
  it('forms a poker "Paire" when 2 cards of the same category are collected', () => {
    const sameCategoryCards = pack.cards.filter(
      (c) => c.category === 'Accessibilité'
    );
    expect(sameCategoryCards.length).toBeGreaterThanOrEqual(2);

    const collected = sameCategoryCards.slice(0, 2);
    const synergies = detectSynergies(collected);

    const paire = synergies.find((s) => s.pokerRank === 'Paire');
    expect(paire).toBeDefined();
    expect(paire?.bonusTokens).toBe(20);
    expect(paire?.cardIds).toHaveLength(2);
  });
});
