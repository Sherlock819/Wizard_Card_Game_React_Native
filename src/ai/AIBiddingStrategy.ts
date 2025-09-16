import {
  WizardCard,
  WizardPlayer,
  WizardGameState,
  PlayerBid,
  AIDifficulty,
  Suit,
} from "@/types";

export interface HandEvaluation {
  wizardCount: number;
  jesterCount: number;
  trumpCards: WizardCard[];
  highCards: WizardCard[]; // Aces, Kings, Queens
  suitDistribution: Record<Suit, number>;
  longestSuit: { suit: Suit; count: number };
  shortestSuit: { suit: Suit; count: number };
  averageRank: number;
  trickPotential: number; // Estimated tricks this hand can win
}

export interface BiddingContext {
  player: WizardPlayer;
  gameState: WizardGameState;
  otherBids: PlayerBid[];
  isDealer: boolean;
  dealerRestriction: boolean;
  position: "early" | "middle" | "late";
  totalBidsPlaced: number;
  averageBid: number;
}

export class AIBiddingStrategy {
  // Evaluate hand strength and potential tricks
  public static evaluateHand(
    hand: WizardCard[],
    trumpSuit?: Suit
  ): HandEvaluation {
    const wizardCount = hand.filter((c) => c.type === "wizard").length;
    const jesterCount = hand.filter((c) => c.type === "jester").length;

    const regularCards = hand.filter((c) => c.type === "regular");
    const trumpCards = trumpSuit
      ? regularCards.filter((c) => c.suit === trumpSuit)
      : [];

    // High cards (Ace=14, King=13, Queen=12)
    const highCards = regularCards.filter((c) => (c.rank || 0) >= 12);

    // Suit distribution
    const suitDistribution: Record<Suit, number> = {
      [Suit.HEARTS]: regularCards.filter((c) => c.suit === Suit.HEARTS).length,
      [Suit.DIAMONDS]: regularCards.filter((c) => c.suit === Suit.DIAMONDS)
        .length,
      [Suit.CLUBS]: regularCards.filter((c) => c.suit === Suit.CLUBS).length,
      [Suit.SPADES]: regularCards.filter((c) => c.suit === Suit.SPADES).length,
    };

    // Find longest and shortest suits
    const suitEntries = Object.entries(suitDistribution) as [Suit, number][];
    const longestSuit = suitEntries.reduce(
      (max, [suit, count]) => (count > max.count ? { suit, count } : max),
      { suit: Suit.HEARTS, count: 0 }
    );
    const shortestSuit = suitEntries.reduce(
      (min, [suit, count]) => (count < min.count ? { suit, count } : min),
      { suit: Suit.HEARTS, count: Infinity }
    );

    // Average rank of regular cards
    const totalRank = regularCards.reduce(
      (sum, card) => sum + (card.rank || 0),
      0
    );
    const averageRank =
      regularCards.length > 0 ? totalRank / regularCards.length : 0;

    // Estimate trick potential
    let trickPotential = wizardCount; // Wizards always win

    // Add potential from high cards
    trickPotential += highCards.length * 0.7;

    // Add potential from trump cards
    if (trumpSuit && trumpCards.length > 0) {
      trickPotential += trumpCards.length * 0.6;
      // Bonus for high trump cards
      const highTrumpCards = trumpCards.filter((c) => (c.rank || 0) >= 10);
      trickPotential += highTrumpCards.length * 0.3;
    }

    // Add potential from long suits
    if (longestSuit.count >= 4) {
      trickPotential += (longestSuit.count - 3) * 0.4;
    }

    // Subtract for jesters (they never win)
    trickPotential -= jesterCount * 0.2;

    return {
      wizardCount,
      jesterCount,
      trumpCards,
      highCards,
      suitDistribution,
      longestSuit,
      shortestSuit,
      averageRank,
      trickPotential: Math.max(0, trickPotential),
    };
  }

  // Create bidding context for decision making
  public static createBiddingContext(
    player: WizardPlayer,
    gameState: WizardGameState,
    otherBids: PlayerBid[]
  ): BiddingContext {
    const playerIndex = gameState.players.findIndex((p) => p.id === player.id);
    const isDealer = playerIndex === gameState.dealerIndex;
    const totalPlayers = gameState.players.length;
    const totalBidsPlaced = otherBids.length;

    // Determine position in bidding order
    let position: "early" | "middle" | "late";
    if (totalBidsPlaced < totalPlayers / 3) {
      position = "early";
    } else if (totalBidsPlaced < (2 * totalPlayers) / 3) {
      position = "middle";
    } else {
      position = "late";
    }

    const totalBidAmount = otherBids.reduce((sum, bid) => sum + bid.amount, 0);
    const averageBid =
      otherBids.length > 0 ? totalBidAmount / otherBids.length : 0;

    return {
      player,
      gameState,
      otherBids,
      isDealer,
      dealerRestriction: true, // Could be configurable
      position,
      totalBidsPlaced,
      averageBid,
    };
  }

