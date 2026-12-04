export type LanguageCode = 'fr' | 'en' | 'es';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    nav: {
      profile: string;
      cards: string;
      roulette: string;
      leaderboard: string;
      challenges: string;
      stats: string;
      settings: string;
      assistant: string;
      collection: string;
      page404: string;
    };
    topbar: {
      xpLabel: string;
      levelLabel: string;
      streakLabel: string;
      darkMode: string;
      lightMode: string;
      highContrast: string;
      reducedMotion: string;
      dyslexic: string;
      largeText: string;
      soundOn: string;
      soundOff: string;
      shortcuts: string;
      zeroMoney: string;
    };
    profile: {
      title: string;
      subtitle: string;
      skillReport: string;
      badgesTitle: string;
      historyTitle: string;
      emptyHistory: string;
      nextLevel: string;
      points: string;
      collected: string;
    };
    roulette: {
      title: string;
      subtitle: string;
      spinBtn: string;
      spinning: string;
      aiAdviceLabel: string;
      historyTitle: string;
      emptyHistory: string;
      probLabel: string;
    };
    leaderboard: {
      title: string;
      subtitle: string;
      podiumTitle: string;
      challengesTitle: string;
      daily: string;
      weekly: string;
      claim: string;
      claimed: string;
      you: string;
      rank: string;
      player: string;
      demoBadge: string;
      demoBadgeAria: string;
    };
    assistant: {
      title: string;
      subtitle: string;
      placeholder: string;
      send: string;
      quick1: string;
      quick2: string;
      quick3: string;
      quick4: string;
      goToSection: string;
      challengePrefix: string;
    };
  }
