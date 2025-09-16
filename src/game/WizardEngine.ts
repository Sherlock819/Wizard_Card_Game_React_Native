import {
  WizardGameState,
  WizardPlayer,
  WizardCard,
  GamePhase,
  Trick,
  Bid,
  RoundResult,
  Suit,
  WIZARD_GAME_RULES,
} from "@/types";
import { WizardDeck } from "./WizardDeck";
import { TrickSystem } from "./TrickSystem";
import { BiddingSystem } from "./BiddingSystem";
import { TrickManager } from "./TrickManager";
import { WizardScoring } from "./WizardScoring";

export class WizardEngine {
  private gameState: WizardGameState;

  constructor(players: WizardPlayer[]) {
    this.validatePlayerCount(players.length);

    // Calculate maximum rounds based on player count
    const maxRounds = this.calculateMaxRounds(players.length);

    this.gameState = {
      id: this.generateGameId(),
      players: this.initializePlayers(players),
      currentPlayerIndex: 0,
      dealerIndex: 0,
      round: 0, // Start at 0, will be incremented to 1 when first round starts
      maxRounds,
      phase: GamePhase.SETUP,
      currentTrick: this.createEmptyTrick(),
      completedTricks: [],
      bids: [],
      roundResults: [],
      deck: [],
      isGameActive: true,
    };
  }

  // Initialize a new game
  public initializeGame(): void {
    if (this.gameState.phase !== GamePhase.SETUP) {
      throw new Error("Game already initialized");
    }

    this.gameState.phase = GamePhase.DEALING;
    this.startNextRound();
  }

  public getGameState(): WizardGameState {
    return { ...this.gameState };
  }

  public startRound(): void {
    if (this.gameState.phase !== GamePhase.DEALING) {
      throw new Error(`Cannot start round in phase: ${this.gameState.phase}`);
    }

    // Validate round number
    if (
      this.gameState.round <= 0 ||
      this.gameState.round > this.gameState.maxRounds
    ) {
      throw new Error(`Invalid round number: ${this.gameState.round}`);
    }

    // Reset for new round
    this.prepareNewRound();

    // Deal cards for this round
    this.dealCards();

    // Determine trump suit
    this.determineTrumpSuit();

    // Move to bidding phase
    this.gameState.phase = GamePhase.BIDDING;
    this.gameState.currentPlayerIndex =
      (this.gameState.dealerIndex + 1) % this.gameState.players.length;
  }

  private prepareNewRound(): void {
    // Create fresh shuffled deck
    this.gameState.deck = WizardDeck.createShuffledDeck();

    // Reset trick state
    this.gameState.currentTrick = this.createEmptyTrick();
    this.gameState.completedTricks = [];
    this.gameState.bids = [];

    // Clear trump information
    this.gameState.trumpSuit = undefined;
    this.gameState.trumpCard = undefined;

    // Reset player round state
    this.gameState.players.forEach((player: WizardPlayer) => {
      player.hand = [];
      player.tricksWon = 0;
      player.currentBid = undefined;
      player.roundScore = 0;
    });
  }

  public makeBid(playerId: string, bidAmount: number): void {
    if (this.gameState.phase !== GamePhase.BIDDING) {
      throw new Error("Not in bidding phase");
    }

    const currentPlayer = this.getCurrentPlayer();
    if (currentPlayer.id !== playerId) {
      throw new Error("Not your turn to bid");
    }

    // Validate the bid using BiddingSystem
    const validation = BiddingSystem.validateBid(
      bidAmount,
      currentPlayer,
      this.gameState
    );
    if (!validation.isValid) {
      throw new Error(validation.reason || "Invalid bid amount");
    }

    // Record the bid
    const bid = BiddingSystem.createBid(
      playerId,
      currentPlayer.name,
      bidAmount,
      true
    );
    this.gameState.bids.push(bid);
    currentPlayer.currentBid = bidAmount;

    // Move to next player or start playing phase
    if (BiddingSystem.isBiddingComplete(this.gameState)) {
      this.gameState.phase = GamePhase.PLAYING;
      this.gameState.currentPlayerIndex =
        (this.gameState.dealerIndex + 1) % this.gameState.players.length;
    } else {
      this.gameState.currentPlayerIndex =
        (this.gameState.currentPlayerIndex + 1) % this.gameState.players.length;
    }
  }

  public playCard(playerId: string, cardId: string): void {
    // Check if in playing phase first
    if (this.gameState.phase !== GamePhase.PLAYING) {
      throw new Error("Not in playing phase");
    }

    const currentPlayer = this.getCurrentPlayer();
    const card = currentPlayer.hand.find((c) => c.id === cardId);

    if (!card) {
      throw new Error("Card not in hand");
    }

    // Use TrickManager to play the card
    const playResult = TrickManager.playCard(
      card,
      currentPlayer,
      this.gameState
    );

    // Update game state
    this.gameState = playResult.updatedGameState;

    // Complete trick if necessary
    if (playResult.trickComplete) {
      this.completeTrick();
    }
  }

