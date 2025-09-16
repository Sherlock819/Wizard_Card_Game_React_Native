import {
  WizardCard,
  WizardPlayer,
  WizardGameState,
  Trick,
  PlayedCard,
  Suit,
  GamePhase,
} from "@/types";
import { TrickSystem } from "./TrickSystem";

export class TrickManager {
  // Validate that a card can be played by a player
  public static validateCardPlay(
    card: WizardCard,
    player: WizardPlayer,
    gameState: WizardGameState
  ): { isValid: boolean; reason?: string } {
    // Check if it's the playing phase
    if (gameState.phase !== GamePhase.PLAYING) {
      return { isValid: false, reason: "Not in playing phase" };
    }

    // Check if it's the player's turn
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (currentPlayer.id !== player.id) {
      return { isValid: false, reason: "Not your turn to play" };
    }

    // Check if card is in player's hand
    if (!this.hasCardInHand(card.id, player.hand)) {
      return { isValid: false, reason: "Card not in hand" };
    }

    // Check if play follows Wizard rules
    if (!TrickSystem.isValidPlay(card, player.hand, gameState.currentTrick)) {
      const leadSuit = TrickSystem.getLeadSuit(gameState.currentTrick.cards);
      if (leadSuit && card.suit !== leadSuit && card.type === "regular") {
        const hasLeadSuit = player.hand.some(
          (c) => c.type === "regular" && c.suit === leadSuit
        );
        if (hasLeadSuit) {
          return { isValid: false, reason: `Must follow suit (${leadSuit})` };
        }
      }
      return { isValid: false, reason: "Invalid card play" };
    }

    return { isValid: true };
  }

  // Execute a card play
  public static playCard(
    card: WizardCard,
    player: WizardPlayer,
    gameState: WizardGameState
  ): {
    updatedGameState: WizardGameState;
    playedCard: PlayedCard;
    trickComplete: boolean;
  } {
    // Validate the play
    const validation = this.validateCardPlay(card, player, gameState);
    if (!validation.isValid) {
      throw new Error(validation.reason || "Invalid card play");
    }

    // Create the played card record
    const playedCard: PlayedCard = {
      card,
      playerId: player.id,
      playerName: player.name,
      playOrder: gameState.currentTrick.cards.length,
    };

    // Create updated game state
    const updatedGameState = { ...gameState };

    // Remove card from player's hand
    const playerIndex = updatedGameState.players.findIndex(
      (p) => p.id === player.id
    );
    updatedGameState.players[playerIndex] = {
      ...updatedGameState.players[playerIndex],
      hand: updatedGameState.players[playerIndex].hand.filter(
        (c) => c.id !== card.id
      ),
    };

    // Add card to current trick
    updatedGameState.currentTrick = {
      ...updatedGameState.currentTrick,
      cards: [...updatedGameState.currentTrick.cards, playedCard],
    };

    // Check if trick is complete
    const trickComplete =
      updatedGameState.currentTrick.cards.length ===
      updatedGameState.players.length;

    if (!trickComplete) {
      // Move to next player
      updatedGameState.currentPlayerIndex =
        (updatedGameState.currentPlayerIndex + 1) %
        updatedGameState.players.length;
    }

    return {
      updatedGameState,
      playedCard,
      trickComplete,
    };
  }

  // Complete a trick and determine winner
  public static completeTrick(gameState: WizardGameState): {
    updatedGameState: WizardGameState;
    winner: PlayedCard;
    roundComplete: boolean;
  } {
    if (gameState.currentTrick.cards.length !== gameState.players.length) {
      throw new Error("Trick is not complete");
    }

    // Determine winner
    const winner = TrickSystem.determineWinner(
      gameState.currentTrick.cards,
      gameState.trumpSuit
    );

    // Create updated game state
    const updatedGameState = { ...gameState };

    // Mark trick as complete and set winner
    updatedGameState.currentTrick = {
      ...updatedGameState.currentTrick,
      isComplete: true,
      winnerId: winner.playerId,
    };

    // Update winner's trick count
    const winnerIndex = updatedGameState.players.findIndex(
      (p) => p.id === winner.playerId
    );
    updatedGameState.players[winnerIndex] = {
      ...updatedGameState.players[winnerIndex],
      tricksWon: updatedGameState.players[winnerIndex].tricksWon + 1,
    };

    // Move completed trick to history
    updatedGameState.completedTricks = [
      ...updatedGameState.completedTricks,
      updatedGameState.currentTrick,
    ];

    // Check if round is complete (all cards played)
    const roundComplete = updatedGameState.players[0].hand.length === 0;

    if (!roundComplete) {
      // Start new trick with winner leading
      updatedGameState.currentTrick = this.createNewTrick();
      updatedGameState.currentPlayerIndex = winnerIndex;
    }

    return {
      updatedGameState,
      winner,
      roundComplete,
    };
  }

