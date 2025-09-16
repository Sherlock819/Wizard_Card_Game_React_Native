import {
  WizardPlayer,
  WizardCard,
  Suit,
  AIDifficulty,
  PlayedCard,
  Trick,
} from "@/types";
import { TrickSystem } from "./TrickSystem";

export interface PlayingContext {
  player: WizardPlayer;
  legalCards: WizardCard[];
  currentTrick: Trick;
  trumpSuit?: Suit;
  round: number;
  tricksRemaining: number;
  playerBid: number;
  tricksWon: number;
  otherPlayers: WizardPlayer[];
  playerPosition: number; // Position in current trick (0 = leading, 1 = second, etc.)
  isLastPlayer: boolean;
}

export interface PlayingStrategy {
  selectCard(context: PlayingContext): WizardCard;
  name: string;
  description: string;
}

// Base strategy class with common utilities
abstract class BasePlayingStrategy implements PlayingStrategy {
  abstract selectCard(context: PlayingContext): WizardCard;
  abstract name: string;
  abstract description: string;

  // Utility methods for all strategies
  protected getWizards(cards: WizardCard[]): WizardCard[] {
    return cards.filter((card) => card.type === "wizard");
  }

  protected getJesters(cards: WizardCard[]): WizardCard[] {
    return cards.filter((card) => card.type === "jester");
  }

  protected getTrumpCards(cards: WizardCard[], trumpSuit?: Suit): WizardCard[] {
    if (!trumpSuit) return [];
    return cards.filter(
      (card) => card.type === "regular" && card.suit === trumpSuit
    );
  }

  protected getCardsBySuit(cards: WizardCard[]): Record<string, WizardCard[]> {
    const suits: Record<string, WizardCard[]> = {
      hearts: [],
      diamonds: [],
      clubs: [],
      spades: [],
    };

    cards.forEach((card) => {
      if (card.type === "regular" && card.suit) {
        suits[card.suit].push(card);
      }
    });

    return suits;
  }

  protected sortCardsByRank(
    cards: WizardCard[],
    ascending: boolean = true
  ): WizardCard[] {
    return [...cards].sort((a, b) => {
      const rankA = a.rank || 0;
      const rankB = b.rank || 0;
      return ascending ? rankA - rankB : rankB - rankA;
    });
  }

  protected getCurrentWinner(context: PlayingContext): PlayedCard | null {
    if (context.currentTrick.cards.length === 0) return null;
    return TrickSystem.getCurrentWinner(
      context.currentTrick.cards,
      context.trumpSuit
    );
  }

  protected canWinTrick(card: WizardCard, context: PlayingContext): boolean {
    if (card.type === "wizard") return true;
    if (card.type === "jester") return false;

    const testTrick = {
      ...context.currentTrick,
      cards: [
        ...context.currentTrick.cards,
        {
          card,
          playerId: context.player.id,
          playerName: context.player.name,
          playOrder: context.currentTrick.cards.length,
        },
      ],
    };

    const winner = TrickSystem.determineWinner(
      testTrick.cards,
      context.trumpSuit
    );
    return winner.playerId === context.player.id;
  }

  protected getLeadSuit(context: PlayingContext): Suit | undefined {
    return TrickSystem.getLeadSuit(context.currentTrick.cards);
  }

  protected needsToWinTricks(context: PlayingContext): boolean {
    return context.tricksWon < context.playerBid;
  }

  protected hasExcessTricks(context: PlayingContext): boolean {
    const maxPossibleTricks = context.tricksWon + context.tricksRemaining;
    return (
      maxPossibleTricks > context.playerBid &&
      context.tricksWon >= context.playerBid
    );
  }

  protected getLowestCard(cards: WizardCard[]): WizardCard {
    const regularCards = cards.filter((card) => card.type === "regular");
    if (regularCards.length === 0) {
      // Return jester if available, otherwise any card
      const jesters = this.getJesters(cards);
      return jesters.length > 0 ? jesters[0] : cards[0];
    }

    return this.sortCardsByRank(regularCards, true)[0];
  }

  protected getHighestCard(cards: WizardCard[]): WizardCard {
    const wizards = this.getWizards(cards);
    if (wizards.length > 0) return wizards[0];

    const regularCards = cards.filter((card) => card.type === "regular");
    if (regularCards.length === 0) {
      return cards[0]; // Fallback to any card
    }

    return this.sortCardsByRank(regularCards, false)[0];
  }

  protected getBestWinningCard(
    cards: WizardCard[],
    context: PlayingContext
  ): WizardCard | null {
    const winningCards = cards.filter((card) =>
      this.canWinTrick(card, context)
    );
    if (winningCards.length === 0) return null;

    // Prefer the lowest winning card to conserve high cards
    return this.getLowestCard(winningCards);
  }
}

