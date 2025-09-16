import { WizardCard, WizardCardType, Suit } from "@/types";

export class WizardDeck {
  // Create the complete 60-card Wizard deck
  public static createDeck(): WizardCard[] {
    const deck: WizardCard[] = [];

    // Add 52 regular playing cards
    const suits = [Suit.HEARTS, Suit.DIAMONDS, Suit.CLUBS, Suit.SPADES];
    const ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]; // 11=Jack, 12=Queen, 13=King, 14=Ace

    suits.forEach((suit) => {
      ranks.forEach((rank) => {
        deck.push(this.createRegularCard(suit, rank));
      });
    });

    // Add 4 Wizards
    for (let i = 1; i <= 4; i++) {
      deck.push(this.createWizardCard(i));
    }

    // Add 4 Jesters
    for (let i = 1; i <= 4; i++) {
      deck.push(this.createJesterCard(i));
    }

    return deck;
  }

  // Create a shuffled deck ready for play
  public static createShuffledDeck(): WizardCard[] {
    const deck = this.createDeck();
    return this.shuffleDeck(deck);
  }

  // Create a regular playing card
  public static createRegularCard(suit: Suit, rank: number): WizardCard {
    const rankName = this.getRankName(rank);
    const suitName = this.getSuitName(suit);

    return {
      id: `${suit}_${rank}`,
      type: WizardCardType.REGULAR,
      suit,
      rank,
      displayName: `${rankName} of ${suitName}`,
    };
  }

  // Create a Wizard card
  public static createWizardCard(index: number): WizardCard {
    return {
      id: `wizard_${index}`,
      type: WizardCardType.WIZARD,
      displayName: "Wizard",
    };
  }

  // Create a Jester card
  public static createJesterCard(index: number): WizardCard {
    return {
      id: `jester_${index}`,
      type: WizardCardType.JESTER,
      displayName: "Jester",
    };
  }

  // Shuffle deck using Fisher-Yates algorithm
  public static shuffleDeck(deck: WizardCard[]): WizardCard[] {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  // Get display name for card rank
  private static getRankName(rank: number): string {
    switch (rank) {
      case 11:
        return "Jack";
      case 12:
        return "Queen";
      case 13:
        return "King";
      case 14:
        return "Ace";
      default:
        return rank.toString();
    }
  }

  // Get display name for suit
  private static getSuitName(suit: Suit): string {
    switch (suit) {
      case Suit.HEARTS:
        return "Hearts";
      case Suit.DIAMONDS:
        return "Diamonds";
      case Suit.CLUBS:
        return "Clubs";
      case Suit.SPADES:
        return "Spades";
    }
  }

  // Get card color (red or black)
  public static getCardColor(card: WizardCard): "red" | "black" | "special" {
    if (card.type !== WizardCardType.REGULAR) return "special";
    return card.suit === Suit.HEARTS || card.suit === Suit.DIAMONDS
      ? "red"
      : "black";
  }

  // Get card display symbol
  public static getCardSymbol(card: WizardCard): string {
    if (card.type === WizardCardType.WIZARD) return "🧙‍♂️";
    if (card.type === WizardCardType.JESTER) return "🃏";

    switch (card.suit) {
      case Suit.HEARTS:
        return "♥️";
      case Suit.DIAMONDS:
        return "♦️";
      case Suit.CLUBS:
        return "♣️";
      case Suit.SPADES:
        return "♠️";
      default:
        return "🎴";
    }
  }

  // Deal cards to players for a specific round
  public static dealCards(
    deck: WizardCard[],
    playerCount: number,
    round: number
  ): {
    hands: WizardCard[][];
    remainingDeck: WizardCard[];
    trumpCard?: WizardCard;
  } {
    if (deck.length < playerCount * round + 1) {
      throw new Error(
        `Not enough cards in deck to deal ${round} cards to ${playerCount} players`
      );
    }

    const hands: WizardCard[][] = [];
    let deckIndex = 0;

    // Deal cards to each player
    for (let player = 0; player < playerCount; player++) {
      const hand: WizardCard[] = [];
      for (let card = 0; card < round; card++) {
        hand.push(deck[deckIndex++]);
      }
      hands.push(hand);
    }

    // Reveal trump card (if any cards left)
    const trumpCard = deckIndex < deck.length ? deck[deckIndex++] : undefined;
    const remainingDeck = deck.slice(deckIndex);

    return {
      hands,
      remainingDeck,
      trumpCard,
    };
  }

  // Get all cards of a specific type
  public static getCardsByType(
    deck: WizardCard[],
    type: WizardCardType
  ): WizardCard[] {
    return deck.filter((card) => card.type === type);
  }

  // Get all cards of a specific suit
  public static getCardsBySuit(deck: WizardCard[], suit: Suit): WizardCard[] {
    return deck.filter((card) => card.suit === suit);
  }

  // Get all cards of a specific rank
  public static getCardsByRank(deck: WizardCard[], rank: number): WizardCard[] {
    return deck.filter((card) => card.rank === rank);
  }

  // Sort cards for display (by suit, then rank)
  public static sortCards(cards: WizardCard[]): WizardCard[] {
    return [...cards].sort((a, b) => {
      // Wizards first
      if (a.type === WizardCardType.WIZARD && b.type !== WizardCardType.WIZARD)
        return -1;
      if (b.type === WizardCardType.WIZARD && a.type !== WizardCardType.WIZARD)
        return 1;

      // Jesters last
      if (a.type === WizardCardType.JESTER && b.type !== WizardCardType.JESTER)
        return 1;
      if (b.type === WizardCardType.JESTER && a.type !== WizardCardType.JESTER)
        return -1;

      // Regular cards by suit, then rank
      if (
        a.type === WizardCardType.REGULAR &&
        b.type === WizardCardType.REGULAR
      ) {
        if (a.suit !== b.suit) {
          const suitOrder = [
            Suit.SPADES,
            Suit.HEARTS,
            Suit.DIAMONDS,
            Suit.CLUBS,
          ];
          return suitOrder.indexOf(a.suit!) - suitOrder.indexOf(b.suit!);
        }
        return (a.rank || 0) - (b.rank || 0);
      }

      return 0;
    });
  }

  // Find a card by ID
  public static findCardById(
    cards: WizardCard[],
    cardId: string
  ): WizardCard | undefined {
    return cards.find((card) => card.id === cardId);
  }

  // Remove a card from a collection
  public static removeCard(cards: WizardCard[], cardId: string): WizardCard[] {
    return cards.filter((card) => card.id !== cardId);
  }

  // Check if a card exists in a collection
  public static hasCard(cards: WizardCard[], cardId: string): boolean {
    return cards.some((card) => card.id === cardId);
  }

  // Get deck statistics
  public static getDeckStats(cards: WizardCard[]): {
    total: number;
    wizards: number;
    jesters: number;
    regular: number;
    bySuit: Record<string, number>;
  } {
    const wizards = cards.filter(
      (c) => c.type === WizardCardType.WIZARD
    ).length;
    const jesters = cards.filter(
      (c) => c.type === WizardCardType.JESTER
    ).length;
    const regular = cards.filter(
      (c) => c.type === WizardCardType.REGULAR
    ).length;

    const bySuit: Record<string, number> = {};
    Object.values(Suit).forEach((suit) => {
      bySuit[suit] = cards.filter((c) => c.suit === suit).length;
    });

    return {
      total: cards.length,
      wizards,
      jesters,
      regular,
      bySuit,
    };
  }

  // Validate complete deck
  public static validateDeck(cards: WizardCard[]): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (cards.length !== 60) {
      errors.push(
        `Wizard deck must have exactly 60 cards (currently ${cards.length})`
      );
    }

    const wizards = cards.filter((c) => c.type === WizardCardType.WIZARD);
    const jesters = cards.filter((c) => c.type === WizardCardType.JESTER);
    const regular = cards.filter((c) => c.type === WizardCardType.REGULAR);

    if (wizards.length !== 4) {
      errors.push(`Must have exactly 4 Wizards (currently ${wizards.length})`);
    }

    if (jesters.length !== 4) {
      errors.push(`Must have exactly 4 Jesters (currently ${jesters.length})`);
    }

    if (regular.length !== 52) {
      errors.push(
        `Must have exactly 52 regular cards (currently ${regular.length})`
      );
    }

    // Validate regular cards (13 of each suit)
    const suits = [Suit.HEARTS, Suit.DIAMONDS, Suit.CLUBS, Suit.SPADES];
    suits.forEach((suit) => {
      const suitCards = regular.filter((c) => c.suit === suit);
      if (suitCards.length !== 13) {
        errors.push(
          `Must have exactly 13 ${suit} cards (currently ${suitCards.length})`
        );
      }

      // Validate ranks within each suit
      const ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
      ranks.forEach((rank) => {
        const rankCards = suitCards.filter((c) => c.rank === rank);
        if (rankCards.length !== 1) {
          errors.push(
            `Must have exactly 1 ${this.getRankName(
              rank
            )} of ${suit} (currently ${rankCards.length})`
          );
        }
      });
    });

    // Check for duplicate IDs
    const ids = cards.map((c) => c.id);
    const uniqueIds = new Set(ids);
    if (ids.length !== uniqueIds.size) {
      errors.push("Deck contains duplicate card IDs");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}