  // Get legal cards that can be played
  public static getLegalCards(
    player: WizardPlayer,
    gameState: WizardGameState
  ): WizardCard[] {
    if (gameState.phase !== GamePhase.PLAYING) {
      return [];
    }

    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (currentPlayer.id !== player.id) {
      return [];
    }

    return TrickSystem.getPlayableCards(player.hand, gameState.currentTrick);
  }

  // Get current trick status
  public static getTrickStatus(gameState: WizardGameState): {
    cardsPlayed: number;
    cardsRemaining: number;
    currentWinner?: PlayedCard;
    leadSuit?: Suit;
    trumpSuit?: Suit;
    isComplete: boolean;
  } {
    const cardsPlayed = gameState.currentTrick.cards.length;
    const cardsRemaining = gameState.players.length - cardsPlayed;
    const currentWinner = TrickSystem.getCurrentWinner(
      gameState.currentTrick.cards,
      gameState.trumpSuit
    );
    const leadSuit = TrickSystem.getLeadSuit(gameState.currentTrick.cards);

    return {
      cardsPlayed,
      cardsRemaining,
      currentWinner: currentWinner || undefined,
      leadSuit,
      trumpSuit: gameState.trumpSuit,
      isComplete: gameState.currentTrick.isComplete,
    };
  }

  // Get trick history summary
  public static getTrickHistory(gameState: WizardGameState): Array<{
    trickNumber: number;
    winner: string;
    winnerName: string;
    cards: PlayedCard[];
    leadSuit?: Suit;
    trumpSuit?: Suit;
  }> {
    return gameState.completedTricks.map((trick, index) => {
      const winner = trick.winnerId || "";
      const winnerPlayer = gameState.players.find((p) => p.id === winner);
      const leadSuit = TrickSystem.getLeadSuit(trick.cards);

      return {
        trickNumber: index + 1,
        winner,
        winnerName: winnerPlayer?.name || "Unknown",
        cards: trick.cards,
        leadSuit,
        trumpSuit: gameState.trumpSuit,
      };
    });
  }

  // Get round progress
  public static getRoundProgress(gameState: WizardGameState): {
    tricksCompleted: number;
    tricksRemaining: number;
    cardsInHand: number;
    currentTrickCards: number;
    roundComplete: boolean;
  } {
    const tricksCompleted = gameState.completedTricks.length;
    const cardsInHand = gameState.players[0]?.hand.length || 0;
    const tricksRemaining =
      cardsInHand + (gameState.currentTrick.cards.length > 0 ? 1 : 0);
    const currentTrickCards = gameState.currentTrick.cards.length;
    const roundComplete =
      cardsInHand === 0 && gameState.currentTrick.isComplete;

    return {
      tricksCompleted,
      tricksRemaining,
      cardsInHand,
      currentTrickCards,
      roundComplete,
    };
  }

  // Get player trick statistics
  public static getPlayerTrickStats(gameState: WizardGameState): Array<{
    playerId: string;
    playerName: string;
    tricksWon: number;
    bid: number;
    tricksNeeded: number;
    onTrack: boolean;
  }> {
    return gameState.players.map((player) => {
      const bid = player.currentBid || 0;
      const tricksWon = player.tricksWon;
      const tricksNeeded = Math.max(0, bid - tricksWon);
      const cardsRemaining = player.hand.length;
      const onTrack = tricksNeeded <= cardsRemaining;

      return {
        playerId: player.id,
        playerName: player.name,
        tricksWon,
        bid,
        tricksNeeded,
        onTrack,
      };
    });
  }