  public getCurrentPlayer(): WizardPlayer {
    return this.gameState.players[this.gameState.currentPlayerIndex];
  }

  public isGameOver(): boolean {
    return this.gameState.phase === GamePhase.GAME_END;
  }

  public getWinner(): WizardPlayer | null {
    if (!this.isGameOver()) return null;

    const maxScore = Math.max(
      ...this.gameState.players.map((p) => p.totalScore)
    );
    return (
      this.gameState.players.find((p) => p.totalScore === maxScore) || null
    );
  }

  private dealCards(): void {
    const cardsPerPlayer = this.gameState.round;
    const totalCardsNeeded = cardsPerPlayer * this.gameState.players.length;

    // Validate we have enough cards
    if (totalCardsNeeded > this.gameState.deck.length) {
      throw new Error(
        `Not enough cards to deal: need ${totalCardsNeeded}, have ${this.gameState.deck.length}`
      );
    }

    // Use WizardDeck's dealing method for proper distribution
    const dealResult = WizardDeck.dealCards(
      this.gameState.deck,
      this.gameState.players.length,
      cardsPerPlayer
    );

    // Assign hands to players
    dealResult.hands.forEach((hand, index) => {
      this.gameState.players[index].hand = WizardDeck.sortCards(hand);
    });

    // Update deck state
    this.gameState.deck = dealResult.remainingDeck;
    this.gameState.trumpCard = dealResult.trumpCard;
  }

  private determineTrumpSuit(): void {
    if (!this.gameState.trumpCard) {
      // No trump card revealed (shouldn't happen in normal play)
      this.gameState.trumpSuit = undefined;
      return;
    }

    const trumpCard = this.gameState.trumpCard;

    switch (trumpCard.type) {
      case "regular":
        // Regular card determines trump suit
        this.gameState.trumpSuit = trumpCard.suit;
        break;

      case "wizard":
        // Wizard revealed - dealer chooses trump suit
        // For now, set to undefined (will be handled by UI/AI)
        this.gameState.trumpSuit = undefined;
        this.gameState.phase = GamePhase.TRUMP_REVEAL;
        break;

      case "jester":
        // Jester revealed - no trump suit this round
        this.gameState.trumpSuit = undefined;
        break;
    }
  }

  // Allow dealer to choose trump suit when Wizard is revealed
  public chooseTrumpSuit(suit: Suit): void {
    if (this.gameState.phase !== GamePhase.TRUMP_REVEAL) {
      throw new Error("Cannot choose trump suit in current phase");
    }

    if (
      !this.gameState.trumpCard ||
      this.gameState.trumpCard.type !== "wizard"
    ) {
      throw new Error("Can only choose trump suit when Wizard is revealed");
    }

    const currentPlayer = this.getCurrentPlayer();
    if (
      currentPlayer.id !== this.gameState.players[this.gameState.dealerIndex].id
    ) {
      throw new Error("Only dealer can choose trump suit");
    }

    this.gameState.trumpSuit = suit;
    this.gameState.phase = GamePhase.BIDDING;
    this.gameState.currentPlayerIndex =
      (this.gameState.dealerIndex + 1) % this.gameState.players.length;
  }

  private completeTrick(): void {
    // Use TrickManager to complete the trick
    const trickResult = TrickManager.completeTrick(this.gameState);

    // Update game state
    this.gameState = trickResult.updatedGameState;

    // Check if round is complete
    if (trickResult.roundComplete) {
      this.endRound();
    }
  }

  private endRound(): void {
    // Calculate scores using WizardScoring
    const calculations = WizardScoring.calculateRoundScores(
      this.gameState.players,
      this.gameState.bids
    );

    // Apply scores and get round result
    const roundResult = WizardScoring.applyRoundScores(
      this.gameState,
      calculations
    );

    this.gameState.roundResults.push(roundResult);
    this.gameState.phase = GamePhase.ROUND_END;

    // Check if game is over
    if (roundResult.gameComplete) {
      this.gameState.phase = GamePhase.GAME_END;
      this.gameState.winner = this.getWinner() || undefined;
    }
  }

