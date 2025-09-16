import { WizardPlayer, Bid, WizardGameState, WIZARD_GAME_RULES } from '@/types';

export class BiddingSystem {
  // Validate a bid amount for a specific player and game state
  public static validateBid(
    bidAmount: number,
    player: WizardPlayer,
    gameState: WizardGameState
  ): { isValid: boolean; reason?: string } {
    // Check bid range
    if (bidAmount < 0) {
      return { isValid: false, reason: 'Bid cannot be negative' };
    }

    if (bidAmount > gameState.round) {
      return { isValid: false, reason: `Bid cannot exceed ${gameState.round} (cards in hand)` };
    }

    // Check dealer restriction
    if (this.isDealer(player.id, gameState)) {
      const totalBids = this.getTotalBids(gameState.bids);
      if (totalBids + bidAmount === gameState.round) {
        return { 
          isValid: false, 
          reason: 'Dealer cannot make total bids equal available tricks' 
        };
      }
    }

    return { isValid: true };
  }

  // Check if a player is the dealer
  public static isDealer(playerId: string, gameState: WizardGameState): boolean {
    return gameState.players[gameState.dealerIndex].id === playerId;
  }

  // Get total of all current bids
  public static getTotalBids(bids: Bid[]): number {
    return bids.reduce((total, bid) => total + bid.amount, 0);
  }

  // Get remaining bids needed
  public static getRemainingBids(gameState: WizardGameState): number {
    return gameState.players.length - gameState.bids.length;
  }

  // Check if bidding phase is complete
  public static isBiddingComplete(gameState: WizardGameState): boolean {
    return gameState.bids.length === gameState.players.length;
  }

  // Get next player to bid
  public static getNextBidder(gameState: WizardGameState): WizardPlayer | null {
    if (this.isBiddingComplete(gameState)) {
      return null;
    }
    return gameState.players[gameState.currentPlayerIndex];
  }

  // Get bidding order starting from left of dealer
  public static getBiddingOrder(gameState: WizardGameState): WizardPlayer[] {
    const players = gameState.players;
    const startIndex = (gameState.dealerIndex + 1) % players.length;
    
    const order: WizardPlayer[] = [];
    for (let i = 0; i < players.length; i++) {
      const playerIndex = (startIndex + i) % players.length;
      order.push(players[playerIndex]);
    }
    
    return order;
  }

  // Get valid bid options for a player
  public static getValidBidOptions(
    player: WizardPlayer,
    gameState: WizardGameState
  ): number[] {
    const validBids: number[] = [];
    const maxBid = gameState.round;

    for (let bid = 0; bid <= maxBid; bid++) {
      const validation = this.validateBid(bid, player, gameState);
      if (validation.isValid) {
        validBids.push(bid);
      }
    }

    return validBids;
  }

  // Get bidding statistics
  public static getBiddingStats(gameState: WizardGameState): {
    totalBids: number;
    availableTricks: number;
    bidsRemaining: number;
    averageBid: number;
    dealerRestriction: boolean;
    biddingComplete: boolean;
  } {
    const totalBids = this.getTotalBids(gameState.bids);
    const availableTricks = gameState.round;
    const bidsRemaining = this.getRemainingBids(gameState);
    const averageBid = gameState.bids.length > 0 ? totalBids / gameState.bids.length : 0;
    const dealerRestriction = bidsRemaining === 1 && totalBids === availableTricks;
    const biddingComplete = this.isBiddingComplete(gameState);

    return {
      totalBids,
      availableTricks,
      bidsRemaining,
      averageBid,
      dealerRestriction,
      biddingComplete,
    };
  }

  // Get bid for a specific player
  public static getPlayerBid(playerId: string, bids: Bid[]): Bid | undefined {
    return bids.find(bid => bid.playerId === playerId);
  }

  // Get players who haven't bid yet
  public static getPlayersWaitingToBid(gameState: WizardGameState): WizardPlayer[] {
    const bidPlayerIds = new Set(gameState.bids.map(bid => bid.playerId));
    return gameState.players.filter(player => !bidPlayerIds.has(player.id));
  }

  // Create a bid record
  public static createBid(
    playerId: string,
    playerName: string,
    amount: number,
    isValid: boolean = true
  ): Bid {
    return {
      playerId,
      playerName,
      amount,
      isValid,
    };
  }

  // Analyze bidding patterns for AI or statistics
  public static analyzeBiddingPattern(bids: Bid[], round: number): {
    conservative: number; // Players bidding below average
    aggressive: number;   // Players bidding above average
    exact: number;        // Players bidding exactly average
    totalOverBid: number; // Total bids over available tricks
    totalUnderBid: number; // Total bids under available tricks
  } {
    if (bids.length === 0) {
      return { conservative: 0, aggressive: 0, exact: 0, totalOverBid: 0, totalUnderBid: 0 };
    }

    const totalBids = this.getTotalBids(bids);
    const averageBid = totalBids / bids.length;
    const availableTricks = round;

    let conservative = 0;
    let aggressive = 0;
    let exact = 0;

    bids.forEach(bid => {
      if (bid.amount < averageBid) {
        conservative++;
      } else if (bid.amount > averageBid) {
        aggressive++;
      } else {
        exact++;
      }
    });

    const totalOverBid = Math.max(0, totalBids - availableTricks);
    const totalUnderBid = Math.max(0, availableTricks - totalBids);

    return {
      conservative,
      aggressive,
      exact,
      totalOverBid,
      totalUnderBid,
    };
  }

  // Get bidding summary for display
  public static getBiddingSummary(gameState: WizardGameState): {
    round: number;
    dealerName: string;
    bids: Array<{
      playerName: string;
      bid: number;
      isDealer: boolean;
    }>;
    totalBids: number;
    availableTricks: number;
    status: 'in_progress' | 'complete';
  } {
    const dealer = gameState.players[gameState.dealerIndex];
    const biddingOrder = this.getBiddingOrder(gameState);
    
    const bids = biddingOrder.map(player => {
      const bid = this.getPlayerBid(player.id, gameState.bids);
      return {
        playerName: player.name,
        bid: bid?.amount ?? -1, // -1 indicates no bid yet
        isDealer: player.id === dealer.id,
      };
    });

    return {
      round: gameState.round,
      dealerName: dealer.name,
      bids,
      totalBids: this.getTotalBids(gameState.bids),
      availableTricks: gameState.round,
      status: this.isBiddingComplete(gameState) ? 'complete' : 'in_progress',
    };
  }

  // Validate complete bidding phase
  public static validateBiddingPhase(gameState: WizardGameState): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // Check if all players have bid
    if (!this.isBiddingComplete(gameState)) {
      errors.push(`Not all players have bid (${gameState.bids.length}/${gameState.players.length})`);
    }

    // Check for duplicate bids
    const playerIds = gameState.bids.map(bid => bid.playerId);
    const uniquePlayerIds = new Set(playerIds);
    if (playerIds.length !== uniquePlayerIds.size) {
      errors.push('Duplicate bids found');
    }

    // Check bid validity
    gameState.bids.forEach((bid, index) => {
      const player = gameState.players.find(p => p.id === bid.playerId);
      if (!player) {
        errors.push(`Bid ${index}: Player not found`);
        return;
      }

      const validation = this.validateBid(bid.amount, player, {
        ...gameState,
        bids: gameState.bids.slice(0, index), // Only consider previous bids
      });

      if (!validation.isValid) {
        errors.push(`Bid ${index} (${player.name}): ${validation.reason}`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}