  // Main AI bidding decision
  public static decideBid(
    player: WizardPlayer,
    gameState: WizardGameState,
    otherBids: PlayerBid[],
    difficulty: AIDifficulty = AIDifficulty.MEDIUM
  ): number {
    const handEval = this.evaluateHand(player.hand, gameState.trumpSuit);
    const context = this.createBiddingContext(player, gameState, otherBids);

    let baseBid = this.calculateBaseBid(handEval, context);

    // Apply difficulty-based adjustments
    baseBid = this.applyDifficultyAdjustment(
      baseBid,
      difficulty,
      handEval,
      context
    );

    // Apply position-based adjustments
    baseBid = this.applyPositionAdjustment(baseBid, context);

    // Apply dealer restriction if applicable
    baseBid = this.applyDealerRestriction(baseBid, context);

    // Add randomization to prevent predictability
    baseBid = this.addRandomization(baseBid, difficulty);

    // Ensure bid is within valid range
    return Math.max(0, Math.min(gameState.round, Math.round(baseBid)));
  }

  // Calculate base bid from hand evaluation
  private static calculateBaseBid(
    handEval: HandEvaluation,
    context: BiddingContext
  ): number {
    let bid = handEval.trickPotential;

    // Adjust based on round number (more conservative in later rounds)
    const roundFactor = Math.max(0.8, 1 - context.gameState.round / 20);
    bid *= roundFactor;

    // Adjust based on trump suit strength
    if (context.gameState.trumpSuit && handEval.trumpCards.length > 0) {
      const trumpStrength =
        handEval.trumpCards.reduce((sum, card) => sum + (card.rank || 0), 0) /
        handEval.trumpCards.length;
      bid += (trumpStrength - 7) * 0.1; // Bonus for high trump cards
    }

    return bid;
  }

  // Apply difficulty-based adjustments
  private static applyDifficultyAdjustment(
    baseBid: number,
    difficulty: AIDifficulty,
    handEval: HandEvaluation,
    context: BiddingContext
  ): number {
    switch (difficulty) {
      case AIDifficulty.EASY:
        // Easy AI: Less accurate, more random, tends to overbid
        return baseBid * (0.9 + Math.random() * 0.4); // 0.9x to 1.3x

      case AIDifficulty.MEDIUM:
        // Medium AI: Reasonably accurate with some variance
        return baseBid * (0.95 + Math.random() * 0.2); // 0.95x to 1.15x

      case AIDifficulty.HARD:
        // Hard AI: Very accurate, considers game state deeply
        let adjustment = 1.0;

        // Consider other players' bidding patterns
        if (context.averageBid > context.gameState.round * 0.7) {
          adjustment *= 0.95; // Be more conservative if others are bidding high
        }

        // Consider position in game
        if (context.gameState.round > context.gameState.maxRounds * 0.7) {
          adjustment *= 1.05; // Be more aggressive in late game
        }

        // Consider trump suit advantage
        if (context.gameState.trumpSuit && handEval.trumpCards.length > 2) {
          adjustment *= 1.1; // Bid more aggressively with many trump cards
        }

        return baseBid * adjustment * (0.98 + Math.random() * 0.04); // Very small randomization

      default:
        return baseBid;
    }
  }

  // Apply position-based adjustments
  private static applyPositionAdjustment(
    baseBid: number,
    context: BiddingContext
  ): number {
    switch (context.position) {
      case "early":
        // Early bidders: Slightly more conservative
        return baseBid * 0.95;

      case "middle":
        // Middle bidders: Can see some patterns, adjust accordingly
        if (context.averageBid > context.gameState.round * 0.6) {
          return baseBid * 0.9; // Be conservative if others are bidding high
        }
        return baseBid;

      case "late":
        // Late bidders: Can see most bids, make informed decisions
        const totalBidsNeeded = context.gameState.round;
        const totalBidsSoFar = context.otherBids.reduce(
          (sum, bid) => sum + bid.amount,
          0
        );
        const remainingBidders =
          context.gameState.players.length - context.otherBids.length;

        if (remainingBidders === 1) {
          // Last bidder: consider total bid situation
          const averageNeeded =
            (totalBidsNeeded - totalBidsSoFar) / remainingBidders;
          if (Math.abs(baseBid - averageNeeded) > 1) {
            // Adjust towards what's needed for balance
            return (baseBid + averageNeeded) / 2;
          }
        }

        return baseBid;

      default:
        return baseBid;
    }
  }

