# Design Document

## Overview

The Wizard Card Game is a faithful React Native implementation of Ken Fisher's classic 1984 trick-taking card game. Built with modern mobile-first architecture, it delivers authentic Wizard gameplay with intuitive touch controls, smooth animations, and strategic AI opponents for 3-6 players.

## Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    UI Layer                                  │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │   Game Screen   │  │  Setup Screen   │  │  Menu Screen │ │
│  │   - Bidding     │  │  - Player Count │  │  - New Game  │ │
│  │   - Trick Area  │  │  - AI Settings  │  │  - Rules     │ │
│  │   - Hand View   │  │  - Difficulty   │  │  - Settings  │ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│                    Game Logic Layer                          │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │  Wizard Engine  │  │  Trick Resolver │  │  AI Strategy │ │
│  │  - Game State   │  │  - Card Compare │  │  - Bidding   │ │
│  │  - Round Mgmt   │  │  - Winner Logic │  │  - Play Logic│ │
│  │  - Score Calc   │  │  - Suit Rules   │  │  - Difficulty│ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────┐
│                    Data Layer                                │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────┐ │
│  │  Wizard Deck    │  │  Game State     │  │  Persistence │ │
│  │  - 52 Regular   │  │  - Players      │  │  - Settings  │ │
│  │  - 4 Wizards    │  │  - Current Trick│  │  - Game Save │ │
│  │  - 4 Jesters    │  │  - Bids/Scores  │  │  - Statistics│ │
│  └─────────────────┘  └─────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Game Flow Design

### Round Progression

```mermaid
stateDiagram-v2
    [*] --> Setup: New Game
    Setup --> Dealing: Start Round
    Dealing --> TrumpReveal: Cards Dealt
    TrumpReveal --> Bidding: Trump Set
    Bidding --> TrickTaking: All Bids Made
    TrickTaking --> TrickTaking: Play Card
    TrickTaking --> Scoring: All Tricks Complete
    Scoring --> Dealing: Next Round
    Scoring --> GameEnd: Final Round
    GameEnd --> [*]
```

### Phase Management

Each game phase has specific responsibilities:

1. **Setup Phase**: Player configuration, AI difficulty selection
2. **Dealing Phase**: Progressive card distribution, deck management
3. **Trump Reveal Phase**: Trump suit determination, special card handling
4. **Bidding Phase**: Sequential bidding with dealer restriction
5. **Trick-Taking Phase**: Card play validation and trick resolution
6. **Scoring Phase**: Bid accuracy calculation and score updates

## Core Components

### 1. WizardCard Component

**Purpose**: Authentic playing card representation with Wizard-specific features

```typescript
interface WizardCardProps {
  card: WizardCard;
  onPress?: () => void;
  isPlayable?: boolean;
  isSelected?: boolean;
  isWinning?: boolean;
  size?: "small" | "medium" | "large";
  showBack?: boolean;
}
```

**Features**:

- Standard playing card layout (corner indices, center suit)
- Special Wizard styling (purple gradient, wizard emoji)
- Special Jester styling (orange gradient, jester emoji)
- Playability visual feedback
- Selection and winning states

### 2. BiddingPanel Component

**Purpose**: Strategic bidding interface with validation

```typescript
interface BiddingPanelProps {
  currentPlayer: Player;
  maxBid: number;
  otherBids: Bid[];
  isDealer: boolean;
  onBidSubmit: (amount: number) => void;
}
```

**Features**:

- Number picker for bid selection (0 to hand size)
- Dealer restriction enforcement (total ≠ available tricks)
- Other players' bids display
- Bid confirmation with validation feedback

### 3. TrickArea Component

**Purpose**: Central trick display with winner determination

```typescript
interface TrickAreaProps {
  currentTrick: Trick;
  trumpSuit?: Suit;
  leadSuit?: Suit;
  onTrickComplete: () => void;
}
```

**Features**:

- Circular card arrangement by player position
- Trump suit indicator
- Lead suit highlighting
- Winning card emphasis
- Trick collection animation

### 4. PlayerHand Component

**Purpose**: Interactive hand management

```typescript
interface PlayerHandProps {
  player: Player;
  isCurrentPlayer: boolean;
  onCardPlay: (card: WizardCard) => void;
  legalCards: WizardCard[];
}
```

**Features**:

- Fan-style card arrangement
- Legal play highlighting
- Card selection feedback
- Smooth play animations

## Data Models

### Core Types

```typescript
// Wizard-specific card type
interface WizardCard {
  id: string;
  type: "regular" | "wizard" | "jester";
  suit?: "hearts" | "diamonds" | "clubs" | "spades";
  rank?: number; // 2-14 (J=11, Q=12, K=13, A=14)
  displayName: string;
}

// Game state with Wizard-specific properties
interface WizardGameState {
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
  scores: PlayerScore[];
}

// Player with Wizard-specific properties
interface WizardPlayer {
  id: string;
  name: string;
  isAI: boolean;
  aiDifficulty?: "easy" | "medium" | "hard";
  hand: WizardCard[];
  currentBid?: number;
  tricksWon: number;
  roundScore: number;
  totalScore: number;
}
```

