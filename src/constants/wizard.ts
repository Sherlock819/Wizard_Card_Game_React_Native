// Wizard Card Game Constants

import { WizardGameRules, Suit, WizardCardType } from '@/types';

// Game rules and configuration
export const WIZARD_RULES: WizardGameRules = {
  minPlayers: 3,
  maxPlayers: 6,
  deckSize: 60,
  regularCards: 52,
  wizardCards: 4,
  jesterCards: 4,
  exactBidBonus: 20,
  pointsPerTrick: 10,
  missedBidPenalty: 10,
};

// Card display constants
export const CARD_DISPLAY = {
  WIZARD_EMOJI: '🧙‍♂️',
  JESTER_EMOJI: '🃏',
  BACK_EMOJI: '🎴',
  
  SUIT_SYMBOLS: {
    [Suit.HEARTS]: '♥️',
    [Suit.DIAMONDS]: '♦️',
    [Suit.CLUBS]: '♣️',
    [Suit.SPADES]: '♠️',
  },
  
  SUIT_COLORS: {
    [Suit.HEARTS]: '#dc2626',
    [Suit.DIAMONDS]: '#dc2626',
    [Suit.CLUBS]: '#000000',
    [Suit.SPADES]: '#000000',
  },
  
  RANK_NAMES: {
    2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
    11: 'J', 12: 'Q', 13: 'K', 14: 'A'
  },
  
  RANK_DISPLAY_NAMES: {
    2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
    11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace'
  }
};

// Card hierarchy for trick resolution (higher number wins)
export const CARD_PRIORITY = {
  [WizardCardType.WIZARD]: 1000,
  [WizardCardType.REGULAR]: 100, // + rank value
  [WizardCardType.JESTER]: 0,
};

// Animation timings
export const ANIMATION_DURATIONS = {
  CARD_DEAL: 300,
  CARD_PLAY: 400,
  CARD_COLLECT: 500,
  TRUMP_REVEAL: 600,
  PHASE_TRANSITION: 200,
  SCORE_UPDATE: 800,
};

// UI dimensions
export const CARD_DIMENSIONS = {
  SMALL: { width: 60, height: 84 },
  MEDIUM: { width: 80, height: 112 },
  LARGE: { width: 100, height: 140 },
};

// Game flow constants
export const GAME_FLOW = {
  AI_THINKING_DELAY: {
    EASY: 1000,
    MEDIUM: 1500,
    HARD: 2000,
  },
  
  TRICK_DISPLAY_DURATION: 2000,
  ROUND_END_DISPLAY_DURATION: 3000,
};

// Error messages
export const ERROR_MESSAGES = {
  INVALID_PLAYER_COUNT: 'Game requires 3-6 players',
  INVALID_BID: 'Bid must be between 0 and hand size',
  DEALER_RESTRICTION: 'Total bids cannot equal available tricks',
  MUST_FOLLOW_SUIT: 'Must follow suit if possible',
  CARD_NOT_IN_HAND: 'Card not found in player hand',
  GAME_NOT_ACTIVE: 'Game is not currently active',
  INVALID_PHASE: 'Action not allowed in current game phase',
};