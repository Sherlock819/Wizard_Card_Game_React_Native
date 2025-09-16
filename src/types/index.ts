// ===== WIZARD CARD GAME TYPES =====

// Core card types for Wizard game
export interface WizardCard {
  id: string;
  type: WizardCardType;
  suit?: Suit;
  rank?: number; // 2-14 (J=11, Q=12, K=13, A=14) - undefined for Wizards/Jesters
  displayName: string;
}

export enum WizardCardType {
  REGULAR = "regular",
  WIZARD = "wizard",
  JESTER = "jester",
}

export enum Suit {
  HEARTS = "hearts",
  DIAMONDS = "diamonds",
  CLUBS = "clubs",
  SPADES = "spades",
}

// Game phase management
export enum GamePhase {
  SETUP = "setup",
  DEALING = "dealing",
  TRUMP_REVEAL = "trump_reveal",
  BIDDING = "bidding",
  PLAYING = "playing",
  ROUND_END = "round_end",
  GAME_END = "game_end",
}

// Player representation
export interface WizardPlayer {
  id: string;
  name: string;
  isAI: boolean;
  aiDifficulty?: AIDifficulty;
  hand: WizardCard[];
  currentBid?: number;
  tricksWon: number;
  roundScore: number;
  totalScore: number;
  scoreHistory: PlayerScoreHistory[];
}

export enum AIDifficulty {
  EASY = "easy",
  MEDIUM = "medium",
  HARD = "hard",
}

// Bidding system
export interface Bid {
  playerId: string;
  playerName: string;
  amount: number;
  isValid: boolean;
}

export interface PlayerBid {
  playerId: string;
  playerName: string;
  amount: number;
  isValid: boolean;
}

// Player score history
export interface PlayerScoreHistory {
  round: number;
  bid: number;
  tricksWon: number;
  roundScore: number;
  totalScore: number;
}

// Trick management
export interface Trick {
  id: string;
  cards: PlayedCard[];
  leadSuit?: Suit;
  trumpSuit?: Suit;
  winnerId?: string;
  isComplete: boolean;
}

export interface PlayedCard {
  card: WizardCard;
  playerId: string;
  playerName: string;
  playOrder: number;
}

// Game state
export interface WizardGameState {
  id: string;
  players: WizardPlayer[];
  currentPlayerIndex: number;
  dealerIndex: number;
  round: number;
  maxRounds: number;
  phase: GamePhase;
  deck: WizardCard[];
  trumpSuit?: Suit;
  trumpCard?: WizardCard;
  currentTrick: Trick;
  completedTricks: Trick[];
  bids: Bid[];
  roundResults: RoundResult[];
  winner?: WizardPlayer;
  isGameActive: boolean;
}

// Round results and scoring
export interface RoundResult {
  round: number;
  playerScores: Array<{
    playerId: string;
    playerName: string;
    bid: number;
    tricksWon: number;
    roundScore: number;
    totalScore: number;
    isExactBid: boolean;
  }>;
  roundWinner: string;
  roundWinnerName: string;
  gameComplete: boolean;
}

// Game actions for state management
export type WizardGameAction =
  | { type: "SETUP_GAME"; payload: { players: WizardPlayer[] } }
  | { type: "START_ROUND"; payload: { round: number } }
  | { type: "DEAL_CARDS"; payload: { hands: Record<string, WizardCard[]> } }
  | {
      type: "REVEAL_TRUMP";
      payload: { trumpCard: WizardCard; trumpSuit?: Suit };
    }
  | { type: "MAKE_BID"; payload: { playerId: string; bidAmount: number } }
  | { type: "PLAY_CARD"; payload: { playerId: string; card: WizardCard } }
  | { type: "COMPLETE_TRICK"; payload: { winnerId: string } }
  | { type: "END_ROUND"; payload: { roundResults: RoundResult[] } }
  | { type: "END_GAME"; payload: { winner: WizardPlayer } }
  | { type: "RESET_GAME" };

// Component prop interfaces
export interface WizardCardProps {
  card: WizardCard;
  onPress?: () => void;
  isPlayable?: boolean;
  isSelected?: boolean;
  isWinning?: boolean;
  showBack?: boolean;
  size?: CardSize;
}

export enum CardSize {
  SMALL = "small",
  MEDIUM = "medium",
  LARGE = "large",
}

export interface BiddingPanelProps {
  currentPlayer: WizardPlayer;
  maxBid: number;
  otherBids: Bid[];
  isDealer: boolean;
  onBidSubmit: (amount: number) => void;
}

export interface TrickAreaProps {
  currentTrick: Trick;
  trumpSuit?: Suit;
  leadSuit?: Suit;
  onTrickComplete: () => void;
}

export interface PlayerHandProps {
  player: WizardPlayer;
  isCurrentPlayer: boolean;
  onCardPlay: (card: WizardCard) => void;
  legalCards: WizardCard[];
}

// Game rules and constants
export interface WizardGameRules {
  minPlayers: number;
  maxPlayers: number;
  deckSize: number;
  regularCards: number;
  wizardCards: number;
  jesterCards: number;
  exactBidBonus: number;
  pointsPerTrick: number;
  missedBidPenalty: number;
}

export const WIZARD_GAME_RULES: WizardGameRules = {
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

// Utility types
export interface GameError {
  code: string;
  message: string;
  details?: any;
}

export interface AnimationConfig {
  duration: number;
  easing?: "linear" | "ease" | "spring";
  delay?: number;
}

// Card rank helpers
export const RANK_NAMES: Record<number, string> = {
  2: "2",
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9",
  10: "10",
  11: "Jack",
  12: "Queen",
  13: "King",
  14: "Ace",
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  [Suit.HEARTS]: "♥️",
  [Suit.DIAMONDS]: "♦️",
  [Suit.CLUBS]: "♣️",
  [Suit.SPADES]: "♠️",
};

export const SUIT_COLORS: Record<Suit, string> = {
  [Suit.HEARTS]: "#dc2626",
  [Suit.DIAMONDS]: "#dc2626",
  [Suit.CLUBS]: "#000000",
  [Suit.SPADES]: "#000000",
};