## Game Logic Design

### Wizard Deck Creation

```typescript
class WizardDeck {
  static create(): WizardCard[] {
    const cards: WizardCard[] = [];

    // 52 regular cards (4 suits × 13 ranks)
    for (const suit of ["hearts", "diamonds", "clubs", "spades"]) {
      for (let rank = 2; rank <= 14; rank++) {
        cards.push({
          id: `${suit}-${rank}`,
          type: "regular",
          suit,
          rank,
          displayName: `${getRankName(rank)} of ${suit}`,
        });
      }
    }

    // 4 Wizards
    for (let i = 1; i <= 4; i++) {
      cards.push({
        id: `wizard-${i}`,
        type: "wizard",
        displayName: "Wizard",
      });
    }

    // 4 Jesters
    for (let i = 1; i <= 4; i++) {
      cards.push({
        id: `jester-${i}`,
        type: "jester",
        displayName: "Jester",
      });
    }

    return shuffle(cards);
  }
}
```

### Trick Resolution Logic

```typescript
class TrickResolver {
  static determineWinner(trick: Trick, trumpSuit?: Suit): string {
    const { cards, leadSuit } = trick;

    // Wizards always win
    const wizards = cards.filter((c) => c.card.type === "wizard");
    if (wizards.length > 0) {
      return wizards[0].playerId; // First wizard played wins
    }

    // Filter out Jesters (they never win unless all are Jesters)
    const nonJesters = cards.filter((c) => c.card.type !== "jester");
    if (nonJesters.length === 0) {
      return cards[0].playerId; // First Jester wins if all Jesters
    }

    // Trump cards beat non-trump
    const trumpCards = nonJesters.filter((c) => c.card.suit === trumpSuit);
    if (trumpCards.length > 0) {
      return this.getHighestCard(trumpCards).playerId;
    }

    // Lead suit cards
    const leadCards = nonJesters.filter((c) => c.card.suit === leadSuit);
    if (leadCards.length > 0) {
      return this.getHighestCard(leadCards).playerId;
    }

    // First card played wins (shouldn't happen in normal play)
    return nonJesters[0].playerId;
  }
}
```

### Scoring System

```typescript
class WizardScoring {
  static calculateRoundScore(bid: number, tricksTaken: number): number {
    if (bid === tricksTaken) {
      // Exact bid: 20 + 10 per trick
      return 20 + tricksTaken * 10;
    } else {
      // Missed bid: -10 per trick difference
      return -10 * Math.abs(bid - tricksTaken);
    }
  }
}
```

## AI Strategy Design

### Bidding Strategy

```typescript
class AIBidding {
  static calculateBid(
    hand: WizardCard[],
    trumpSuit?: Suit,
    difficulty: AIDifficulty
  ): number {
    let expectedTricks = 0;

    // Count Wizards (guaranteed tricks)
    expectedTricks += hand.filter((c) => c.type === "wizard").length;

    // Evaluate high cards in trump suit
    if (trumpSuit) {
      const trumpCards = hand.filter(
        (c) => c.suit === trumpSuit && c.type === "regular"
      );
      expectedTricks += trumpCards.filter((c) => c.rank! >= 12).length * 0.8;
    }

    // Evaluate high cards in other suits
    const nonTrumpCards = hand.filter(
      (c) => c.suit !== trumpSuit && c.type === "regular"
    );
    expectedTricks += nonTrumpCards.filter((c) => c.rank! === 14).length * 0.6; // Aces

    // Apply difficulty modifier
    switch (difficulty) {
      case "easy":
        return Math.max(0, Math.floor(expectedTricks * 0.7));
      case "medium":
        return Math.max(0, Math.round(expectedTricks));
      case "hard":
        return Math.max(0, Math.round(expectedTricks * 1.1));
    }
  }
}
```

## Animation Design

### Card Animations

- **Deal Animation**: Cards fly from deck position to player hands with staggered timing
- **Play Animation**: Selected card moves from hand to trick area with arc trajectory
- **Collect Animation**: Winning cards slide to winner's trick pile
- **Trump Reveal**: Dramatic flip animation for trump card reveal

### UI Transitions

- **Phase Transitions**: Smooth fade between bidding and playing phases
- **Score Updates**: Number count-up animations with color coding
- **Bid Selection**: Haptic feedback with visual confirmation
- **Turn Indicators**: Subtle highlighting of current player

This design ensures authentic Wizard gameplay while providing a modern, intuitive mobile experience.
