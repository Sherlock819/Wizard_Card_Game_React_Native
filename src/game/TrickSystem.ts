import { WizardCard, WizardCardType, Suit, Trick, PlayedCard } from '@/types';

export class TrickSystem {
  // Determine which card wins a trick
  public static determineWinner(
    playedCards: PlayedCard[],
    trumpSuit?: Suit
  ): PlayedCard {
    if (playedCards.length === 0) {
      throw new Error('No cards played in trick');
    }

    // Sort cards by play order to handle ties correctly
    const sortedCards = [...playedCards].sort((a, b) => a.playOrder - b.playOrder);

    // Wizards always win - first Wizard played wins if multiple
    const wizardCards = sortedCards.filter(pc => pc.card.type === WizardCardType.WIZARD);
    if (wizardCards.length > 0) {
      return wizardCards[0]; // First Wizard played wins
    }

    // Filter out Jesters (they always lose)
    const nonJesterCards = sortedCards.filter(pc => pc.card.type !== WizardCardType.JESTER);
    
    if (nonJesterCards.length === 0) {
      // All cards are Jesters, first played wins
      return sortedCards[0];
    }

    // Determine lead suit from first non-Jester card
    const leadSuit = this.getLeadSuit(sortedCards);

    // Find trump cards (only regular cards can be trump)
    const trumpCards = nonJesterCards.filter(pc => 
      pc.card.suit === trumpSuit && pc.card.type === WizardCardType.REGULAR
    );

    if (trumpCards.length > 0) {
      // Highest trump wins, first played wins ties
      return trumpCards.reduce((highest, current) => {
        const highestRank = highest.card.rank || 0;
        const currentRank = current.card.rank || 0;
        
        if (currentRank > highestRank) {
          return current;
        } else if (currentRank === highestRank) {
          // Same rank, first played wins
          return highest.playOrder < current.playOrder ? highest : current;
        }
        return highest;
      });
    }

    // No trump cards, highest card of lead suit wins
    const leadSuitCards = nonJesterCards.filter(pc => pc.card.suit === leadSuit);
    
    if (leadSuitCards.length > 0) {
      return leadSuitCards.reduce((highest, current) => {
        const highestRank = highest.card.rank || 0;
        const currentRank = current.card.rank || 0;
        
        if (currentRank > highestRank) {
          return current;
        } else if (currentRank === highestRank) {
          // Same rank, first played wins
          return highest.playOrder < current.playOrder ? highest : current;
        }
        return highest;
      });
    }

    // No lead suit cards (shouldn't happen in valid play), return first non-Jester
    return nonJesterCards[0];
  }

  // Check if a card can be legally played
  public static isValidPlay(
    card: WizardCard,
    hand: WizardCard[],
    currentTrick: Trick
  ): boolean {
    // Wizards and Jesters can always be played
    if (card.type === WizardCardType.WIZARD || card.type === WizardCardType.JESTER) {
      return true;
    }

    // If no cards played yet, any card can be played
    if (currentTrick.cards.length === 0) {
      return true;
    }

    const leadSuit = this.getLeadSuit(currentTrick.cards);

    // If no lead suit (all Jesters so far), any card can be played
    if (!leadSuit) {
      return true;
    }

    // If player has cards of lead suit, must play one
    const hasLeadSuit = hand.some(c => 
      c.type === WizardCardType.REGULAR && c.suit === leadSuit
    );

    if (hasLeadSuit) {
      return card.suit === leadSuit;
    }

    // Player doesn't have lead suit, can play any card
    return true;
  }

  // Get all playable cards from hand
  public static getPlayableCards(hand: WizardCard[], currentTrick: Trick): WizardCard[] {
    return hand.filter(card => this.isValidPlay(card, hand, currentTrick));
  }

  // Determine the lead suit of a trick
  public static getLeadSuit(playedCards: PlayedCard[]): Suit | undefined {
    // Find first non-Jester card to determine lead suit
    const leadCard = playedCards.find(pc => pc.card.type !== WizardCardType.JESTER);
    
    if (!leadCard || leadCard.card.type !== WizardCardType.REGULAR) {
      return undefined;
    }

    return leadCard.card.suit;
  }

  // Check if a card follows suit
  public static followsSuit(card: WizardCard, leadSuit?: Suit): boolean {
    if (!leadSuit || card.type !== WizardCardType.REGULAR) {
      return true; // Wizards/Jesters always follow suit, or no lead suit
    }

    return card.suit === leadSuit;
  }

  // Check if a card is trump
  public static isTrump(card: WizardCard, trumpSuit?: Suit): boolean {
    return card.type === WizardCardType.REGULAR && card.suit === trumpSuit;
  }

  // Get card strength for comparison (higher is better)
  public static getCardStrength(card: WizardCard, leadSuit?: Suit, trumpSuit?: Suit): number {
    // Wizards are strongest
    if (card.type === WizardCardType.WIZARD) {
      return 1000;
    }

    // Jesters are weakest
    if (card.type === WizardCardType.JESTER) {
      return 0;
    }

    // Regular cards
    if (card.type === WizardCardType.REGULAR && card.rank !== undefined) {
      let strength = card.rank;

      // Trump cards are stronger than non-trump
      if (card.suit === trumpSuit) {
        strength += 100;
      }
      // Lead suit cards are stronger than off-suit (but weaker than trump)
      else if (card.suit === leadSuit) {
        strength += 50;
      }

      return strength;
    }

    return 0;
  }

  // Sort cards by strength (for AI decision making)
  public static sortCardsByStrength(
    cards: WizardCard[], 
    leadSuit?: Suit, 
    trumpSuit?: Suit
  ): WizardCard[] {
    return [...cards].sort((a, b) => 
      this.getCardStrength(b, leadSuit, trumpSuit) - this.getCardStrength(a, leadSuit, trumpSuit)
    );
  }