  // Validate complete trick-taking phase
  public static validateTrickTakingPhase(gameState: WizardGameState): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Check if in correct phase
    if (
      gameState.phase !== GamePhase.PLAYING &&
      gameState.phase !== GamePhase.ROUND_END
    ) {
      errors.push(`Invalid phase for trick-taking: ${gameState.phase}`);
    }

    // Check current trick validity
    if (gameState.currentTrick.cards.length > 0) {
      const trickValidation = TrickSystem.validateTrick(
        gameState.currentTrick.cards,
        gameState.trumpSuit
      );
      if (!trickValidation.isValid) {
        errors.push(
          ...trickValidation.errors.map((e) => `Current trick: ${e}`)
        );
      }
    }

    // Check completed tricks
    gameState.completedTricks.forEach((trick, index) => {
      const trickValidation = TrickSystem.validateTrick(
        trick.cards,
        gameState.trumpSuit
      );
      if (!trickValidation.isValid) {
        errors.push(
          ...trickValidation.errors.map((e) => `Trick ${index + 1}: ${e}`)
        );
      }

      if (!trick.winnerId) {
        errors.push(`Trick ${index + 1}: No winner recorded`);
      }
    });

    // Check player hand consistency
    const totalCardsInHands = gameState.players.reduce(
      (sum, player) => sum + player.hand.length,
      0
    );
    const totalCardsInTricks = gameState.completedTricks.reduce(
      (sum, trick) => sum + trick.cards.length,
      0
    );
    const totalCardsInCurrentTrick = gameState.currentTrick.cards.length;
    const expectedTotalCards = gameState.round * gameState.players.length;

    if (
      totalCardsInHands + totalCardsInTricks + totalCardsInCurrentTrick !==
      expectedTotalCards
    ) {
      errors.push("Card count mismatch between hands and tricks");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Helper methods
  private static hasCardInHand(cardId: string, hand: WizardCard[]): boolean {
    return hand.some((card) => card.id === cardId);
  }

  private static createNewTrick(): Trick {
    return {
      id: `trick_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      cards: [],
      isComplete: false,
    };
  }

  // Get next player to play
  public static getNextPlayer(gameState: WizardGameState): WizardPlayer | null {
    if (gameState.phase !== GamePhase.PLAYING) {
      return null;
    }

    if (gameState.currentTrick.cards.length >= gameState.players.length) {
      return null; // Trick is complete
    }

    return gameState.players[gameState.currentPlayerIndex];
  }

  // Check if player can play any card
  public static canPlayerPlay(
    player: WizardPlayer,
    gameState: WizardGameState
  ): boolean {
    const legalCards = this.getLegalCards(player, gameState);
    return legalCards.length > 0;
  }

  // Get trick summary for display
  public static getCurrentTrickSummary(gameState: WizardGameState): {
    cards: PlayedCard[];
    leadSuit?: Suit;
    trumpSuit?: Suit;
    currentWinner?: {
      playerId: string;
      playerName: string;
      card: WizardCard;
    };
    cardsRemaining: number;
    nextPlayer?: string;
  } {
    const cards = gameState.currentTrick.cards;
    const leadSuit = TrickSystem.getLeadSuit(cards);
    const currentWinner = TrickSystem.getCurrentWinner(
      cards,
      gameState.trumpSuit
    );
    const cardsRemaining = gameState.players.length - cards.length;
    const nextPlayer =
      cardsRemaining > 0
        ? gameState.players[gameState.currentPlayerIndex].name
        : undefined;

    return {
      cards,
      leadSuit,
      trumpSuit: gameState.trumpSuit,
      currentWinner: currentWinner
        ? {
            playerId: currentWinner.playerId,
            playerName: currentWinner.playerName,
            card: currentWinner.card,
          }
        : undefined,
      cardsRemaining,
      nextPlayer,
    };
  }
}