// Conservative strategy - plays safe, avoids risks
class ConservativePlayingStrategy extends BasePlayingStrategy {
  name = "Conservative";
  description = "Plays conservatively, avoiding unnecessary risks";

  selectCard(context: PlayingContext): WizardCard {
    const { legalCards, playerPosition } = context;

    if (legalCards.length === 1) return legalCards[0];

    // Leading the trick
    if (playerPosition === 0) {
      return this.selectLeadCard(context);
    }

    // Following in the trick
    return this.selectFollowCard(context);
  }

  private selectLeadCard(context: PlayingContext): WizardCard {
    const { legalCards } = context;

    // If we need tricks, try to lead with a strong card
    if (this.needsToWinTricks(context)) {
      const wizards = this.getWizards(legalCards);
      if (wizards.length > 0) return wizards[0];

      // Lead with high trump if available
      const trumpCards = this.getTrumpCards(legalCards, context.trumpSuit);
      if (trumpCards.length > 0) {
        return this.getHighestCard(trumpCards);
      }

      // Lead with highest card in longest suit
      const suitCards = this.getCardsBySuit(legalCards);
      let bestSuit = "";
      let maxLength = 0;

      Object.entries(suitCards).forEach(([suit, cards]) => {
        if (cards.length > maxLength) {
          maxLength = cards.length;
          bestSuit = suit;
        }
      });

      if (bestSuit && suitCards[bestSuit].length > 0) {
        return this.getHighestCard(suitCards[bestSuit]);
      }
    }

    // Conservative lead - play low card
    return this.getLowestCard(legalCards);
  }

  private selectFollowCard(context: PlayingContext): WizardCard {
    const { legalCards } = context;

    // If we need tricks and can win, play lowest winning card
    if (this.needsToWinTricks(context)) {
      const winningCard = this.getBestWinningCard(legalCards, context);
      if (winningCard) return winningCard;
    }

    // If we have enough tricks or can't win, play low
    const jesters = this.getJesters(legalCards);
    if (jesters.length > 0 && this.hasExcessTricks(context)) {
      return jesters[0];
    }

    return this.getLowestCard(legalCards);
  }
}

// Aggressive strategy - takes risks for higher rewards
class AggressivePlayingStrategy extends BasePlayingStrategy {
  name = "Aggressive";
  description = "Plays aggressively, taking calculated risks";

  selectCard(context: PlayingContext): WizardCard {
    const { legalCards, playerPosition } = context;

    if (legalCards.length === 1) return legalCards[0];

    // Leading the trick
    if (playerPosition === 0) {
      return this.selectLeadCard(context);
    }

    // Following in the trick
    return this.selectFollowCard(context);
  }

  private selectLeadCard(context: PlayingContext): WizardCard {
    const { legalCards } = context;

    // Always lead with wizard if available and need tricks
    if (this.needsToWinTricks(context)) {
      const wizards = this.getWizards(legalCards);
      if (wizards.length > 0) return wizards[0];
    }

    // Lead with high trump cards aggressively
    const trumpCards = this.getTrumpCards(legalCards, context.trumpSuit);
    if (trumpCards.length > 0) {
      return this.getHighestCard(trumpCards);
    }

    // Lead with aces in non-trump suits
    const suitCards = this.getCardsBySuit(legalCards);
    for (const [suit, cards] of Object.entries(suitCards)) {
      if (suit !== context.trumpSuit) {
        const aces = cards.filter((card) => (card.rank || 0) === 14);
        if (aces.length > 0) return aces[0];
      }
    }

    // Lead with highest available card
    return this.getHighestCard(legalCards);
  }

  private selectFollowCard(context: PlayingContext): WizardCard {
    const { legalCards } = context;

    // Always try to win if we need tricks
    if (this.needsToWinTricks(context)) {
      const winningCard = this.getBestWinningCard(legalCards, context);
      if (winningCard) return winningCard;

      // If can't win, play highest card to potentially set up future tricks
      return this.getHighestCard(legalCards);
    }

    // If we have enough tricks, still try to win with low cards
    const winningCard = this.getBestWinningCard(legalCards, context);
    if (
      winningCard &&
      winningCard.type === "regular" &&
      (winningCard.rank || 0) <= 8
    ) {
      return winningCard;
    }

    // Otherwise play low
    return this.getLowestCard(legalCards);
  }
}

// Balanced strategy - optimal play based on situation
class BalancedPlayingStrategy extends BasePlayingStrategy {
  name = "Balanced";
  description = "Uses optimal strategy based on game situation";

