import { WizardPlayer, WizardGameState, RoundResult, PlayerBid } from "@/types";

export interface ScoreCalculation {
  playerId: string;
  playerName: string;
  bid: number;
  tricksWon: number;
  roundScore: number;
  totalScore: number;
  isExactBid: boolean;
  scoringDetails: string;
}

export interface GameWinner {
  playerId: string;
  playerName: string;
  finalScore: number;
  isWinner: boolean;
  margin?: number;
}

export class WizardScoring {
  // Base scoring constants
  private static readonly EXACT_BID_BASE_SCORE = 20;
  private static readonly EXACT_BID_TRICK_BONUS = 10;
  private static readonly MISSED_BID_PENALTY = -10;

  /**
   * Calculate round scores for all players
   */
  public static calculateRoundScores(
    players: WizardPlayer[],
    bids: PlayerBid[]
  ): ScoreCalculation[] {
    const calculations: ScoreCalculation[] = [];

    for (const player of players) {
      const bid = bids.find((b) => b.playerId === player.id);
      if (!bid) {
        throw new Error(`No bid found for player ${player.id}`);
      }

      const calculation = this.calculatePlayerScore(
        player,
        bid.amount,
        player.tricksWon
      );
      calculations.push(calculation);
    }

    return calculations;
  }

  /**
   * Calculate score for a single player
   */
  public static calculatePlayerScore(
    player: WizardPlayer,
    bid: number,
    tricksWon: number
  ): ScoreCalculation {
    const isExactBid = bid === tricksWon;
    let roundScore: number;
    let scoringDetails: string;

    if (isExactBid) {
      // Exact bid: 20 + 10 per trick taken
      roundScore =
        this.EXACT_BID_BASE_SCORE + tricksWon * this.EXACT_BID_TRICK_BONUS;
      scoringDetails = `Exact bid (${bid}): ${this.EXACT_BID_BASE_SCORE} + ${tricksWon} × ${this.EXACT_BID_TRICK_BONUS} = ${roundScore}`;
    } else {
      // Missed bid: -10 per trick difference
      const difference = Math.abs(bid - tricksWon);
      roundScore = difference * this.MISSED_BID_PENALTY;
      const direction = tricksWon > bid ? "over" : "under";
      scoringDetails = `Missed bid by ${difference} (${direction}): ${difference} × ${this.MISSED_BID_PENALTY} = ${roundScore}`;
    }

    return {
      playerId: player.id,
      playerName: player.name,
      bid,
      tricksWon,
      roundScore,
      totalScore: player.totalScore + roundScore,
      isExactBid,
      scoringDetails,
    };
  }

  /**
   * Apply round scores to players and create round result
   */
  public static applyRoundScores(
    gameState: WizardGameState,
    calculations: ScoreCalculation[]
  ): RoundResult {
    const roundResult: RoundResult = {
      round: gameState.round,
      playerScores: [],
      roundWinner: "",
      roundWinnerName: "",
      gameComplete: false,
    };

    let highestRoundScore = -Infinity;
    let roundWinner: ScoreCalculation | null = null;

    // Apply scores and find round winner
    for (const calc of calculations) {
      const playerIndex = gameState.players.findIndex(
        (p) => p.id === calc.playerId
      );
      if (playerIndex === -1) {
        throw new Error(`Player ${calc.playerId} not found`);
      }

      // Update player scores
      gameState.players[playerIndex].roundScore = calc.roundScore;
      gameState.players[playerIndex].totalScore = calc.totalScore;
      gameState.players[playerIndex].scoreHistory.push({
        round: gameState.round,
        bid: calc.bid,
        tricksWon: calc.tricksWon,
        roundScore: calc.roundScore,
        totalScore: calc.totalScore,
      });

      // Track round winner (highest round score)
      if (calc.roundScore > highestRoundScore) {
        highestRoundScore = calc.roundScore;
        roundWinner = calc;
      }

      // Add to round result
      roundResult.playerScores.push({
        playerId: calc.playerId,
        playerName: calc.playerName,
        bid: calc.bid,
        tricksWon: calc.tricksWon,
        roundScore: calc.roundScore,
        totalScore: calc.totalScore,
        isExactBid: calc.isExactBid,
      });
    }

    if (roundWinner) {
      roundResult.roundWinner = roundWinner.playerId;
      roundResult.roundWinnerName = roundWinner.playerName;
    }

    // Check if game is complete
    roundResult.gameComplete = gameState.round >= gameState.maxRounds;

    return roundResult;
  }

  /**
   * Determine game winner(s)
   */
  public static determineGameWinner(players: WizardPlayer[]): GameWinner[] {
    if (players.length === 0) {
      return [];
    }

    // Find highest total score
    const highestScore = Math.max(...players.map((p) => p.totalScore));

    // Find all players with the highest score (handle ties)
    const winners = players
      .filter((p) => p.totalScore === highestScore)
      .map((p) => ({
        playerId: p.id,
        playerName: p.name,
        finalScore: p.totalScore,
        isWinner: true,
        margin: this.calculateWinningMargin(p.totalScore, players),
      }));

    // Add non-winners
    const nonWinners = players
      .filter((p) => p.totalScore < highestScore)
      .map((p) => ({
        playerId: p.id,
        playerName: p.name,
        finalScore: p.totalScore,
        isWinner: false,
        margin: p.totalScore - highestScore, // Negative margin
      }));

    return [...winners, ...nonWinners].sort(
      (a, b) => b.finalScore - a.finalScore
    );
  }

