import { WizardScoring } from "../WizardScoring";
import {
  WizardPlayer,
  WizardGameState,
  PlayerBid,
  AIDifficulty,
  GamePhase,
} from "@/types";

describe("WizardScoring", () => {
  // Helper function to create test players
  const createTestPlayer = (
    id: string,
    name: string,
    tricksWon: number = 0,
    totalScore: number = 0
  ): WizardPlayer => ({
    id,
    name,
    isAI: false,
    hand: [],
    tricksWon,
    roundScore: 0,
    totalScore,
    scoreHistory: [],
  });

  // Helper function to create test bids
  const createTestBids = (
    playerIds: string[],
    bidAmounts: number[]
  ): PlayerBid[] => {
    return playerIds.map((id, index) => ({
      playerId: id,
      playerName: `Player ${index + 1}`,
      amount: bidAmounts[index],
      isValid: true,
    }));
  };

  describe("calculatePlayerScore", () => {
    it("should calculate exact bid score correctly", () => {
      const player = createTestPlayer("p1", "Player 1");
      const result = WizardScoring.calculatePlayerScore(player, 3, 3);

      expect(result.bid).toBe(3);
      expect(result.tricksWon).toBe(3);
      expect(result.isExactBid).toBe(true);
      expect(result.roundScore).toBe(50); // 20 + (3 * 10)
      expect(result.totalScore).toBe(50);
      expect(result.scoringDetails).toContain(
        "Exact bid (3): 20 + 3 × 10 = 50"
      );
    });

    it("should calculate zero bid score correctly", () => {
      const player = createTestPlayer("p1", "Player 1");
      const result = WizardScoring.calculatePlayerScore(player, 0, 0);

      expect(result.bid).toBe(0);
      expect(result.tricksWon).toBe(0);
      expect(result.isExactBid).toBe(true);
      expect(result.roundScore).toBe(20); // 20 + (0 * 10)
      expect(result.totalScore).toBe(20);
    });

    it("should calculate missed bid penalty (over)", () => {
      const player = createTestPlayer("p1", "Player 1", 0, 100);
      const result = WizardScoring.calculatePlayerScore(player, 2, 4);

      expect(result.bid).toBe(2);
      expect(result.tricksWon).toBe(4);
      expect(result.isExactBid).toBe(false);
      expect(result.roundScore).toBe(-20); // 2 tricks over * -10
      expect(result.totalScore).toBe(80); // 100 + (-20)
      expect(result.scoringDetails).toContain(
        "Missed bid by 2 (over): 2 × -10 = -20"
      );
    });

    it("should calculate missed bid penalty (under)", () => {
      const player = createTestPlayer("p1", "Player 1", 0, 50);
      const result = WizardScoring.calculatePlayerScore(player, 4, 1);

      expect(result.bid).toBe(4);
      expect(result.tricksWon).toBe(1);
      expect(result.isExactBid).toBe(false);
      expect(result.roundScore).toBe(-30); // 3 tricks under * -10
      expect(result.totalScore).toBe(20); // 50 + (-30)
      expect(result.scoringDetails).toContain(
        "Missed bid by 3 (under): 3 × -10 = -30"
      );
    });

    it("should handle high trick counts", () => {
      const player = createTestPlayer("p1", "Player 1");
      const result = WizardScoring.calculatePlayerScore(player, 8, 8);

      expect(result.roundScore).toBe(100); // 20 + (8 * 10)
      expect(result.isExactBid).toBe(true);
    });
  });

  describe("calculateRoundScores", () => {
    it("should calculate scores for all players", () => {
      const players = [
        createTestPlayer("p1", "Player 1", 2, 30),
        createTestPlayer("p2", "Player 2", 1, 20),
        createTestPlayer("p3", "Player 3", 0, 10),
      ];
      const bids = createTestBids(["p1", "p2", "p3"], [2, 3, 0]);

      const results = WizardScoring.calculateRoundScores(players, bids);

      expect(results).toHaveLength(3);

      // Player 1: exact bid (2)
      expect(results[0].isExactBid).toBe(true);
      expect(results[0].roundScore).toBe(40); // 20 + (2 * 10)
      expect(results[0].totalScore).toBe(70); // 30 + 40

      // Player 2: missed by 2 under
      expect(results[1].isExactBid).toBe(false);
      expect(results[1].roundScore).toBe(-20); // 2 * -10
      expect(results[1].totalScore).toBe(0); // 20 + (-20)

      // Player 3: exact bid (0)
      expect(results[2].isExactBid).toBe(true);
      expect(results[2].roundScore).toBe(20); // 20 + (0 * 10)
      expect(results[2].totalScore).toBe(30); // 10 + 20
    });

    it("should throw error for missing bid", () => {
      const players = [createTestPlayer("p1", "Player 1")];
      const bids = createTestBids(["p2"], [1]); // Wrong player ID

      expect(() => {
        WizardScoring.calculateRoundScores(players, bids);
      }).toThrow("No bid found for player p1");
    });
  });

  describe("applyRoundScores", () => {
    it("should apply scores and create round result", () => {
      const gameState: WizardGameState = {
        id: "test",
        players: [
          createTestPlayer("p1", "Player 1", 2, 30),
          createTestPlayer("p2", "Player 2", 1, 20),
        ],
        currentPlayerIndex: 0,
        dealerIndex: 0,
        round: 3,
        maxRounds: 10,
        phase: GamePhase.ROUND_END,
        currentTrick: { id: "trick1", cards: [], isComplete: false },
        completedTricks: [],
        bids: [],
        roundResults: [],
        deck: [],
        isGameActive: true,
      };

      const calculations = [
        {
          playerId: "p1",
          playerName: "Player 1",
          bid: 2,
          tricksWon: 2,
          roundScore: 40,
          totalScore: 70,
          isExactBid: true,
          scoringDetails: "Exact bid",
        },
        {
          playerId: "p2",
          playerName: "Player 2",
          bid: 2,
          tricksWon: 1,
          roundScore: -10,
          totalScore: 10,
          isExactBid: false,
          scoringDetails: "Missed bid",
        },
      ];

      const result = WizardScoring.applyRoundScores(gameState, calculations);

      expect(result.round).toBe(3);
      expect(result.playerScores).toHaveLength(2);
      expect(result.roundWinner).toBe("p1"); // Highest round score
      expect(result.roundWinnerName).toBe("Player 1");
      expect(result.gameComplete).toBe(false);

      // Check that player scores were updated
      expect(gameState.players[0].totalScore).toBe(70);
      expect(gameState.players[0].roundScore).toBe(40);
      expect(gameState.players[0].scoreHistory).toHaveLength(1);
      expect(gameState.players[0].scoreHistory[0].round).toBe(3);
    });

    it("should detect game completion", () => {
      const gameState: WizardGameState = {
        id: "test",
        players: [createTestPlayer("p1", "Player 1")],
        currentPlayerIndex: 0,
        dealerIndex: 0,
        round: 10,
        maxRounds: 10,
        phase: GamePhase.ROUND_END,
        currentTrick: { id: "trick1", cards: [], isComplete: false },
        completedTricks: [],
        bids: [],
        roundResults: [],
        deck: [],
        isGameActive: true,
      };

      const calculations = [
        {
          playerId: "p1",
          playerName: "Player 1",
          bid: 1,
          tricksWon: 1,
          roundScore: 30,
          totalScore: 30,
          isExactBid: true,
          scoringDetails: "Exact bid",
        },
      ];

      const result = WizardScoring.applyRoundScores(gameState, calculations);
      expect(result.gameComplete).toBe(true);
    });
  });

  describe("determineGameWinner", () => {
    it("should determine single winner", () => {
      const players = [
        createTestPlayer("p1", "Player 1", 0, 150),
        createTestPlayer("p2", "Player 2", 0, 120),
        createTestPlayer("p3", "Player 3", 0, 100),
      ];

      const winners = WizardScoring.determineGameWinner(players);

      expect(winners).toHaveLength(3);
      expect(winners[0].isWinner).toBe(true);
      expect(winners[0].playerId).toBe("p1");
      expect(winners[0].finalScore).toBe(150);
      expect(winners[0].margin).toBe(30); // 150 - 120

      expect(winners[1].isWinner).toBe(false);
      expect(winners[1].margin).toBe(-30); // 120 - 150

      expect(winners[2].isWinner).toBe(false);
      expect(winners[2].margin).toBe(-50); // 100 - 150
    });

    it("should handle tied winners", () => {
      const players = [
        createTestPlayer("p1", "Player 1", 0, 150),
        createTestPlayer("p2", "Player 2", 0, 150),
        createTestPlayer("p3", "Player 3", 0, 100),
      ];

      const winners = WizardScoring.determineGameWinner(players);

      expect(winners.filter((w) => w.isWinner)).toHaveLength(2);
      expect(winners[0].isWinner).toBe(true);
      expect(winners[1].isWinner).toBe(true);
      expect(winners[0].margin).toBe(50); // 150 - 100
      expect(winners[1].margin).toBe(50); // 150 - 100
    });

    it("should handle empty player list", () => {
      const winners = WizardScoring.determineGameWinner([]);
      expect(winners).toHaveLength(0);
    });
  });

  describe("getGameStandings", () => {
    it("should return sorted standings", () => {
      const players = [
        {
          ...createTestPlayer("p1", "Player 1", 0, 80),
          scoreHistory: [
            { round: 1, bid: 1, tricksWon: 1, roundScore: 30, totalScore: 30 },
            { round: 2, bid: 2, tricksWon: 3, roundScore: -10, totalScore: 20 },
            { round: 3, bid: 3, tricksWon: 3, roundScore: 50, totalScore: 70 },
          ],
        },
        {
          ...createTestPlayer("p2", "Player 2", 0, 120),
          scoreHistory: [
            { round: 1, bid: 1, tricksWon: 1, roundScore: 30, totalScore: 30 },
            { round: 2, bid: 2, tricksWon: 2, roundScore: 40, totalScore: 70 },
            { round: 3, bid: 3, tricksWon: 3, roundScore: 50, totalScore: 120 },
          ],
        },
      ];

      const standings = WizardScoring.getGameStandings(players);

      expect(standings).toHaveLength(2);
      expect(standings[0].rank).toBe(1);
      expect(standings[0].playerId).toBe("p2");
      expect(standings[0].totalScore).toBe(120);
      expect(standings[0].exactBids).toBe(3);
      expect(standings[0].averageScore).toBe(40); // 120 / 3

      expect(standings[1].rank).toBe(2);
      expect(standings[1].playerId).toBe("p1");
      expect(standings[1].exactBids).toBe(2); // Rounds 1 and 3
    });
  });

  describe("getPlayerScoringHistory", () => {
    it("should return detailed scoring history", () => {
      const player = {
        ...createTestPlayer("p1", "Player 1"),
        scoreHistory: [
          { round: 1, bid: 1, tricksWon: 1, roundScore: 30, totalScore: 30 },
          { round: 2, bid: 2, tricksWon: 3, roundScore: -10, totalScore: 20 },
          { round: 3, bid: 0, tricksWon: 0, roundScore: 20, totalScore: 40 },
        ],
      };

      const history = WizardScoring.getPlayerScoringHistory(player);

      expect(history).toHaveLength(3);

      expect(history[0].performance).toBe("excellent"); // Exact bid with tricks
      expect(history[0].isExactBid).toBe(true);

      expect(history[1].performance).toBe("poor"); // Missed bid
      expect(history[1].isExactBid).toBe(false);

      expect(history[2].performance).toBe("good"); // Exact bid with 0 tricks
      expect(history[2].isExactBid).toBe(true);
    });
  });

  describe("calculateMaxPossibleScore", () => {
    it("should calculate maximum possible score", () => {
      const player = createTestPlayer("p1", "Player 1", 0, 50);
      const maxScore = WizardScoring.calculateMaxPossibleScore(player, 3, 5);

      // Current: 50
      // Round 4: 20 + (4 * 10) = 60
      // Round 5: 20 + (5 * 10) = 70
      // Total: 50 + 60 + 70 = 180
      expect(maxScore).toBe(180);
    });

    it("should handle no remaining rounds", () => {
      const player = createTestPlayer("p1", "Player 1", 0, 100);
      const maxScore = WizardScoring.calculateMaxPossibleScore(player, 5, 5);

      expect(maxScore).toBe(100); // No change
    });
  });

  describe("validateScoring", () => {
    it("should validate correct scoring", () => {
      const players = [
        createTestPlayer("p1", "Player 1", 2, 50),
        createTestPlayer("p2", "Player 2", 1, 30),
      ];
      const bids = createTestBids(["p1", "p2"], [2, 1]);

      const validation = WizardScoring.validateScoring(players, bids, 3);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it("should detect missing bids", () => {
      const players = [createTestPlayer("p1", "Player 1")];
      const bids: PlayerBid[] = [];

      const validation = WizardScoring.validateScoring(players, bids, 1);

      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain("Missing bid for player Player 1");
    });

    it("should detect trick count mismatch", () => {
      const players = [
        createTestPlayer("p1", "Player 1", 2),
        createTestPlayer("p2", "Player 2", 2), // Total: 4, expected: 3
      ];
      const bids = createTestBids(["p1", "p2"], [1, 1]);

      const validation = WizardScoring.validateScoring(players, bids, 3);

      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain(
        "Total tricks won (4) doesn't match expected (3)"
      );
    });

    it("should detect negative tricks", () => {
      const players = [createTestPlayer("p1", "Player 1", -1)];
      const bids = createTestBids(["p1"], [0]);

      const validation = WizardScoring.validateScoring(players, bids, 0);

      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain(
        "Player 1 has negative tricks won: -1"
      );
    });

    it("should detect score history mismatch", () => {
      const player = createTestPlayer("p1", "Player 1", 1, 100);
      player.scoreHistory = [
        { round: 1, bid: 1, tricksWon: 1, roundScore: 30, totalScore: 50 }, // Mismatch
      ];

      const validation = WizardScoring.validateScoring(
        [player],
        createTestBids(["p1"], [1]),
        1
      );

      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain(
        "Player 1 total score mismatch: history=50, player=100"
      );
    });
  });

  describe("getScoringRules", () => {
    it("should return scoring rules and examples", () => {
      const rules = WizardScoring.getScoringRules();

      expect(rules.exactBid).toContain("20 points");
      expect(rules.exactBid).toContain("10 points per trick");
      expect(rules.missedBid).toContain("10 points penalty");
      expect(rules.examples).toHaveLength(4);

      // Check specific examples
      const exactBidExample = rules.examples.find((e) =>
        e.scenario.includes("Bid 3, won 3")
      );
      expect(exactBidExample?.score).toBe(50);

      const overBidExample = rules.examples.find((e) =>
        e.scenario.includes("over by 2")
      );
      expect(overBidExample?.score).toBe(-20);

      const underBidExample = rules.examples.find((e) =>
        e.scenario.includes("under by 3")
      );
      expect(underBidExample?.score).toBe(-30);

      const zeroBidExample = rules.examples.find((e) =>
        e.scenario.includes("Bid 0, won 0")
      );
      expect(zeroBidExample?.score).toBe(20);
    });
  });

  describe("edge cases", () => {
    it("should handle very large scores", () => {
      const player = createTestPlayer("p1", "Player 1", 0, 999999);
      const result = WizardScoring.calculatePlayerScore(player, 10, 10);

      expect(result.roundScore).toBe(120); // 20 + (10 * 10)
      expect(result.totalScore).toBe(1000119); // 999999 + 120
    });

    it("should handle very large penalties", () => {
      const player = createTestPlayer("p1", "Player 1");
      const result = WizardScoring.calculatePlayerScore(player, 0, 15);

      expect(result.roundScore).toBe(-150); // 15 * -10
      expect(result.totalScore).toBe(-150);
    });

    it("should handle single player game", () => {
      const players = [createTestPlayer("p1", "Player 1", 0, 100)];
      const winners = WizardScoring.determineGameWinner(players);

      expect(winners).toHaveLength(1);
      expect(winners[0].isWinner).toBe(true);
      expect(winners[0].margin).toBe(0); // No other players
    });
  });
});