> = {
  fr: {
    nav: {
      profile: 'Mon Profil',
      cards: 'Cartes Mystères',
      roulette: 'Roulette',
      leaderboard: 'Classement',
      challenges: 'Défis',
      stats: 'Statistiques',
      settings: 'Paramètres',
      assistant: 'Assistant IA',
      collection: 'Mon Deck & Synergies',
      page404: 'Page 404 Casino',
    },
    topbar: {
      xpLabel: 'XP',
      levelLabel: 'Niveau',
      streakLabel: 'Série',
      darkMode: 'Mode sombre',
      lightMode: 'Mode clair',
      highContrast: 'Contraste élevé',
      reducedMotion: 'Mouvement réduit',
      dyslexic: 'Confort lecture',
      largeText: 'Texte agrandi',
      soundOn: 'Sons actifs',
      soundOff: 'Sons coupés',
      shortcuts: 'Raccourcis',
      zeroMoney: '0 € réel • Jetons de savoir',
    },
    profile: {
      title: 'Profil & Progression Utilisateur',
      subtitle: 'Suivez votre niveau, vos compétences adaptatives (BKT), vos badges et vos récompenses.',
      skillReport: 'Radar de Compétences (IA BKT)',
      badgesTitle: 'Badges obtenus',
      historyTitle: 'Historique des récompenses',
      emptyHistory: 'Aucune récompense encore enregistrée. Jouez une carte ou tournez la roulette !',
      nextLevel: 'Prochain niveau',
      points: 'Points totaux',
      collected: 'Cartes maîtrisées',
    },
    roulette: {
      title: 'Roulette Intelligente (Probabilités & IA)',
      subtitle: 'Chaque case possède une probabilité réelle affichée. L’IA recommande le moment optimal selon votre profil.',
      spinBtn: 'Lancer la Roulette',
      spinning: 'Tirage en cours...',
      aiAdviceLabel: 'Recommandation du Croupier IA',
      historyTitle: 'Historique des tirages',
      emptyHistory: 'Aucun lancer pour le moment. Tentez votre premier tour !',
      probLabel: 'Probabilité',
    },
    leaderboard: {
      title: 'Classement & Défis',
      subtitle: 'Comparez votre score et relevez les défis quotidiens et hebdomadaires pour gagner XP et jetons.',
      podiumTitle: 'Podium de la Nuit de l’Info',
      challengesTitle: 'Défis Quotidiens & Hebdomadaires',
      daily: 'Quotidien',
      weekly: 'Hebdomadaire',
      claim: 'Récupérer la récompense',
      claimed: 'Validé',
      you: 'Vous',
      rank: 'Rang',
      player: 'Participant',
      demoBadge: 'Démo',
      demoBadgeAria: 'Entrée de démonstration — joueur fictif, pas un score réel',
    },
    assistant: {
      title: 'Copilote IA Ergonomique',
      subtitle: 'Posez vos questions sur les récompenses, générez un défi adapté ou laissez-vous guider.',
      placeholder: 'Demandez un conseil, un défi sur mesure ou une aide de navigation...',
      send: 'Envoyer',
      quick1: 'Explique mes récompenses',
      quick2: 'Génère un défi adapté',
      quick3: 'Quelle stratégie pour la roulette ?',
      quick4: 'Aide-moi à naviguer',
      goToSection: 'Ouvrir la section conseillée',
      challengePrefix: 'Défi généré par l’IA :',
    },
  },
  en: {
    nav: {
      profile: 'My Profile',
      cards: 'Mystery Cards',
      roulette: 'Roulette',
      leaderboard: 'Leaderboard',
      challenges: 'Challenges',
      stats: 'Statistics',
      settings: 'Settings',
      assistant: 'AI Assistant',
      collection: 'My Deck & Synergies',
      page404: 'Casino 404 Page',
    },
    topbar: {
      xpLabel: 'XP',
      levelLabel: 'Level',
      streakLabel: 'Streak',
      darkMode: 'Dark mode',
      lightMode: 'Light mode',
      highContrast: 'High contrast',
      reducedMotion: 'Reduced motion',
      dyslexic: 'Reading comfort',
      largeText: 'Large text',
      soundOn: 'Sound on',
      soundOff: 'Muted',
      shortcuts: 'Shortcuts',
      zeroMoney: '0 real money • Knowledge tokens',
    },
    profile: {
      title: 'User Profile & Progression',
      subtitle: 'Track your level, adaptive skill mastery (BKT), unlocked badges and reward log.',
      skillReport: 'Skill Radar (AI BKT)',
      badgesTitle: 'Earned Badges',
      historyTitle: 'Reward History',
      emptyHistory: 'No rewards yet. Flip a mystery card or spin the Smart Roulette!',
      nextLevel: 'Next level',
      points: 'Total points',
      collected: 'Mastered cards',
    },
    roulette: {
      title: 'Smart Roulette (Probabilities & AI)',
      subtitle: 'Every wedge shows its true probability. The AI highlights personalized recommendations.',
      spinBtn: 'Spin the Wheel',
      spinning: 'Spinning...',
      aiAdviceLabel: 'AI Croupier Recommendation',
      historyTitle: 'Spin History',
      emptyHistory: 'No spins yet. Try your first spin!',
      probLabel: 'Probability',
    },
    leaderboard: {
      title: 'Leaderboard & Challenges',
      subtitle: 'Compare your score and complete daily or weekly quests to earn XP and tokens.',
      podiumTitle: 'Top Learners Podium',
      challengesTitle: 'Daily & Weekly Challenges',
      daily: 'Daily',
      weekly: 'Weekly',
      claim: 'Claim reward',
      claimed: 'Claimed',
      you: 'You',
      rank: 'Rank',
      player: 'Player',
      demoBadge: 'Demo',
      demoBadgeAria: 'Demo entry — fictional player, not a real score',
    },
    assistant: {
      title: 'Cognitive AI Co-Pilot',
      subtitle: 'Ask about rewards, generate tailored challenges, or get live navigation help.',
      placeholder: 'Ask for personalized advice, a custom challenge, or navigation help...',
      send: 'Send',
      quick1: 'Explain my rewards',
      quick2: 'Generate an adaptive challenge',
      quick3: 'Best roulette strategy?',
      quick4: 'Help me navigate',
      goToSection: 'Open suggested section',
      challengePrefix: 'AI-generated challenge:',
    },
  },
  es: {
    nav: {
      profile: 'Mi Perfil',
      cards: 'Cartas Misteriosas',
      roulette: 'Ruleta',
      leaderboard: 'Clasificación',
      challenges: 'Retos',
      stats: 'Estadísticas',
      settings: 'Ajustes',
      assistant: 'Asistente IA',
      collection: 'Mi Mazo y Sinergias',
      page404: 'Página 404 Casino',
    },
    topbar: {
      xpLabel: 'XP',
      levelLabel: 'Nivel',
      streakLabel: 'Racha',
      darkMode: 'Modo oscuro',
      lightMode: 'Modo claro',
      highContrast: 'Alto contraste',
      reducedMotion: 'Movimiento reducido',
      dyslexic: 'Lectura cómoda',
      largeText: 'Texto grande',
      soundOn: 'Sonido activo',
      soundOff: 'Silenciado',
      shortcuts: 'Atajos',
      zeroMoney: '0 dinero real • Fichas de saber',
    },
    profile: {
      title: 'Perfil y Progreso del Usuario',
      subtitle: 'Consulta tu nivel, maestría adaptativa (BKT), insignias y recompensas.',
      skillReport: 'Radar de Competencias (IA BKT)',
      badgesTitle: 'Insignias obtenidas',
      historyTitle: 'Historial de recompensas',
      emptyHistory: 'Aún no hay recompensas. ¡Voltea una carta o gira la ruleta!',
      nextLevel: 'Siguiente nivel',
      points: 'Puntos totales',
      collected: 'Cartas dominadas',
    },
    roulette: {
      title: 'Ruleta Inteligente (Probabilidades e IA)',
      subtitle: 'Cada casilla muestra su probabilidad real. La IA te orienta según tu perfil.',
      spinBtn: 'Girar la Ruleta',
      spinning: 'Girando...',
      aiAdviceLabel: 'Recomendación del Crupier IA',
      historyTitle: 'Historial de giros',
      emptyHistory: 'Sin giros todavía. ¡Haz tu primer lanzamiento!',
      probLabel: 'Probabilidad',
    },
    leaderboard: {
      title: 'Clasificación y Retos',
      subtitle: 'Compara tu puntuación y completa retos diarios y semanales.',
      podiumTitle: 'Podio de Participantes',
      challengesTitle: 'Retos Diarios y Semanales',
      daily: 'Diario',
      weekly: 'Semanal',
      claim: 'Reclamar recompensa',
      claimed: 'Completado',
      you: 'Tú',
      rank: 'Puesto',
      player: 'Jugador',
      demoBadge: 'Demo',
      demoBadgeAria: 'Entrada de demostración — jugador ficticio, no una puntuación real',
    },
    assistant: {
      title: 'Asistente IA Ergonómico',
      subtitle: 'Obtén explicaciones, retos adaptados y ayuda durante la navegación.',
      placeholder: 'Pide un consejo, un reto personalizado o ayuda de navegación...',
      send: 'Enviar',
      quick1: 'Explica mis recompensas',
      quick2: 'Genera un reto adaptado',
      quick3: '¿Estrategia para la ruleta?',
      quick4: 'Ayuda de navegación',
      goToSection: 'Ir a la sección sugerida',
      challengePrefix: 'Reto generado por la IA:',
    },
  },
};