  /**
   * Calculate winning margin for a player
   */
  private static calculateWinningMargin(
    score: number,
    players: WizardPlayer[]
  ): number {
    const otherScores = players
      .filter((p) => p.totalScore !== score)
      .map((p) => p.totalScore);

    if (otherScores.length === 0) {
      return 0;
    }

    const secondHighest = Math.max(...otherScores);
    return score - secondHighest;
  }

  /**
   * Get current game standings
   */
  public static getGameStandings(players: WizardPlayer[]): Array<{
    rank: number;
    playerId: string;
    playerName: string;
    totalScore: number;
    lastRoundScore: number;
    averageScore: number;
    exactBids: number;
    totalRounds: number;
  }> {
    // Sort players by total score (descending)
    const sortedPlayers = [...players].sort(
      (a, b) => b.totalScore - a.totalScore
    );

    return sortedPlayers.map((player, index) => {
      const exactBids = player.scoreHistory.filter(
        (h) => h.bid === h.tricksWon
      ).length;
      const totalRounds = player.scoreHistory.length;
      const averageScore =
        totalRounds > 0 ? player.totalScore / totalRounds : 0;
      const lastRoundScore =
        player.scoreHistory.length > 0
          ? player.scoreHistory[player.scoreHistory.length - 1].roundScore
          : 0;

      return {
        rank: index + 1,
        playerId: player.id,
        playerName: player.name,
        totalScore: player.totalScore,
        lastRoundScore,
        averageScore: Math.round(averageScore * 10) / 10,
        exactBids,
        totalRounds,
      };
    });
  }

  /**
   * Get detailed scoring history for a player
   */
  public static getPlayerScoringHistory(player: WizardPlayer): Array<{
    round: number;
    bid: number;
    tricksWon: number;
    roundScore: number;
    totalScore: number;
    isExactBid: boolean;
    performance: "excellent" | "good" | "poor";
  }> {
    return player.scoreHistory.map((history) => {
      const isExactBid = history.bid === history.tricksWon;
      let performance: "excellent" | "good" | "poor";

      if (isExactBid && history.tricksWon > 0) {
        performance = "excellent";
      } else if (isExactBid) {
        performance = "good";
      } else {
        performance = "poor";
      }

      return {
        round: history.round,
        bid: history.bid,
        tricksWon: history.tricksWon,
        roundScore: history.roundScore,
        totalScore: history.totalScore,
        isExactBid,
        performance,
      };
    });
  }

  /**
   * Calculate theoretical maximum score for remaining rounds
   */
  public static calculateMaxPossibleScore(
    player: WizardPlayer,
    currentRound: number,
    maxRounds: number
  ): number {
    let maxPossible = player.totalScore;

    // For each remaining round, assume perfect play
    for (let round = currentRound + 1; round <= maxRounds; round++) {
      // Maximum tricks possible in a round equals the round number
      const maxTricks = round;
      const maxRoundScore =
        this.EXACT_BID_BASE_SCORE + maxTricks * this.EXACT_BID_TRICK_BONUS;
      maxPossible += maxRoundScore;
    }

    return maxPossible;
  }

  /**
   * Validate scoring calculation
   */
  public static validateScoring(
    players: WizardPlayer[],
    bids: PlayerBid[],
    expectedTotalTricks: number
  ): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check that all players have bids
    for (const player of players) {
      const bid = bids.find((b) => b.playerId === player.id);
      if (!bid) {
        errors.push(`Missing bid for player ${player.name}`);
      }
    }

    // Check that total tricks won equals expected
    const totalTricksWon = players.reduce((sum, p) => sum + p.tricksWon, 0);
    if (totalTricksWon !== expectedTotalTricks) {
      errors.push(
        `Total tricks won (${totalTricksWon}) doesn't match expected (${expectedTotalTricks})`
      );
    }

    // Validate individual player data
    for (const player of players) {
      if (player.tricksWon < 0) {
        errors.push(
          `${player.name} has negative tricks won: ${player.tricksWon}`
        );
      }

      if (player.scoreHistory.length > 0) {
        const lastHistory = player.scoreHistory[player.scoreHistory.length - 1];
        if (lastHistory.totalScore !== player.totalScore) {
          errors.push(
            `${player.name} total score mismatch: history=${lastHistory.totalScore}, player=${player.totalScore}`
          );
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get scoring summary for display
   */
  public static getScoringRules(): {
    exactBid: string;
    missedBid: string;
    examples: Array<{ scenario: string; calculation: string; score: number }>;
  } {
    return {
      exactBid: `${this.EXACT_BID_BASE_SCORE} points + ${this.EXACT_BID_TRICK_BONUS} points per trick taken`,
      missedBid: `${Math.abs(
        this.MISSED_BID_PENALTY
      )} points penalty per trick difference`,
      examples: [
        {
          scenario: "Bid 3, won 3 tricks",
          calculation: `${this.EXACT_BID_BASE_SCORE} + (3 × ${this.EXACT_BID_TRICK_BONUS})`,
          score: this.EXACT_BID_BASE_SCORE + 3 * this.EXACT_BID_TRICK_BONUS,
        },
        {
          scenario: "Bid 2, won 4 tricks (over by 2)",
          calculation: `2 × ${this.MISSED_BID_PENALTY}`,
          score: 2 * this.MISSED_BID_PENALTY,
        },
        {
          scenario: "Bid 4, won 1 trick (under by 3)",
          calculation: `3 × ${this.MISSED_BID_PENALTY}`,
          score: 3 * this.MISSED_BID_PENALTY,
        },
        {
          scenario: "Bid 0, won 0 tricks",
          calculation: `${this.EXACT_BID_BASE_SCORE} + (0 × ${this.EXACT_BID_TRICK_BONUS})`,
          score: this.EXACT_BID_BASE_SCORE,
        },
      ],
    };
  }
}
