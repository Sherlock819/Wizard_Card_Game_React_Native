import { TrickManager } from "../TrickManager";
import { WizardDeck } from "../WizardDeck";
import {
  WizardPlayer,
  WizardGameState,
  GamePhase,
  Suit,
  AIDifficulty,
} from "@/types";

describe("TrickManager", () => {
  // Helper function to create test players
  const createTestPlayers = (count: number): WizardPlayer[] => {
    const players: WizardPlayer[] = [];
    for (let i = 0; i < count; i++) {
      players.push({
        id: `player${i + 1}`,
        name: `Player ${i + 1}`,
        isAI: i > 0,
        aiDifficulty: i > 0 ? AIDifficulty.MEDIUM : undefined,
        hand: [],
        tricksWon: 0,
        roundScore: 0,
        totalScore: 0,
        scoreHistory: [],
      });
    }
    return players;
  };

  // Helper function to create test game state
  const createTestGameState = (
    playerCount: number,
    round: number
  ): WizardGameState => {
    const players = createTestPlayers(playerCount);
    return {
      id: "test-game",
      players,
      currentPlayerIndex: 0,
      dealerIndex: 0,
      round,
      maxRounds: 10,
      phase: GamePhase.PLAYING,
      currentTrick: { id: "trick1", cards: [], isComplete: false },
      completedTricks: [],
      bids: [],
      roundResults: [],
      deck: [],
      isGameActive: true,
    };
  };

  // Helper cards
  const aceOfSpades = WizardDeck.createRegularCard(Suit.SPADES, 14);
  const kingOfSpades = WizardDeck.createRegularCard(Suit.SPADES, 13);
  const queenOfHearts = WizardDeck.createRegularCard(Suit.HEARTS, 12);
  const jackOfHearts = WizardDeck.createRegularCard(Suit.HEARTS, 11);
  const tenOfClubs = WizardDeck.createRegularCard(Suit.CLUBS, 10);
  const wizard1 = WizardDeck.createWizardCard(1);

  describe("validateCardPlay", () => {
    let gameState: WizardGameState;
    let player: WizardPlayer;

    beforeEach(() => {
      gameState = createTestGameState(4, 2);
      player = gameState.players[0];
      player.hand = [aceOfSpades, queenOfHearts, wizard1];
    });

    it("should accept valid card play", () => {
      const validation = TrickManager.validateCardPlay(
        aceOfSpades,
        player,
        gameState
      );
      expect(validation.isValid).toBe(true);
      expect(validation.reason).toBeUndefined();
    });

    it("should reject play when not in playing phase", () => {
      gameState.phase = GamePhase.BIDDING;
      const validation = TrickManager.validateCardPlay(
        aceOfSpades,
        player,
        gameState
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe("Not in playing phase");
    });

    it("should reject play when not player's turn", () => {
      gameState.currentPlayerIndex = 1; // Different player's turn
      const validation = TrickManager.validateCardPlay(
        aceOfSpades,
        player,
        gameState
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe("Not your turn to play");
    });

    it("should reject card not in hand", () => {
      const cardNotInHand = WizardDeck.createRegularCard(Suit.DIAMONDS, 9);
      const validation = TrickManager.validateCardPlay(
        cardNotInHand,
        player,
        gameState
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe("Card not in hand");
    });

    it("should enforce suit following rules", () => {
      // Add a spade to the trick (lead suit)
      gameState.currentTrick.cards = [
        {
          card: kingOfSpades,
          playerId: "player2",
          playerName: "Player 2",
          playOrder: 0,
        },
      ];

      // Player has spades, must play spades
      const validation = TrickManager.validateCardPlay(
        queenOfHearts,
        player,
        gameState
      );
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe("Must follow suit (spades)");

      // Playing a spade should be valid
      const validValidation = TrickManager.validateCardPlay(
        aceOfSpades,
        player,
        gameState
      );
      expect(validValidation.isValid).toBe(true);
    });

    it("should allow Wizards and Jesters always", () => {
      // Add a spade to the trick
      gameState.currentTrick.cards = [
        {
          card: kingOfSpades,
          playerId: "player2",
          playerName: "Player 2",
          playOrder: 0,
        },
      ];

      // Wizard should always be playable
      const wizardValidation = TrickManager.validateCardPlay(
        wizard1,
        player,
        gameState
      );
      expect(wizardValidation.isValid).toBe(true);
    });
  });

  describe("playCard", () => {
    let gameState: WizardGameState;
    let player: WizardPlayer;

    beforeEach(() => {
      gameState = createTestGameState(4, 2);
      player = gameState.players[0];
      player.hand = [aceOfSpades, queenOfHearts];
    });

    it("should successfully play a card", () => {
      const result = TrickManager.playCard(aceOfSpades, player, gameState);

      expect(result.playedCard.card).toBe(aceOfSpades);
      expect(result.playedCard.playerId).toBe(player.id);
      expect(result.playedCard.playOrder).toBe(0);
      expect(result.trickComplete).toBe(false);

      // Card should be removed from hand
      expect(result.updatedGameState.players[0].hand).toHaveLength(1);
      expect(result.updatedGameState.players[0].hand[0]).toBe(queenOfHearts);

      // Card should be added to trick
      expect(result.updatedGameState.currentTrick.cards).toHaveLength(1);
      expect(result.updatedGameState.currentTrick.cards[0].card).toBe(
        aceOfSpades
      );
    });

    it("should advance to next player", () => {
      const result = TrickManager.playCard(aceOfSpades, player, gameState);
      expect(result.updatedGameState.currentPlayerIndex).toBe(1);
    });

    it("should detect trick completion", () => {
      // Fill trick with 3 cards already
      gameState.currentTrick.cards = [
        {
          card: kingOfSpades,
          playerId: "player2",
          playerName: "Player 2",
          playOrder: 0,
        },
        {
          card: queenOfHearts,
          playerId: "player3",
          playerName: "Player 3",
          playOrder: 1,
        },
        {
          card: jackOfHearts,
          playerId: "player4",
          playerName: "Player 4",
          playOrder: 2,
        },
      ];
      gameState.currentPlayerIndex = 0;

      const result = TrickManager.playCard(aceOfSpades, player, gameState);
      expect(result.trickComplete).toBe(true);
    });

    it("should throw error for invalid play", () => {
      const cardNotInHand = WizardDeck.createRegularCard(Suit.DIAMONDS, 9);
      expect(() =>
        TrickManager.playCard(cardNotInHand, player, gameState)
      ).toThrow("Card not in hand");
    });
  });

  describe("completeTrick", () => {
    let gameState: WizardGameState;

    beforeEach(() => {
      gameState = createTestGameState(4, 2);
      // Set up a complete trick
      gameState.currentTrick.cards = [
        {
          card: kingOfSpades,
          playerId: "player1",
          playerName: "Player 1",
          playOrder: 0,
        },
        {
          card: queenOfHearts,
          playerId: "player2",
          playerName: "Player 2",
          playOrder: 1,
        },
        {
          card: aceOfSpades,
          playerId: "player3",
          playerName: "Player 3",
          playOrder: 2,
        },
        {
          card: jackOfHearts,
          playerId: "player4",
          playerName: "Player 4",
          playOrder: 3,
        },
      ];
    });

    it("should complete trick and determine winner", () => {
      const result = TrickManager.completeTrick(gameState);

      expect(result.winner.playerId).toBe("player3"); // Ace of spades wins
      expect(result.updatedGameState.currentTrick.isComplete).toBe(true);
      expect(result.updatedGameState.currentTrick.winnerId).toBe("player3");
    });

    it("should update winner's trick count", () => {
      const result = TrickManager.completeTrick(gameState);

      const winner = result.updatedGameState.players.find(
        (p) => p.id === "player3"
      );
      expect(winner?.tricksWon).toBe(1);
    });

    it("should move trick to history", () => {
      const result = TrickManager.completeTrick(gameState);

      expect(result.updatedGameState.completedTricks).toHaveLength(1);
      expect(result.updatedGameState.completedTricks[0].winnerId).toBe(
        "player3"
      );
    });

    it("should start new trick with winner leading", () => {
      // Add cards to hands so round isn't complete
      gameState.players.forEach((player) => {
        player.hand = [WizardDeck.createRegularCard(Suit.CLUBS, 2)];
      });

      const result = TrickManager.completeTrick(gameState);

      expect(result.roundComplete).toBe(false);
      expect(result.updatedGameState.currentPlayerIndex).toBe(2); // Player 3 (winner) leads
      expect(result.updatedGameState.currentTrick.cards).toHaveLength(0);
    });

    it("should detect round completion", () => {
      // Empty all hands
      gameState.players.forEach((player) => {
        player.hand = [];
      });

      const result = TrickManager.completeTrick(gameState);
      expect(result.roundComplete).toBe(true);
    });

    it("should throw error for incomplete trick", () => {
      gameState.currentTrick.cards = [
        {
          card: kingOfSpades,
          playerId: "player1",
          playerName: "Player 1",
          playOrder: 0,
        },
      ];

      expect(() => TrickManager.completeTrick(gameState)).toThrow(
        "Trick is not complete"
      );
    });
  });

  describe("utility methods", () => {
    let gameState: WizardGameState;

    beforeEach(() => {
      gameState = createTestGameState(4, 2);
      gameState.players[0].hand = [aceOfSpades, queenOfHearts, wizard1];
    });

    describe("getLegalCards", () => {
      it("should return all cards when no lead suit", () => {
        const legalCards = TrickManager.getLegalCards(
          gameState.players[0],
          gameState
        );
        expect(legalCards).toHaveLength(3);
      });

      it("should return only suit cards when must follow suit", () => {
        gameState.currentTrick.cards = [
          {
            card: kingOfSpades,
            playerId: "player2",
            playerName: "Player 2",
            playOrder: 0,
          },
        ];

        const legalCards = TrickManager.getLegalCards(
          gameState.players[0],
          gameState
        );
        expect(legalCards).toHaveLength(2); // Ace of spades + Wizard
        expect(legalCards).toContain(aceOfSpades);
        expect(legalCards).toContain(wizard1);
      });

      it("should return empty array when not player's turn", () => {
        gameState.currentPlayerIndex = 1;
        const legalCards = TrickManager.getLegalCards(
          gameState.players[0],
          gameState
        );
        expect(legalCards).toHaveLength(0);
      });
    });

    describe("getTrickStatus", () => {
      it("should return correct trick status", () => {
        gameState.currentTrick.cards = [
          {
            card: kingOfSpades,
            playerId: "player1",
            playerName: "Player 1",
            playOrder: 0,
          },
        ];

        const status = TrickManager.getTrickStatus(gameState);

        expect(status.cardsPlayed).toBe(1);
        expect(status.cardsRemaining).toBe(3);
        expect(status.currentWinner?.playerId).toBe("player1");
        expect(status.leadSuit).toBe(Suit.SPADES);
        expect(status.isComplete).toBe(false);
      });
    });

    describe("getRoundProgress", () => {
      it("should return correct round progress", () => {
        gameState.completedTricks = [
          { id: "trick1", cards: [], isComplete: true, winnerId: "player1" },
        ];
        gameState.players.forEach((player) => {
          player.hand = [aceOfSpades]; // 1 card left
        });

        const progress = TrickManager.getRoundProgress(gameState);

        expect(progress.tricksCompleted).toBe(1);
        expect(progress.cardsInHand).toBe(1);
        expect(progress.tricksRemaining).toBe(1);
        expect(progress.roundComplete).toBe(false);
      });
    });

    describe("getPlayerTrickStats", () => {
      it("should return correct player statistics", () => {
        gameState.players[0].currentBid = 2;
        gameState.players[0].tricksWon = 1;
        gameState.players[0].hand = [aceOfSpades];

        const stats = TrickManager.getPlayerTrickStats(gameState);

        expect(stats[0].bid).toBe(2);
        expect(stats[0].tricksWon).toBe(1);
        expect(stats[0].tricksNeeded).toBe(1);
        expect(stats[0].onTrack).toBe(true); // 1 trick needed, 1 card left
      });
    });
  });

  describe("validateTrickTakingPhase", () => {
    let gameState: WizardGameState;

    beforeEach(() => {
      gameState = createTestGameState(4, 2);
    });

    it("should validate correct trick-taking phase", () => {
      // Set up proper card distribution for round 2 (2 cards per player = 8 total)
      gameState.players.forEach((player) => {
        player.hand = [aceOfSpades, queenOfHearts]; // 2 cards each
      });

      const validation = TrickManager.validateTrickTakingPhase(gameState);
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it("should detect invalid phase", () => {
      gameState.phase = GamePhase.BIDDING;
      const validation = TrickManager.validateTrickTakingPhase(gameState);
      expect(validation.isValid).toBe(false);
      expect(validation.errors[0]).toContain("Invalid phase for trick-taking");
    });

    it("should detect card count mismatch", () => {
      // Set up inconsistent card counts
      gameState.players.forEach((player) => {
        player.hand = [aceOfSpades, queenOfHearts]; // 2 cards each = 8 total
      });
      // But round is 2, so should be 2 * 4 = 8 cards total, which matches
      // Let's create a mismatch by adding extra cards to tricks
      gameState.completedTricks = [
        {
          id: "trick1",
          cards: [
            {
              card: kingOfSpades,
              playerId: "player1",
              playerName: "Player 1",
              playOrder: 0,
            },
            {
              card: queenOfHearts,
              playerId: "player2",
              playerName: "Player 2",
              playOrder: 1,
            },
            {
              card: jackOfHearts,
              playerId: "player3",
              playerName: "Player 3",
              playOrder: 2,
            },
            {
              card: tenOfClubs,
              playerId: "player4",
              playerName: "Player 4",
              playOrder: 3,
            },
            // Extra card that shouldn't be here
            {
              card: wizard1,
              playerId: "player1",
              playerName: "Player 1",
              playOrder: 4,
            },
          ],
          isComplete: true,
          winnerId: "player1",
        },
      ];

      const validation = TrickManager.validateTrickTakingPhase(gameState);
      expect(validation.isValid).toBe(false);
      expect(
        validation.errors.some((e) => e.includes("Card count mismatch"))
      ).toBe(true);
    });
  });

  describe("helper methods", () => {
    let gameState: WizardGameState;

    beforeEach(() => {
      gameState = createTestGameState(4, 2);
    });

    describe("getNextPlayer", () => {
      it("should return current player when in playing phase", () => {
        const nextPlayer = TrickManager.getNextPlayer(gameState);
        expect(nextPlayer?.id).toBe("player1");
      });

      it("should return null when not in playing phase", () => {
        gameState.phase = GamePhase.BIDDING;
        const nextPlayer = TrickManager.getNextPlayer(gameState);
        expect(nextPlayer).toBeNull();
      });

      it("should return null when trick is complete", () => {
        gameState.currentTrick.cards = [
          {
            card: kingOfSpades,
            playerId: "player1",
            playerName: "Player 1",
            playOrder: 0,
          },
          {
            card: queenOfHearts,
            playerId: "player2",
            playerName: "Player 2",
            playOrder: 1,
          },
          {
            card: jackOfHearts,
            playerId: "player3",
            playerName: "Player 3",
            playOrder: 2,
          },
          {
            card: tenOfClubs,
            playerId: "player4",
            playerName: "Player 4",
            playOrder: 3,
          },
        ];

        const nextPlayer = TrickManager.getNextPlayer(gameState);
        expect(nextPlayer).toBeNull();
      });
    });

    describe("canPlayerPlay", () => {
      it("should return true when player can play", () => {
        gameState.players[0].hand = [aceOfSpades];
        const canPlay = TrickManager.canPlayerPlay(
          gameState.players[0],
          gameState
        );
        expect(canPlay).toBe(true);
      });

      it("should return false when not player's turn", () => {
        gameState.currentPlayerIndex = 1;
        const canPlay = TrickManager.canPlayerPlay(
          gameState.players[0],
          gameState
        );
        expect(canPlay).toBe(false);
      });
    });

    describe("getCurrentTrickSummary", () => {
      it("should return comprehensive trick summary", () => {
        gameState.currentTrick.cards = [
          {
            card: kingOfSpades,
            playerId: "player1",
            playerName: "Player 1",
            playOrder: 0,
          },
        ];
        gameState.currentPlayerIndex = 1;

        const summary = TrickManager.getCurrentTrickSummary(gameState);

        expect(summary.cards).toHaveLength(1);
        expect(summary.leadSuit).toBe(Suit.SPADES);
        expect(summary.currentWinner?.playerId).toBe("player1");
        expect(summary.cardsRemaining).toBe(3);
        expect(summary.nextPlayer).toBe("Player 2");
      });
    });
  });
});