  selectCard(context: PlayingContext): WizardCard {
    const { legalCards, playerPosition } = context;

    if (legalCards.length === 1) return legalCards[0];

    // Analyze the situation
    const analysis = this.analyzePosition(context);

    // Leading the trick
    if (playerPosition === 0) {
      return this.selectOptimalLeadCard(context, analysis);
    }

    // Following in the trick
    return this.selectOptimalFollowCard(context, analysis);
  }

  private analyzePosition(context: PlayingContext): {
    needsTricks: boolean;
    hasExcess: boolean;
    tricksDeficit: number;
    tricksExcess: number;
    riskTolerance: number;
  } {
    const needsTricks = this.needsToWinTricks(context);
    const hasExcess = this.hasExcessTricks(context);
    const tricksDeficit = Math.max(0, context.playerBid - context.tricksWon);
    const tricksExcess = Math.max(0, context.tricksWon - context.playerBid);

    // Calculate risk tolerance based on situation
    let riskTolerance = 0.5; // Base risk tolerance

    if (tricksDeficit > context.tricksRemaining) {
      riskTolerance = 1.0; // Desperate - take all risks
    } else if (tricksDeficit > 0) {
      riskTolerance = 0.7 + (tricksDeficit / context.tricksRemaining) * 0.3;
    } else if (hasExcess) {
      riskTolerance = 0.2; // Very conservative when over bid
    }

    return {
      needsTricks,
      hasExcess,
      tricksDeficit,
      tricksExcess,
      riskTolerance,
    };
  }

  private selectOptimalLeadCard(
    context: PlayingContext,
    analysis: any
  ): WizardCard {
    const { legalCards } = context;

    // If desperate for tricks, use wizards
    if (
      analysis.tricksDeficit >= context.tricksRemaining &&
      analysis.riskTolerance >= 0.8
    ) {
      const wizards = this.getWizards(legalCards);
      if (wizards.length > 0) return wizards[0];
    }

    // Lead with strong trump if need tricks
    if (analysis.needsTricks && analysis.riskTolerance >= 0.6) {
      const trumpCards = this.getTrumpCards(legalCards, context.trumpSuit);
      if (trumpCards.length > 0) {
        const highTrumps = trumpCards.filter((card) => (card.rank || 0) >= 12);
        if (highTrumps.length > 0) {
          return this.getLowestCard(highTrumps); // Lowest high trump
        }
      }
    }

    // Lead with aces in long suits
    const suitCards = this.getCardsBySuit(legalCards);
    for (const [suit, cards] of Object.entries(suitCards)) {
      if (suit !== context.trumpSuit && cards.length >= 3) {
        const aces = cards.filter((card) => (card.rank || 0) === 14);
        if (aces.length > 0) return aces[0];
      }
    }

    // Conservative lead with low cards
    if (analysis.hasExcess) {
      const jesters = this.getJesters(legalCards);
      if (jesters.length > 0) return jesters[0];
    }

    return this.getLowestCard(legalCards);
  }

  private selectOptimalFollowCard(
    context: PlayingContext,
    analysis: any
  ): WizardCard {
    const { legalCards } = context;

    // If we need tricks, try to win efficiently
    if (analysis.needsTricks) {
      const winningCards = legalCards.filter((card) =>
        this.canWinTrick(card, context)
      );

      if (winningCards.length > 0) {
        // Choose winning card based on risk tolerance
        if (analysis.riskTolerance >= 0.8) {
          // High risk - use any winning card
          return this.getLowestCard(winningCards);
        } else {
          // Moderate risk - use efficient winning cards
          const efficientWinners = winningCards.filter((card) => {
            if (card.type === "wizard") return analysis.riskTolerance >= 0.9;
            if (card.type === "regular") return (card.rank || 0) <= 10;
            return false;
          });

          if (efficientWinners.length > 0) {
            return this.getLowestCard(efficientWinners);
          }
        }
      }
    }

    // If we have excess tricks, avoid winning
    if (analysis.hasExcess) {
      const jesters = this.getJesters(legalCards);
      if (jesters.length > 0) return jesters[0];

      // Play lowest card that won't win
      const nonWinningCards = legalCards.filter(
        (card) => !this.canWinTrick(card, context)
      );
      if (nonWinningCards.length > 0) {
        return this.getLowestCard(nonWinningCards);
      }
    }

    return this.getLowestCard(legalCards);
  }
}

// Strategy factory
export class AIPlayingStrategies {
  private static strategies: Map<AIDifficulty, PlayingStrategy> = new Map();

  static {
    this.strategies.set(AIDifficulty.EASY, new ConservativePlayingStrategy());
    this.strategies.set(AIDifficulty.MEDIUM, new BalancedPlayingStrategy());
    this.strategies.set(AIDifficulty.HARD, new BalancedPlayingStrategy());
  }