  // Check if a trick is complete
  public static isTrickComplete(trick: Trick, playerCount: number): boolean {
    return trick.cards.length === playerCount;
  }

  // Get the current winning card in an incomplete trick
  public static getCurrentWinner(playedCards: PlayedCard[], trumpSuit?: Suit): PlayedCard | null {
    if (playedCards.length === 0) return null;
    
    try {
      return this.determineWinner(playedCards, trumpSuit);
    } catch {
      return null;
    }
  }

  // Handle special case: Jester led trick
  public static handleJesterLedTrick(playedCards: PlayedCard[]): Suit | undefined {
    // When a Jester is led, the next card played determines the lead suit
    if (playedCards.length === 0) return undefined;
    
    const firstCard = playedCards.find(pc => pc.playOrder === 0);
    if (!firstCard || firstCard.card.type !== WizardCardType.JESTER) {
      return undefined; // Not a Jester-led trick
    }

    // Find the first non-Jester card to determine lead suit
    const leadCard = playedCards
      .filter(pc => pc.card.type !== WizardCardType.JESTER)
      .sort((a, b) => a.playOrder - b.playOrder)[0];

    if (!leadCard || leadCard.card.type !== WizardCardType.REGULAR) {
      return undefined; // No regular card played yet
    }

    return leadCard.card.suit;
  }

  // Check if all cards in trick are Jesters
  public static isAllJesterTrick(playedCards: PlayedCard[]): boolean {
    return playedCards.length > 0 && 
           playedCards.every(pc => pc.card.type === WizardCardType.JESTER);
  }

  // Check if trick contains any Wizards
  public static hasWizard(playedCards: PlayedCard[]): boolean {
    return playedCards.some(pc => pc.card.type === WizardCardType.WIZARD);
  }

  // Get all trump cards in a trick
  public static getTrumpCards(playedCards: PlayedCard[], trumpSuit?: Suit): PlayedCard[] {
    if (!trumpSuit) return [];
    
    return playedCards.filter(pc => 
      pc.card.type === WizardCardType.REGULAR && pc.card.suit === trumpSuit
    );
  }

  // Get all cards of lead suit in a trick
  public static getLeadSuitCards(playedCards: PlayedCard[], leadSuit?: Suit): PlayedCard[] {
    if (!leadSuit) return [];
    
    return playedCards.filter(pc => 
      pc.card.type === WizardCardType.REGULAR && pc.card.suit === leadSuit
    );
  }

  // Validate that a trick follows Wizard rules
  public static validateTrick(playedCards: PlayedCard[], trumpSuit?: Suit): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (playedCards.length === 0) {
      errors.push('Trick must contain at least one card');
      return { isValid: false, errors };
    }

    // Check play order is sequential
    const playOrders = playedCards.map(pc => pc.playOrder).sort((a, b) => a - b);
    for (let i = 0; i < playOrders.length; i++) {
      if (playOrders[i] !== i) {
        errors.push(`Invalid play order: expected ${i}, got ${playOrders[i]}`);
      }
    }

    // Check for duplicate players
    const playerIds = playedCards.map(pc => pc.playerId);
    const uniquePlayerIds = new Set(playerIds);
    if (playerIds.length !== uniquePlayerIds.size) {
      errors.push('Duplicate players in trick');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Compare two cards directly (for sorting/ranking)
  public static compareCards(
    cardA: WizardCard, 
    cardB: WizardCard, 
    leadSuit?: Suit, 
    trumpSuit?: Suit
  ): number {
    const strengthA = this.getCardStrength(cardA, leadSuit, trumpSuit);
    const strengthB = this.getCardStrength(cardB, leadSuit, trumpSuit);
    
    return strengthB - strengthA; // Higher strength wins
  }

  // Get card hierarchy description for debugging
  public static getCardHierarchy(trumpSuit?: Suit): string[] {
    const hierarchy = [
      '1. Wizards (always win)',
    ];

    if (trumpSuit) {
      hierarchy.push(`2. Trump suit (${trumpSuit}) - Ace high`);
      hierarchy.push('3. Lead suit - Ace high');
      hierarchy.push('4. Off-suit cards - Ace high');
    } else {
      hierarchy.push('2. Lead suit - Ace high');
      hierarchy.push('3. Off-suit cards - Ace high');
    }

    hierarchy.push('5. Jesters (always lose)');

    return hierarchy;
  }

  // Create a summary of trick results for logging/debugging
  public static getTrickSummary(
    playedCards: PlayedCard[], 
    trumpSuit?: Suit
  ): {
    winner: PlayedCard;
    leadSuit?: Suit;
    trumpCards: PlayedCard[];
    wizards: PlayedCard[];
    jesters: PlayedCard[];
    summary: string;
  } {
    const winner = this.determineWinner(playedCards, trumpSuit);
    const leadSuit = this.getLeadSuit(playedCards);
    const trumpCards = this.getTrumpCards(playedCards, trumpSuit);
    const wizards = playedCards.filter(pc => pc.card.type === WizardCardType.WIZARD);
    const jesters = playedCards.filter(pc => pc.card.type === WizardCardType.JESTER);

    let summary = `Winner: ${winner.playerName} with ${winner.card.displayName}`;
    
    if (wizards.length > 0) {
      summary += ` (Wizard wins)`;
    } else if (trumpCards.length > 0) {
      summary += ` (Trump suit wins)`;
    } else if (leadSuit) {
      summary += ` (Lead suit: ${leadSuit})`;
    } else {
      summary += ` (All Jesters - first played wins)`;
    }

    return {
      winner,
      leadSuit,
      trumpCards,
      wizards,
      jesters,
      summary,
    };
  }
}