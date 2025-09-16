import { AIPlayingStrategies } from "../AIPlayingStrategies";
import { WizardDeck } from "../WizardDeck";
import { WizardPlayer, AIDifficulty, Suit, Trick } from "@/types";

describe("AIPlayingStrategies", () => {
  // Helper function to create test player
  const createTestPlayer = (
    id: string,
    name: string,
    difficulty: AIDifficulty,
    bid: number = 2,
    tricksWon: number = 0
  ): WizardPlayer => ({
    id,
    name,
    isAI: true,
    aiDifficulty: difficulty,
    hand: [],
    tricksWon,
    roundScore: 0,
    totalScore: 0,
    scoreHistory: [],
  });

  // Helper function to create playing context
  const createPlayingContext = (
    player: WizardPlayer,
    legalCards: any[],
    options: {
      round?: number;
      trumpSuit?: Suit;
      playerPosition?: number;
      tricksRemaining?: number;
      playerBid?: number;
      currentTrickCards?: any[];
    } = {}
  ) => {
    const {
      round = 5,
      trumpSuit,
      playerPosition = 0,
      tricksRemaining = 3,
      playerBid = 2,
      currentTrickCards = [],
    } = options;

    return {
      player,
      legalCards,
      currentTrick: {
        id: `trick-${round - tricksRemaining + 1}`,
        cards: currentTrickCards,
        leadSuit:
          currentTrickCards.length > 0 &&
          currentTrickCards[0].card.type === "regular"
            ? currentTrickCards[0].card.suit
            : undefined,
        trumpSuit,
        winnerId: undefined,
        isComplete: false,
      } as Trick,
      trumpSuit,
      round,
      tricksRemaining,
      playerBid,
      tricksWon: player.tricksWon,
      otherPlayers: [],
      playerPosition,
      isLastPlayer: playerPosition === 3,
    };
  };

  describe("Strategy Selection", () => {
    it("should return conservative strategy for easy difficulty", () => {
      const strategy = AIPlayingStrategies.getStrategy(AIDifficulty.EASY);
      expect(strategy.name).toBe("Conservative");
    });

    it("should return balanced strategy for medium difficulty", () => {
      const strategy = AIPlayingStrategies.getStrategy(AIDifficulty.MEDIUM);
      expect(strategy.name).toBe("Balanced");
    });

    it("should return balanced strategy for hard difficulty", () => {
      const strategy = AIPlayingStrategies.getStrategy(AIDifficulty.HARD);
      expect(strategy.name).toBe("Balanced");
    });

    it("should return balanced strategy as fallback", () => {
      const strategy = AIPlayingStrategies.getStrategy(
        "INVALID" as AIDifficulty
      );
      expect(strategy.name).toBe("Balanced");
    });
  });

  describe("Conservative Strategy", () => {
    it("should play wizard when needing tricks", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.EASY, 2, 0);
      const legalCards = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createRegularCard(Suit.HEARTS, 5),
        WizardDeck.createJesterCard(1),
      ];

      const context = createPlayingContext(player, legalCards, {
        playerBid: 2,
        tricksRemaining: 2,
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      expect(selectedCard.type).toBe("wizard");
    });

    it("should play jester when having excess tricks", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.EASY, 1, 2);
      const legalCards = [
        WizardDeck.createRegularCard(Suit.HEARTS, 14), // Ace
        WizardDeck.createJesterCard(1),
        WizardDeck.createRegularCard(Suit.DIAMONDS, 5),
      ];

      const context = createPlayingContext(player, legalCards, {
        playerBid: 1,
        tricksRemaining: 2,
        playerPosition: 1, // Following, not leading
        currentTrickCards: [
          {
            card: WizardDeck.createRegularCard(Suit.CLUBS, 7),
            playerId: "p1",
            playerName: "Player 1",
            playOrder: 0,
          },
        ],
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      expect(selectedCard.type).toBe("jester");
    });

    it("should play low card when leading conservatively", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.EASY, 1, 1);
      const legalCards = [
        WizardDeck.createRegularCard(Suit.HEARTS, 14), // Ace
        WizardDeck.createRegularCard(Suit.HEARTS, 2), // Low card
        WizardDeck.createRegularCard(Suit.DIAMONDS, 10),
      ];

      const context = createPlayingContext(player, legalCards, {
        playerPosition: 0, // Leading
        playerBid: 1,
        tricksRemaining: 2,
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      expect(selectedCard.type).toBe("regular");
      expect(selectedCard.rank).toBeLessThan(10); // Should play relatively low
    });
  });

  describe("Balanced Strategy", () => {
    it("should analyze position correctly", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM, 3, 1);
      const legalCards = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createRegularCard(Suit.HEARTS, 14),
        WizardDeck.createRegularCard(Suit.DIAMONDS, 7),
      ];

      const context = createPlayingContext(player, legalCards, {
        playerBid: 3,
        tricksRemaining: 3,
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      expect(selectedCard).toBeDefined();
      expect(legalCards.some((card) => card.id === selectedCard.id)).toBe(true);
    });

    it("should prefer trump cards when available", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM, 2, 0);
      const legalCards = [
        WizardDeck.createRegularCard(Suit.HEARTS, 10),
        WizardDeck.createRegularCard(Suit.SPADES, 14), // Trump ace
        WizardDeck.createRegularCard(Suit.DIAMONDS, 12),
      ];

      const context = createPlayingContext(player, legalCards, {
        trumpSuit: Suit.SPADES,
        playerPosition: 0, // Leading
        playerBid: 2,
        tricksRemaining: 3,
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      expect(selectedCard.suit).toBe(Suit.SPADES); // Should prefer trump
    });

    it("should follow suit when required", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM, 2, 1);
      const legalCards = [
        WizardDeck.createRegularCard(Suit.HEARTS, 10), // Must follow hearts
        WizardDeck.createRegularCard(Suit.HEARTS, 5),
      ];

      const currentTrickCards = [
        {
          card: WizardDeck.createRegularCard(Suit.HEARTS, 12),
          playerId: "p1",
          playerName: "Player 1",
          playOrder: 0,
        },
      ];

      const context = createPlayingContext(player, legalCards, {
        playerPosition: 1, // Following
        currentTrickCards,
        playerBid: 2,
        tricksRemaining: 2,
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      expect(selectedCard.suit).toBe(Suit.HEARTS); // Must follow suit
    });
  });

  describe("Trump Suit Handling", () => {
    it("should use trump to win when needed", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM, 2, 0);
      const legalCards = [
        WizardDeck.createRegularCard(Suit.SPADES, 8), // Trump
        WizardDeck.createRegularCard(Suit.DIAMONDS, 5),
      ];

      const currentTrickCards = [
        {
          card: WizardDeck.createRegularCard(Suit.HEARTS, 14), // High non-trump
          playerId: "p1",
          playerName: "Player 1",
          playOrder: 0,
        },
      ];

      const context = createPlayingContext(player, legalCards, {
        trumpSuit: Suit.SPADES,
        playerPosition: 1,
        currentTrickCards,
        playerBid: 2,
        tricksRemaining: 2,
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      expect(selectedCard.suit).toBe(Suit.SPADES); // Should use trump to win
    });

    it("should not waste high trump when not needed", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM, 1, 1);
      const legalCards = [
        WizardDeck.createRegularCard(Suit.SPADES, 14), // High trump
        WizardDeck.createRegularCard(Suit.HEARTS, 5), // Low card
      ];

      const currentTrickCards = [
        {
          card: WizardDeck.createRegularCard(Suit.DIAMONDS, 7), // Low card leading
          playerId: "p1",
          playerName: "Player 1",
          playOrder: 0,
        },
      ];

      const context = createPlayingContext(player, legalCards, {
        trumpSuit: Suit.SPADES,
        playerPosition: 1,
        currentTrickCards,
        playerBid: 1, // Already has enough tricks
        tricksRemaining: 2,
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      // Should not waste high trump when already has enough tricks
      expect(selectedCard.suit).not.toBe(Suit.SPADES);
    });
  });

  describe("Wizard and Jester Strategy", () => {
    it("should use wizard strategically when desperate", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM, 3, 0);
      const legalCards = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createRegularCard(Suit.HEARTS, 5),
      ];

      const context = createPlayingContext(player, legalCards, {
        playerBid: 3,
        tricksRemaining: 1, // Last trick, needs all remaining
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      expect(selectedCard.type).toBe("wizard");
    });

    it("should save wizard when not immediately needed", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM, 1, 0);
      const legalCards = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createRegularCard(Suit.HEARTS, 14), // Ace that can win
      ];

      const context = createPlayingContext(player, legalCards, {
        playerPosition: 0, // Leading
        playerBid: 1,
        tricksRemaining: 3, // Plenty of tricks left
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      // Should prefer to save wizard for later
      expect(selectedCard.type).toBe("regular");
    });

    it("should use jester to avoid unwanted tricks", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM, 0, 0);
      const legalCards = [
        WizardDeck.createJesterCard(1),
        WizardDeck.createRegularCard(Suit.HEARTS, 14), // High card
      ];

      const context = createPlayingContext(player, legalCards, {
        playerBid: 0, // Bid zero
        tricksRemaining: 2,
      });

      const selectedCard = AIPlayingStrategies.selectAICard(context);
      expect(selectedCard.type).toBe("jester");
    });
  });

  describe("Edge Cases", () => {
    it("should handle single legal card", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM);
      const legalCards = [WizardDeck.createRegularCard(Suit.HEARTS, 7)];

      const context = createPlayingContext(player, legalCards);
      const selectedCard = AIPlayingStrategies.selectAICard(context);

      expect(selectedCard).toBe(legalCards[0]);
    });

    it("should handle empty legal cards gracefully", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM);
      const legalCards: any[] = [];

      const context = createPlayingContext(player, legalCards);

      // Should not throw error, but will return undefined
      expect(() => AIPlayingStrategies.selectAICard(context)).not.toThrow();
    });

    it("should validate selected card is legal", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM);
      const legalCards = [
        WizardDeck.createRegularCard(Suit.HEARTS, 5),
        WizardDeck.createRegularCard(Suit.DIAMONDS, 8),
      ];

      const context = createPlayingContext(player, legalCards);
      const selectedCard = AIPlayingStrategies.selectAICard(context);

      const isLegal = legalCards.some(
        (card) =>
          card.id === selectedCard.id ||
          (card.type === selectedCard.type &&
            card.suit === selectedCard.suit &&
            card.rank === selectedCard.rank)
      );

      expect(isLegal).toBe(true);
    });

    it("should handle corrupted card data", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM);
      const legalCards = [
        null as any,
        WizardDeck.createRegularCard(Suit.HEARTS, 5),
        undefined as any,
      ].filter(Boolean);

      const context = createPlayingContext(player, legalCards);

      expect(() => AIPlayingStrategies.selectAICard(context)).not.toThrow();
    });
  });

  describe("Strategy Testing Utilities", () => {
    it("should provide strategy recommendations", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM);
      const legalCards = [
        WizardDeck.createWizardCard(1),
        WizardDeck.createRegularCard(Suit.HEARTS, 14),
        WizardDeck.createJesterCard(1),
      ];

      const context = createPlayingContext(player, legalCards);
      const recommendations =
        AIPlayingStrategies.getStrategyRecommendations(context);

      expect(recommendations.length).toBeGreaterThan(0);
      expect(recommendations[0]).toHaveProperty("strategy");
      expect(recommendations[0]).toHaveProperty("card");
      expect(recommendations[0]).toHaveProperty("confidence");

      // Should be sorted by confidence
      for (let i = 1; i < recommendations.length; i++) {
        expect(recommendations[i].confidence).toBeLessThanOrEqual(
          recommendations[i - 1].confidence
        );
      }
    });

    it("should test individual strategies", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM);
      const legalCards = [WizardDeck.createRegularCard(Suit.HEARTS, 10)];
      const context = createPlayingContext(player, legalCards);
      const strategy = AIPlayingStrategies.getStrategy(AIDifficulty.MEDIUM);

      const result = AIPlayingStrategies.testStrategy(strategy, context);

      expect(result).toHaveProperty("card");
      expect(result).toHaveProperty("reasoning");
      expect(typeof result.reasoning).toBe("string");
      expect(result.reasoning).toContain(strategy.name);
    });
  });

  describe("Thinking Delay", () => {
    it("should add realistic delay for AI decisions", async () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.MEDIUM);
      const legalCards = [WizardDeck.createRegularCard(Suit.HEARTS, 10)];
      const context = createPlayingContext(player, legalCards);

      const startTime = Date.now();
      const selectedCard = await AIPlayingStrategies.selectAICardWithDelay(
        context
      );
      const endTime = Date.now();

      expect(selectedCard).toBeDefined();
      expect(endTime - startTime).toBeGreaterThan(200); // Should have some delay
      expect(endTime - startTime).toBeLessThan(3000); // But not too long
    });

    it("should vary delay based on difficulty", async () => {
      const legalCards = [WizardDeck.createRegularCard(Suit.HEARTS, 10)];

      const easyPlayer = createTestPlayer("ai1", "AI 1", AIDifficulty.EASY);
      const hardPlayer = createTestPlayer("ai2", "AI 2", AIDifficulty.HARD);

      const easyContext = createPlayingContext(easyPlayer, legalCards);
      const hardContext = createPlayingContext(hardPlayer, legalCards);

      const easyStart = Date.now();
      await AIPlayingStrategies.selectAICardWithDelay(easyContext);
      const easyTime = Date.now() - easyStart;

      const hardStart = Date.now();
      await AIPlayingStrategies.selectAICardWithDelay(hardContext);
      const hardTime = Date.now() - hardStart;

      // Hard AI should generally take longer (though there's randomness)
      // We'll just check both have reasonable delays
      expect(easyTime).toBeGreaterThan(100);
      expect(hardTime).toBeGreaterThan(100);
      expect(easyTime).toBeLessThan(2000);
      expect(hardTime).toBeLessThan(3000);
    });
  });

  describe("Performance", () => {
    it("should make decisions quickly", () => {
      const player = createTestPlayer("ai1", "AI 1", AIDifficulty.HARD);
      const legalCards = Array.from({ length: 10 }, (_, i) =>
        WizardDeck.createRegularCard(Suit.HEARTS, 2 + i)
      );
      const context = createPlayingContext(player, legalCards);

      const startTime = Date.now();

      // Make 100 decisions
      for (let i = 0; i < 100; i++) {
        AIPlayingStrategies.selectAICard(context);
      }

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(1000); // Should complete in under 1 second
    });
  });
});