  public static getStrategy(difficulty: AIDifficulty): PlayingStrategy {
    return this.strategies.get(difficulty) || new BalancedPlayingStrategy();
  }

  public static getAllStrategies(): PlayingStrategy[] {
    return Array.from(this.strategies.values());
  }

  public static selectAICard(context: PlayingContext): WizardCard {
    const difficulty = context.player.aiDifficulty || AIDifficulty.MEDIUM;
    const strategy = this.getStrategy(difficulty);

    try {
      const selectedCard = strategy.selectCard(context);

      // Validate the selected card is legal
      if (
        !context.legalCards.some(
          (card) =>
            card.id === selectedCard.id ||
            (card.type === selectedCard.type &&
              card.suit === selectedCard.suit &&
              card.rank === selectedCard.rank)
        )
      ) {
        console.warn(`AI selected illegal card, using fallback`);
        return context.legalCards[0]; // Fallback to first legal card
      }

      return selectedCard;
    } catch (error) {
      console.error(`Error in AI card selection with ${strategy.name}:`, error);
      return context.legalCards[0]; // Fallback to first legal card
    }
  }

  // Utility method for testing different strategies
  public static testStrategy(
    strategy: PlayingStrategy,
    context: PlayingContext
  ): { card: WizardCard; reasoning: string } {
    const card = strategy.selectCard(context);

    const reasoning =
      `${strategy.name} strategy selected ${
        card.type === "regular" ? `${card.rank} of ${card.suit}` : card.type
      } ` +
      `in position ${context.playerPosition} of trick ${context.currentTrick.id}. ` +
      `Player needs ${context.playerBid - context.tricksWon} more tricks.`;

    return { card, reasoning };
  }

  // Method to get strategy recommendations for debugging
  public static getStrategyRecommendations(context: PlayingContext): Array<{
    strategy: string;
    card: WizardCard;
    confidence: number;
  }> {
    const recommendations: Array<{
      strategy: string;
      card: WizardCard;
      confidence: number;
    }> = [];

    this.getAllStrategies().forEach((strategy) => {
      try {
        const card = strategy.selectCard(context);
        const confidence = this.calculateConfidence(card, context);

        recommendations.push({
          strategy: strategy.name,
          card,
          confidence,
        });
      } catch (error) {
        console.warn(`Error testing strategy ${strategy.name}:`, error);
      }
    });

    return recommendations.sort((a, b) => b.confidence - a.confidence);
  }

  private static calculateConfidence(
    card: WizardCard,
    context: PlayingContext
  ): number {
    let confidence = 0.5; // Base confidence

    // Increase confidence for wizards when needed
    if (card.type === "wizard" && context.tricksWon < context.playerBid) {
      confidence += 0.3;
    }

    // Increase confidence for jesters when over bid
    if (card.type === "jester" && context.tricksWon >= context.playerBid) {
      confidence += 0.2;
    }

    // Increase confidence for trump cards
    if (card.type === "regular" && card.suit === context.trumpSuit) {
      confidence += 0.1;
    }

    // Adjust based on position in trick
    if (context.playerPosition === 0) {
      // Leading - prefer strong cards if need tricks
      if (
        context.tricksWon < context.playerBid &&
        card.type === "regular" &&
        (card.rank || 0) >= 12
      ) {
        confidence += 0.1;
      }
    }

    return Math.max(0, Math.min(1, confidence));
  }

  // Add realistic thinking delay for AI
  public static async selectAICardWithDelay(
    context: PlayingContext
  ): Promise<WizardCard> {
    const difficulty = context.player.aiDifficulty || AIDifficulty.MEDIUM;

    // Calculate thinking time based on difficulty and situation complexity
    let thinkingTime = 500; // Base thinking time in ms

    switch (difficulty) {
      case AIDifficulty.EASY:
        thinkingTime = 300 + Math.random() * 400; // 300-700ms
        break;
      case AIDifficulty.MEDIUM:
        thinkingTime = 500 + Math.random() * 600; // 500-1100ms
        break;
      case AIDifficulty.HARD:
        thinkingTime = 800 + Math.random() * 800; // 800-1600ms
        break;
    }

    // Add complexity factors
    if (context.legalCards.length > 5) thinkingTime += 200;
    if (context.currentTrick.cards.length === 0) thinkingTime += 300; // Leading takes longer
    if (Math.abs(context.tricksWon - context.playerBid) <= 1)
      thinkingTime += 400; // Critical decisions

    // Wait for thinking time
    await new Promise((resolve) => setTimeout(resolve, thinkingTime));

    return this.selectAICard(context);
  }
}