  public startNextRound(): void {
    // Allow starting next round from SETUP, ROUND_END, or DEALING phases
    if (
      this.gameState.phase !== GamePhase.SETUP &&
      this.gameState.phase !== GamePhase.ROUND_END &&
      this.gameState.phase !== GamePhase.DEALING
    ) {
      throw new Error(
        `Cannot start next round in phase: ${this.gameState.phase}`
      );
    }

    // Check if game should end
    if (this.gameState.round >= this.gameState.maxRounds) {
      throw new Error("Game has reached maximum rounds");
    }

    // Advance to next round
    this.gameState.round++;

    // Rotate dealer (except for first round)
    if (this.gameState.round > 1) {
      this.gameState.dealerIndex =
        (this.gameState.dealerIndex + 1) % this.gameState.players.length;
    }

    // Set phase and start round
    this.gameState.phase = GamePhase.DEALING;
    this.startRound();
  }

  // Get game statistics
  public getGameStats(): {
    currentRound: number;
    maxRounds: number;
    cardsPerPlayer: number;
    tricksRemaining: number;
    completedTricks: number;
    playersRemaining: number;
  } {
    return {
      currentRound: this.gameState.round,
      maxRounds: this.gameState.maxRounds,
      cardsPerPlayer: this.gameState.round,
      tricksRemaining: this.gameState.players[0]?.hand.length || 0,
      completedTricks: this.gameState.completedTricks.length,
      playersRemaining: this.gameState.players.filter((p) => !p.isAI).length,
    };
  }

  // Get current round information
  public getCurrentRoundInfo(): {
    round: number;
    cardsDealt: number;
    trumpSuit?: string;
    trumpCard?: WizardCard;
    dealerName: string;
    phase: GamePhase;
  } {
    return {
      round: this.gameState.round,
      cardsDealt: this.gameState.round,
      trumpSuit: this.gameState.trumpSuit,
      trumpCard: this.gameState.trumpCard,
      dealerName: this.gameState.players[this.gameState.dealerIndex].name,
      phase: this.gameState.phase,
    };
  }

  // Get bidding information
  public getBiddingInfo(): {
    bidsRemaining: number;
    totalBids: number;
    availableTricks: number;
    isDealer: boolean;
    dealerRestriction: boolean;
    validBidOptions: number[];
    biddingStats: ReturnType<typeof BiddingSystem.getBiddingStats>;
  } {
    const currentPlayer = this.getCurrentPlayer();
    const stats = BiddingSystem.getBiddingStats(this.gameState);
    const validBidOptions = BiddingSystem.getValidBidOptions(
      currentPlayer,
      this.gameState
    );
    const isDealer = BiddingSystem.isDealer(currentPlayer.id, this.gameState);

    return {
      bidsRemaining: stats.bidsRemaining,
      totalBids: stats.totalBids,
      availableTricks: stats.availableTricks,
      isDealer,
      dealerRestriction: stats.dealerRestriction,
      validBidOptions,
      biddingStats: stats,
    };
  }

  // Get comprehensive bidding summary
  public getBiddingSummary(): ReturnType<
    typeof BiddingSystem.getBiddingSummary
  > {
    return BiddingSystem.getBiddingSummary(this.gameState);
  }

  // Get bidding order for display
  public getBiddingOrder(): WizardPlayer[] {
    return BiddingSystem.getBiddingOrder(this.gameState);
  }

  // Get valid bid options for current player
  public getValidBidOptions(): number[] {
    const currentPlayer = this.getCurrentPlayer();
    return BiddingSystem.getValidBidOptions(currentPlayer, this.gameState);
  }

  // Check if current player is dealer
  public isCurrentPlayerDealer(): boolean {
    const currentPlayer = this.getCurrentPlayer();
    return BiddingSystem.isDealer(currentPlayer.id, this.gameState);
  }

  // Get players who haven't bid yet
  public getPlayersWaitingToBid(): WizardPlayer[] {
    return BiddingSystem.getPlayersWaitingToBid(this.gameState);
  }

  // Analyze current bidding patterns
  public analyzeBiddingPattern(): ReturnType<
    typeof BiddingSystem.analyzeBiddingPattern
  > {
    return BiddingSystem.analyzeBiddingPattern(
      this.gameState.bids,
      this.gameState.round
    );
  }

  // Get legal cards for current player
  public getLegalCards(): WizardCard[] {
    const currentPlayer = this.getCurrentPlayer();
    return TrickManager.getLegalCards(currentPlayer, this.gameState);
  }

  // Get current trick status
  public getTrickStatus(): ReturnType<typeof TrickManager.getTrickStatus> {
    return TrickManager.getTrickStatus(this.gameState);
  }

  // Get trick history
  public getTrickHistory(): ReturnType<typeof TrickManager.getTrickHistory> {
    return TrickManager.getTrickHistory(this.gameState);
  }

  // Get round progress
  public getRoundProgress(): ReturnType<typeof TrickManager.getRoundProgress> {
    return TrickManager.getRoundProgress(this.gameState);
  }