  // Apply dealer restriction
  private static applyDealerRestriction(
    baseBid: number,
    context: BiddingContext
  ): number {
    if (!context.isDealer || !context.dealerRestriction) {
      return baseBid;
    }

    const totalOtherBids = context.otherBids.reduce(
      (sum, bid) => sum + bid.amount,
      0
    );
    const forbiddenBid = context.gameState.round - totalOtherBids;

    if (Math.round(baseBid) === forbiddenBid) {
      // Adjust bid to avoid forbidden amount
      const alternatives = [forbiddenBid - 1, forbiddenBid + 1];
      const validAlternatives = alternatives.filter(
        (alt) => alt >= 0 && alt <= context.gameState.round
      );

      if (validAlternatives.length > 0) {
        // Choose the alternative closest to original bid
        return validAlternatives.reduce((closest, alt) =>
          Math.abs(alt - baseBid) < Math.abs(closest - baseBid) ? alt : closest
        );
      }
    }

    return baseBid;
  }

  // Add randomization to prevent predictability
  private static addRandomization(
    baseBid: number,
    difficulty: AIDifficulty
  ): number {
    let randomFactor: number;

    switch (difficulty) {
      case AIDifficulty.EASY:
        randomFactor = 0.3; // High randomization
        break;
      case AIDifficulty.MEDIUM:
        randomFactor = 0.15; // Moderate randomization
        break;
      case AIDifficulty.HARD:
        randomFactor = 0.05; // Low randomization
        break;
      default:
        randomFactor = 0.1;
    }

    const randomAdjustment = (Math.random() - 0.5) * 2 * randomFactor;
    return baseBid * (1 + randomAdjustment);
  }

  // Get bidding explanation for debugging/UI
  public static getBiddingExplanation(
    player: WizardPlayer,
    gameState: WizardGameState,
    otherBids: PlayerBid[],
    finalBid: number
  ): string {
    const handEval = this.evaluateHand(player.hand, gameState.trumpSuit);
    const context = this.createBiddingContext(player, gameState, otherBids);

    const explanations: string[] = [];

    explanations.push(
      `Hand strength: ${handEval.trickPotential.toFixed(1)} potential tricks`
    );

    if (handEval.wizardCount > 0) {
      explanations.push(
        `${handEval.wizardCount} Wizard${handEval.wizardCount > 1 ? "s" : ""}`
      );
    }

    if (handEval.jesterCount > 0) {
      explanations.push(
        `${handEval.jesterCount} Jester${handEval.jesterCount > 1 ? "s" : ""}`
      );
    }

    if (gameState.trumpSuit && handEval.trumpCards.length > 0) {
      explanations.push(
        `${handEval.trumpCards.length} trump card${
          handEval.trumpCards.length > 1 ? "s" : ""
        }`
      );
    }

    if (handEval.highCards.length > 0) {
      explanations.push(
        `${handEval.highCards.length} high card${
          handEval.highCards.length > 1 ? "s" : ""
        }`
      );
    }

    if (context.isDealer && context.dealerRestriction) {
      const forbiddenBid =
        gameState.round - otherBids.reduce((sum, bid) => sum + bid.amount, 0);
      explanations.push(`Dealer restriction (cannot bid ${forbiddenBid})`);
    }

    explanations.push(`Position: ${context.position} bidder`);

    return `Bid ${finalBid}: ${explanations.join(", ")}`;
  }

  // Simulate thinking time for realistic AI behavior
  public static getThinkingTime(
    difficulty: AIDifficulty,
    handComplexity: number = 0.5
  ): number {
    const baseTime = {
      [AIDifficulty.EASY]: 1000, // 1 second
      [AIDifficulty.MEDIUM]: 2000, // 2 seconds
      [AIDifficulty.HARD]: 3000, // 3 seconds
    }[difficulty];

    // Add complexity-based variation
    const complexityFactor = 0.5 + handComplexity;
    const randomFactor = 0.7 + Math.random() * 0.6; // 0.7x to 1.3x

    return Math.round(baseTime * complexityFactor * randomFactor);
  }
}
