import { AIBiddingStrategy } from "../AIBiddingStrategy";
import { WizardDeck } from "@/game";
import {
  WizardPlayer,
  WizardGameState,
  PlayerBid,
  AIDifficulty,
  GamePhase,
  Suit,
} from "@/types";

describe("AIBiddingStrategy", () => {
  // Helper function to create test player
  const createTestPlayer = (id: string, name: string): WizardPlayer => ({
    id,
    name,
    isAI: true,
    aiDifficulty: AIDifficulty.MEDIUM,
    hand: [],
    tricksWon: 0,
    roundScore: 0,
    totalScore: 0,
    scoreHistory: [],
  });

  // Helper function to create test game state
  const createTestGameState = (
    round: number,
    trumpSuit?: Suit
  ): WizardGameState => ({
    id: "test-game",
    players: [
      createTestPlayer("p1", "Player 1"),
      createTestPlayer("p2", "Player 2"),
      createTestPlayer("p3", "Player 3"),
      createTestPlayer("p4", "Player 4"),
    ],
    currentPlayerIndex: 0,
    dealerIndex: 0,
    round,
    maxRounds: 10,
    phase: GamePhase.BIDDING,
    currentTrick: { id: "trick1", cards: [], isComplete: false },
    completedTricks: [],
    bids: [],
    roundResults: [],
    deck: [],
    trumpSuit,
    isGameActive: true,
  });

  describe("evaluateHand", () => {
    it("should evaluate hand with wizards correctly", () => {
      const hand = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createWizardCard(2),
        WizardDeck.createRegularCard(Suit.HEARTS, 7),
      ];

      const evaluation = AIBiddingStrategy.evaluateHand(hand, Suit.HEARTS);

      expect(evaluation.wizardCount).toBe(2);
      expect(evaluation.jesterCount).toBe(0);
      expect(evaluation.trumpCards).toHaveLength(1);
      expect(evaluation.trickPotential).toBeGreaterThan(2); // At least 2 from wizards
    });

    it("should evaluate hand with jesters correctly", () => {
      const hand = [
        WizardDeck.createJesterCard(1),
        WizardDeck.createJesterCard(2),
        WizardDeck.createRegularCard(Suit.HEARTS, 14), // Ace
      ];

      const evaluation = AIBiddingStrategy.evaluateHand(hand, Suit.SPADES);

      expect(evaluation.wizardCount).toBe(0);
      expect(evaluation.jesterCount).toBe(2);
      expect(evaluation.highCards).toHaveLength(1);
      expect(evaluation.trickPotential).toBeLessThan(1); // Jesters reduce potential
    });

    it("should evaluate trump cards correctly", () => {
      const hand = [
        WizardDeck.createRegularCard(Suit.HEARTS, 14), // Ace of trump
        WizardDeck.createRegularCard(Suit.HEARTS, 13), // King of trump
        WizardDeck.createRegularCard(Suit.HEARTS, 7), // Low trump
        WizardDeck.createRegularCard(Suit.SPADES, 14), // Ace of non-trump
      ];

      const evaluation = AIBiddingStrategy.evaluateHand(hand, Suit.HEARTS);

      expect(evaluation.trumpCards).toHaveLength(3);
      expect(evaluation.highCards).toHaveLength(3); // 2 trump aces/kings + 1 non-trump ace
      expect(evaluation.trickPotential).toBeGreaterThan(2);
    });

    it("should calculate suit distribution correctly", () => {
      const hand = [
        WizardDeck.createRegularCard(Suit.HEARTS, 7),
        WizardDeck.createRegularCard(Suit.HEARTS, 8),
        WizardDeck.createRegularCard(Suit.HEARTS, 9),
        WizardDeck.createRegularCard(Suit.SPADES, 10),
        WizardDeck.createRegularCard(Suit.DIAMONDS, 11),
      ];

      const evaluation = AIBiddingStrategy.evaluateHand(hand);

      expect(evaluation.suitDistribution[Suit.HEARTS]).toBe(3);
      expect(evaluation.suitDistribution[Suit.SPADES]).toBe(1);
      expect(evaluation.suitDistribution[Suit.DIAMONDS]).toBe(1);
      expect(evaluation.suitDistribution[Suit.CLUBS]).toBe(0);
      expect(evaluation.longestSuit.suit).toBe(Suit.HEARTS);
      expect(evaluation.longestSuit.count).toBe(3);
    });
  });

  describe("createBiddingContext", () => {
    it("should determine position correctly", () => {
      const gameState = createTestGameState(3);
      const player = gameState.players[0];

      // Early position (no other bids)
      let context = AIBiddingStrategy.createBiddingContext(
        player,
        gameState,
        []
      );
      expect(context.position).toBe("early");

      // Middle position (1 other bid out of 4 players)
      const otherBids: PlayerBid[] = [
        { playerId: "p2", playerName: "Player 2", amount: 1, isValid: true },
      ];
      context = AIBiddingStrategy.createBiddingContext(
        player,
        gameState,
        otherBids
      );
      expect(context.position).toBe("early"); // Still early with 1/4

      // Late position (3 other bids out of 4 players)
      const manyBids: PlayerBid[] = [
        { playerId: "p2", playerName: "Player 2", amount: 1, isValid: true },
        { playerId: "p3", playerName: "Player 3", amount: 2, isValid: true },
        { playerId: "p4", playerName: "Player 4", amount: 0, isValid: true },
      ];
      context = AIBiddingStrategy.createBiddingContext(
        player,
        gameState,
        manyBids
      );
      expect(context.position).toBe("late");
    });

    it("should identify dealer correctly", () => {
      const gameState = createTestGameState(3);
      gameState.dealerIndex = 2;
      const dealer = gameState.players[2];

      const context = AIBiddingStrategy.createBiddingContext(
        dealer,
        gameState,
        []
      );
      expect(context.isDealer).toBe(true);

      const nonDealer = gameState.players[0];
      const nonDealerContext = AIBiddingStrategy.createBiddingContext(
        nonDealer,
        gameState,
        []
      );
      expect(nonDealerContext.isDealer).toBe(false);
    });
  });

  describe("decideBid", () => {
    let gameState: WizardGameState;
    let player: WizardPlayer;

    beforeEach(() => {
      gameState = createTestGameState(3, Suit.HEARTS);
      player = gameState.players[0];
    });

    it("should bid appropriately for strong hand", () => {
      player.hand = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createRegularCard(Suit.HEARTS, 14), // Ace of trump
        WizardDeck.createRegularCard(Suit.SPADES, 14), // Ace of spades
      ];

      const bid = AIBiddingStrategy.decideBid(
        player,
        gameState,
        [],
        AIDifficulty.MEDIUM
      );

      expect(bid).toBeGreaterThanOrEqual(2); // Should bid at least 2 with this strong hand
      expect(bid).toBeLessThanOrEqual(3); // But not more than hand size
    });

    it("should bid conservatively for weak hand", () => {
      player.hand = [
        WizardDeck.createJesterCard(1),
        WizardDeck.createRegularCard(Suit.DIAMONDS, 2), // Low non-trump
        WizardDeck.createRegularCard(Suit.CLUBS, 3), // Low non-trump
      ];

      const bid = AIBiddingStrategy.decideBid(
        player,
        gameState,
        [],
        AIDifficulty.MEDIUM
      );

      expect(bid).toBeLessThanOrEqual(1); // Should bid low with weak hand
    });

    it("should respect dealer restriction", () => {
      gameState.dealerIndex = 0; // Make player the dealer
      player.hand = [
        WizardDeck.createRegularCard(Suit.HEARTS, 10),
        WizardDeck.createRegularCard(Suit.SPADES, 10),
        WizardDeck.createRegularCard(Suit.DIAMONDS, 10),
      ];

      const otherBids: PlayerBid[] = [
        { playerId: "p2", playerName: "Player 2", amount: 1, isValid: true },
        { playerId: "p3", playerName: "Player 3", amount: 1, isValid: true },
        { playerId: "p4", playerName: "Player 4", amount: 0, isValid: true },
      ];
      // Total other bids = 2, round = 3, so dealer cannot bid 1 (would total 3)

      const bid = AIBiddingStrategy.decideBid(
        player,
        gameState,
        otherBids,
        AIDifficulty.MEDIUM
      );

      expect(bid).not.toBe(1); // Should not bid the forbidden amount
    });

    it("should vary bids by difficulty", () => {
      player.hand = [
        WizardDeck.createRegularCard(Suit.HEARTS, 10),
        WizardDeck.createRegularCard(Suit.SPADES, 10),
        WizardDeck.createRegularCard(Suit.DIAMONDS, 10),
      ];

      // Run multiple times to test randomization
      const easyBids = Array.from({ length: 10 }, () =>
        AIBiddingStrategy.decideBid(player, gameState, [], AIDifficulty.EASY)
      );
      const hardBids = Array.from({ length: 10 }, () =>
        AIBiddingStrategy.decideBid(player, gameState, [], AIDifficulty.HARD)
      );

      // Easy AI should have more variation
      const easyVariance = calculateVariance(easyBids);
      const hardVariance = calculateVariance(hardBids);

      expect(easyVariance).toBeGreaterThan(hardVariance);
    });

    it("should adjust for position in bidding order", () => {
      player.hand = [
        WizardDeck.createRegularCard(Suit.HEARTS, 10),
        WizardDeck.createRegularCard(Suit.SPADES, 10),
      ];

      // Early position (no other bids)
      const earlyBid = AIBiddingStrategy.decideBid(
        player,
        gameState,
        [],
        AIDifficulty.HARD
      );

      // Late position (with high other bids)
      const highBids: PlayerBid[] = [
        { playerId: "p2", playerName: "Player 2", amount: 2, isValid: true },
        { playerId: "p3", playerName: "Player 3", amount: 2, isValid: true },
      ];
      const lateBid = AIBiddingStrategy.decideBid(
        player,
        gameState,
        highBids,
        AIDifficulty.HARD
      );

      // Late bidder should be more conservative when others bid high
      expect(lateBid).toBeLessThanOrEqual(earlyBid);
    });
  });

  describe("getBiddingExplanation", () => {
    it("should provide detailed explanation", () => {
      const gameState = createTestGameState(3, Suit.HEARTS);
      const player = gameState.players[0];
      player.hand = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createRegularCard(Suit.HEARTS, 14),
        WizardDeck.createRegularCard(Suit.SPADES, 2),
      ];

      const explanation = AIBiddingStrategy.getBiddingExplanation(
        player,
        gameState,
        [],
        2
      );

      expect(explanation).toContain("Bid 2");
      expect(explanation).toContain("1 Wizard");
      expect(explanation).toContain("trump card");
      expect(explanation).toContain("high card");
      expect(explanation).toContain("early bidder");
    });

    it("should mention dealer restriction when applicable", () => {
      const gameState = createTestGameState(3, Suit.HEARTS);
      gameState.dealerIndex = 0;
      const player = gameState.players[0];
      player.hand = [
        WizardDeck.createRegularCard(Suit.HEARTS, 10),
        WizardDeck.createRegularCard(Suit.SPADES, 10),
        WizardDeck.createRegularCard(Suit.DIAMONDS, 10),
      ];

      const otherBids: PlayerBid[] = [
        { playerId: "p2", playerName: "Player 2", amount: 1, isValid: true },
        { playerId: "p3", playerName: "Player 3", amount: 1, isValid: true },
        { playerId: "p4", playerName: "Player 4", amount: 0, isValid: true },
      ];

      const explanation = AIBiddingStrategy.getBiddingExplanation(
        player,
        gameState,
        otherBids,
        0
      );

      expect(explanation).toContain("Dealer restriction");
      expect(explanation).toContain("cannot bid 1");
    });
  });

  describe("getThinkingTime", () => {
    it("should return appropriate thinking times by difficulty", () => {
      const easyTime = AIBiddingStrategy.getThinkingTime(AIDifficulty.EASY);
      const mediumTime = AIBiddingStrategy.getThinkingTime(AIDifficulty.MEDIUM);
      const hardTime = AIBiddingStrategy.getThinkingTime(AIDifficulty.HARD);

      expect(easyTime).toBeLessThan(mediumTime);
      expect(mediumTime).toBeLessThan(hardTime);

      // Should be reasonable times (not too fast or slow)
      expect(easyTime).toBeGreaterThan(500);
      expect(easyTime).toBeLessThan(3000);
      expect(hardTime).toBeLessThan(6000);
    });

    it("should vary thinking time with complexity", () => {
      const simpleTime = AIBiddingStrategy.getThinkingTime(
        AIDifficulty.MEDIUM,
        0.1
      );
      const complexTime = AIBiddingStrategy.getThinkingTime(
        AIDifficulty.MEDIUM,
        0.9
      );

      expect(complexTime).toBeGreaterThan(simpleTime);
    });

    it("should have randomization in thinking time", () => {
      const times = Array.from({ length: 10 }, () =>
        AIBiddingStrategy.getThinkingTime(AIDifficulty.MEDIUM, 0.5)
      );

      // Should have some variation
      const uniqueTimes = new Set(times);
      expect(uniqueTimes.size).toBeGreaterThan(5); // At least some variation
    });
  });

  describe("edge cases", () => {
    it("should handle empty hand", () => {
      const evaluation = AIBiddingStrategy.evaluateHand([]);

      expect(evaluation.wizardCount).toBe(0);
      expect(evaluation.jesterCount).toBe(0);
      expect(evaluation.trickPotential).toBe(0);
      expect(evaluation.averageRank).toBe(0);
    });

    it("should handle hand with only special cards", () => {
      const hand = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createJesterCard(1),
      ];

      const evaluation = AIBiddingStrategy.evaluateHand(hand, Suit.HEARTS);

      expect(evaluation.wizardCount).toBe(1);
      expect(evaluation.jesterCount).toBe(1);
      expect(evaluation.trumpCards).toHaveLength(0);
      expect(evaluation.averageRank).toBe(0); // No regular cards
    });

    it("should handle maximum hand size", () => {
      const hand = Array.from({ length: 15 }, (_, i) =>
        WizardDeck.createRegularCard(
          [Suit.HEARTS, Suit.DIAMONDS, Suit.CLUBS, Suit.SPADES][i % 4],
          2 + (i % 13)
        )
      );

      const evaluation = AIBiddingStrategy.evaluateHand(hand, Suit.HEARTS);

      expect(evaluation.suitDistribution[Suit.HEARTS]).toBeGreaterThan(0);
      expect(evaluation.trickPotential).toBeGreaterThan(0);
      expect(evaluation.averageRank).toBeGreaterThan(0);
    });

    it("should handle all same suit", () => {
      const hand = [
        WizardDeck.createRegularCard(Suit.HEARTS, 2),
        WizardDeck.createRegularCard(Suit.HEARTS, 7),
        WizardDeck.createRegularCard(Suit.HEARTS, 14),
      ];

      const evaluation = AIBiddingStrategy.evaluateHand(hand, Suit.HEARTS);

      expect(evaluation.longestSuit.suit).toBe(Suit.HEARTS);
      expect(evaluation.longestSuit.count).toBe(3);
      expect(evaluation.trumpCards).toHaveLength(3); // All are trump
    });
  });

  describe("realistic bidding scenarios", () => {
    it("should bid zero with all jesters", () => {
      const gameState = createTestGameState(2);
      const player = gameState.players[0];
      player.hand = [
        WizardDeck.createJesterCard(1),
        WizardDeck.createJesterCard(2),
      ];

      const bid = AIBiddingStrategy.decideBid(
        player,
        gameState,
        [],
        AIDifficulty.MEDIUM
      );

      expect(bid).toBe(0); // Should bid zero with all jesters
    });

    it("should bid maximum with all wizards", () => {
      const gameState = createTestGameState(2);
      const player = gameState.players[0];
      player.hand = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createWizardCard(2),
      ];

      const bid = AIBiddingStrategy.decideBid(
        player,
        gameState,
        [],
        AIDifficulty.MEDIUM
      );

      expect(bid).toBeGreaterThanOrEqual(1); // Should bid at least 1 with wizards
      expect(bid).toBeLessThanOrEqual(2); // Should not overbid
    });

    it("should make reasonable bids for mixed hands", () => {
      const gameState = createTestGameState(5);
      const player = gameState.players[0];
      player.hand = [
        WizardDeck.createWizardCard(1), // 1 guaranteed trick
        WizardDeck.createRegularCard(Suit.HEARTS, 14), // High trump
        WizardDeck.createRegularCard(Suit.HEARTS, 7), // Low trump
        WizardDeck.createRegularCard(Suit.SPADES, 2), // Low card
        WizardDeck.createJesterCard(1), // Never wins
      ];

      const bid = AIBiddingStrategy.decideBid(
        player,
        gameState,
        [],
        AIDifficulty.MEDIUM
      );

      expect(bid).toBeGreaterThanOrEqual(1); // At least 1 from wizard
      expect(bid).toBeLessThanOrEqual(4); // Reasonable upper bound
    });
  });
});

// Helper function to calculate variance
function calculateVariance(numbers: number[]): number {
  const mean = numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
  const squaredDiffs = numbers.map((n) => Math.pow(n - mean, 2));
  return squaredDiffs.reduce((sum, sq) => sum + sq, 0) / numbers.length;
}