  // Get player trick statistics
  public getPlayerTrickStats(): ReturnType<
    typeof TrickManager.getPlayerTrickStats
  > {
    return TrickManager.getPlayerTrickStats(this.gameState);
  }

  // Get current trick summary
  public getCurrentTrickSummary(): ReturnType<
    typeof TrickManager.getCurrentTrickSummary
  > {
    return TrickManager.getCurrentTrickSummary(this.gameState);
  }

  // Check if current player can play
  public canCurrentPlayerPlay(): boolean {
    const currentPlayer = this.getCurrentPlayer();
    return TrickManager.canPlayerPlay(currentPlayer, this.gameState);
  }

  // Validate card play without executing it
  public validateCardPlay(cardId: string): {
    isValid: boolean;
    reason?: string;
  } {
    const currentPlayer = this.getCurrentPlayer();
    const card = currentPlayer.hand.find((c) => c.id === cardId);

    if (!card) {
      return { isValid: false, reason: "Card not in hand" };
    }

    return TrickManager.validateCardPlay(card, currentPlayer, this.gameState);
  }

  // Validate game state
  public validateGameState(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check player count
    if (
      this.gameState.players.length < WIZARD_GAME_RULES.minPlayers ||
      this.gameState.players.length > WIZARD_GAME_RULES.maxPlayers
    ) {
      errors.push(`Invalid player count: ${this.gameState.players.length}`);
    }

    // Check round bounds
    if (
      this.gameState.round < 0 ||
      this.gameState.round > this.gameState.maxRounds
    ) {
      errors.push(`Invalid round: ${this.gameState.round}`);
    }

    // Check current player index
    if (
      this.gameState.currentPlayerIndex < 0 ||
      this.gameState.currentPlayerIndex >= this.gameState.players.length
    ) {
      errors.push(
        `Invalid current player index: ${this.gameState.currentPlayerIndex}`
      );
    }

    // Check dealer index
    if (
      this.gameState.dealerIndex < 0 ||
      this.gameState.dealerIndex >= this.gameState.players.length
    ) {
      errors.push(`Invalid dealer index: ${this.gameState.dealerIndex}`);
    }

    // Phase-specific validations
    switch (this.gameState.phase) {
      case GamePhase.BIDDING:
        if (this.gameState.bids.length > this.gameState.players.length) {
          errors.push("Too many bids recorded");
        }
        break;

      case GamePhase.PLAYING:
        if (this.gameState.bids.length !== this.gameState.players.length) {
          errors.push("Not all players have bid");
        }
        break;
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Reset game to initial state
  public resetGame(): void {
    this.gameState.round = 0;
    this.gameState.dealerIndex = 0;
    this.gameState.currentPlayerIndex = 0;
    this.gameState.phase = GamePhase.SETUP;
    this.gameState.currentTrick = this.createEmptyTrick();
    this.gameState.completedTricks = [];
    this.gameState.bids = [];
    this.gameState.roundResults = [];
    this.gameState.deck = [];
    this.gameState.trumpSuit = undefined;
    this.gameState.trumpCard = undefined;
    this.gameState.winner = undefined;
    this.gameState.isGameActive = true;

    // Reset all players
    this.gameState.players.forEach((player) => {
      player.hand = [];
      player.tricksWon = 0;
      player.currentBid = undefined;
      player.roundScore = 0;
      player.totalScore = 0;
      player.scoreHistory = [];
    });
  }

  private validatePlayerCount(count: number): void {
    if (
      count < WIZARD_GAME_RULES.minPlayers ||
      count > WIZARD_GAME_RULES.maxPlayers
    ) {
      throw new Error(
        `Wizard requires ${WIZARD_GAME_RULES.minPlayers}-${WIZARD_GAME_RULES.maxPlayers} players (got ${count})`
      );
    }
  }

  private calculateMaxRounds(playerCount: number): number {
    // Maximum rounds is limited by deck size (60 cards)
    // Each round deals (round number) cards to each player, plus 1 trump card
    // So round R needs (R * playerCount) + 1 cards
    let maxRounds = 1;
    while (maxRounds * playerCount + 1 <= 60) {
      maxRounds++;
    }
    return maxRounds - 1; // Last valid round
  }

  private initializePlayers(players: WizardPlayer[]): WizardPlayer[] {
    return players.map((player) => ({
      ...player,
      hand: [],
      tricksWon: 0,
      currentBid: undefined,
      roundScore: 0,
      totalScore: 0,
      scoreHistory: [],
    }));
  }

  private createEmptyTrick(): Trick {
    return {
      id: `trick_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      cards: [],
      isComplete: false,
    };
  }

  private generateGameId(): string {
    return `wizard_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}
