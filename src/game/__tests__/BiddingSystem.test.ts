import { BiddingSystem } from '../BiddingSystem';
import { WizardPlayer, WizardGameState, GamePhase, Bid, AIDifficulty } from '@/types';

describe('BiddingSystem', () => {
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
  const createTestGameState = (playerCount: number, round: number): WizardGameState => {
    const players = createTestPlayers(playerCount);
    return {
      id: 'test-game',
      players,
      currentPlayerIndex: 1, // Left of dealer
      dealerIndex: 0,
      round,
      maxRounds: 10,
      phase: GamePhase.BIDDING,
      currentTrick: { id: 'trick1', cards: [], isComplete: false },
      completedTricks: [],
      bids: [],
      roundResults: [],
      deck: [],
      isGameActive: true,
    };
  };

  describe('validateBid', () => {
    let gameState: WizardGameState;
    let player: WizardPlayer;

    beforeEach(() => {
      gameState = createTestGameState(4, 3); // Round 3, 4 players
      player = gameState.players[1]; // Non-dealer player
    });

    it('should accept valid bids', () => {
      const validation = BiddingSystem.validateBid(2, player, gameState);
      expect(validation.isValid).toBe(true);
      expect(validation.reason).toBeUndefined();
    });

    it('should reject negative bids', () => {
      const validation = BiddingSystem.validateBid(-1, player, gameState);
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('Bid cannot be negative');
    });

    it('should reject bids exceeding hand size', () => {
      const validation = BiddingSystem.validateBid(4, player, gameState);
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('Bid cannot exceed 3 (cards in hand)');
    });

    it('should enforce dealer restriction', () => {
      const dealer = gameState.players[0];
      
      // Add bids that total to available tricks
      gameState.bids = [
        { playerId: 'player2', playerName: 'Player 2', amount: 1, isValid: true },
        { playerId: 'player3', playerName: 'Player 3', amount: 1, isValid: true },
        { playerId: 'player4', playerName: 'Player 4', amount: 1, isValid: true },
      ];

      // Dealer cannot bid 0 (would make total = 3)
      const validation = BiddingSystem.validateBid(0, dealer, gameState);
      expect(validation.isValid).toBe(false);
      expect(validation.reason).toBe('Dealer cannot make total bids equal available tricks');
    });

    it('should allow dealer to bid when no restriction', () => {
      const dealer = gameState.players[0];
      
      // Add bids that don't create restriction
      gameState.bids = [
        { playerId: 'player2', playerName: 'Player 2', amount: 1, isValid: true },
        { playerId: 'player3', playerName: 'Player 3', amount: 0, isValid: true },
        { playerId: 'player4', playerName: 'Player 4', amount: 1, isValid: true },
      ];

      // Dealer can bid 0 (total would be 2, not 3)
      const validation = BiddingSystem.validateBid(0, dealer, gameState);
      expect(validation.isValid).toBe(true);
    });
  });

  describe('utility functions', () => {
    let gameState: WizardGameState;

    beforeEach(() => {
      gameState = createTestGameState(4, 2);
    });

    describe('isDealer', () => {
      it('should identify dealer correctly', () => {
        expect(BiddingSystem.isDealer('player1', gameState)).toBe(true);
        expect(BiddingSystem.isDealer('player2', gameState)).toBe(false);
      });
    });

    describe('getTotalBids', () => {
      it('should calculate total bids correctly', () => {
        const bids: Bid[] = [
          { playerId: 'p1', playerName: 'P1', amount: 1, isValid: true },
          { playerId: 'p2', playerName: 'P2', amount: 2, isValid: true },
          { playerId: 'p3', playerName: 'P3', amount: 0, isValid: true },
        ];

        expect(BiddingSystem.getTotalBids(bids)).toBe(3);
        expect(BiddingSystem.getTotalBids([])).toBe(0);
      });
    });

    describe('getRemainingBids', () => {
      it('should calculate remaining bids correctly', () => {
        expect(BiddingSystem.getRemainingBids(gameState)).toBe(4);
        
        gameState.bids = [
          { playerId: 'player1', playerName: 'Player 1', amount: 1, isValid: true },
        ];
        expect(BiddingSystem.getRemainingBids(gameState)).toBe(3);
      });
    });

    describe('isBiddingComplete', () => {
      it('should detect complete bidding', () => {
        expect(BiddingSystem.isBiddingComplete(gameState)).toBe(false);
        
        gameState.bids = gameState.players.map((player, index) => ({
          playerId: player.id,
          playerName: player.name,
          amount: index % 2,
          isValid: true,
        }));
        
        expect(BiddingSystem.isBiddingComplete(gameState)).toBe(true);
      });
    });
  });

  describe('getBiddingOrder', () => {
    it('should return correct bidding order', () => {
      const gameState = createTestGameState(4, 1);
      gameState.dealerIndex = 2; // Player 3 is dealer
      
      const order = BiddingSystem.getBiddingOrder(gameState);
      
      expect(order).toHaveLength(4);
      expect(order[0].id).toBe('player4'); // Left of dealer
      expect(order[1].id).toBe('player1');
      expect(order[2].id).toBe('player2');
      expect(order[3].id).toBe('player3'); // Dealer last
    });
  });

  describe('getValidBidOptions', () => {
    let gameState: WizardGameState;

    beforeEach(() => {
      gameState = createTestGameState(4, 3);
    });

    it('should return all valid options for non-dealer', () => {
      const player = gameState.players[1]; // Non-dealer
      const options = BiddingSystem.getValidBidOptions(player, gameState);
      
      expect(options).toEqual([0, 1, 2, 3]);
    });

    it('should exclude restricted option for dealer', () => {
      const dealer = gameState.players[0];
      
      // Set up restriction scenario
      gameState.bids = [
        { playerId: 'player2', playerName: 'Player 2', amount: 1, isValid: true },
        { playerId: 'player3', playerName: 'Player 3', amount: 1, isValid: true },
        { playerId: 'player4', playerName: 'Player 4', amount: 1, isValid: true },
      ];
      
      const options = BiddingSystem.getValidBidOptions(dealer, gameState);
      
      expect(options).toEqual([1, 2, 3]); // 0 is excluded due to dealer restriction
    });
  });

  describe('getBiddingStats', () => {
    let gameState: WizardGameState;

    beforeEach(() => {
      gameState = createTestGameState(4, 3);
      gameState.bids = [
        { playerId: 'player2', playerName: 'Player 2', amount: 1, isValid: true },
        { playerId: 'player3', playerName: 'Player 3', amount: 2, isValid: true },
      ];
    });

    it('should calculate correct statistics', () => {
      const stats = BiddingSystem.getBiddingStats(gameState);
      
      expect(stats.totalBids).toBe(3);
      expect(stats.availableTricks).toBe(3);
      expect(stats.bidsRemaining).toBe(2);
      expect(stats.averageBid).toBe(1.5);
      expect(stats.biddingComplete).toBe(false);
      expect(stats.dealerRestriction).toBe(false);
    });

    it('should detect dealer restriction', () => {
      gameState.bids = [
        { playerId: 'player2', playerName: 'Player 2', amount: 1, isValid: true },
        { playerId: 'player3', playerName: 'Player 3', amount: 1, isValid: true },
        { playerId: 'player4', playerName: 'Player 4', amount: 1, isValid: true },
      ];
      
      const stats = BiddingSystem.getBiddingStats(gameState);
      expect(stats.dealerRestriction).toBe(true);
    });
  });

  describe('analyzeBiddingPattern', () => {
    it('should analyze bidding patterns correctly', () => {
      const bids: Bid[] = [
        { playerId: 'p1', playerName: 'P1', amount: 0, isValid: true }, // Conservative
        { playerId: 'p2', playerName: 'P2', amount: 1, isValid: true }, // Average
        { playerId: 'p3', playerName: 'P3', amount: 2, isValid: true }, // Aggressive
        { playerId: 'p4', playerName: 'P4', amount: 1, isValid: true }, // Average
      ];
      
      const analysis = BiddingSystem.analyzeBiddingPattern(bids, 3);
      
      expect(analysis.conservative).toBe(1); // Player with 0
      expect(analysis.aggressive).toBe(1);   // Player with 2
      expect(analysis.exact).toBe(2);        // Players with 1 (average)
      expect(analysis.totalOverBid).toBe(1); // 4 total bids - 3 available = 1
      expect(analysis.totalUnderBid).toBe(0);
    });

    it('should handle under-bidding scenario', () => {
      const bids: Bid[] = [
        { playerId: 'p1', playerName: 'P1', amount: 0, isValid: true },
        { playerId: 'p2', playerName: 'P2', amount: 0, isValid: true },
      ];
      
      const analysis = BiddingSystem.analyzeBiddingPattern(bids, 3);
      
      expect(analysis.totalOverBid).toBe(0);
      expect(analysis.totalUnderBid).toBe(3); // 3 available - 0 total = 3
    });
  });

  describe('getBiddingSummary', () => {
    let gameState: WizardGameState;

    beforeEach(() => {
      gameState = createTestGameState(4, 2);
      gameState.dealerIndex = 1; // Player 2 is dealer
      gameState.bids = [
        { playerId: 'player3', playerName: 'Player 3', amount: 1, isValid: true },
        { playerId: 'player4', playerName: 'Player 4', amount: 0, isValid: true },
      ];
    });

    it('should create comprehensive bidding summary', () => {
      const summary = BiddingSystem.getBiddingSummary(gameState);
      
      expect(summary.round).toBe(2);
      expect(summary.dealerName).toBe('Player 2');
      expect(summary.totalBids).toBe(1);
      expect(summary.availableTricks).toBe(2);
      expect(summary.status).toBe('in_progress');
      
      expect(summary.bids).toHaveLength(4);
      expect(summary.bids[0].playerName).toBe('Player 3'); // First to bid (left of dealer)
      expect(summary.bids[0].bid).toBe(1);
      expect(summary.bids[1].bid).toBe(0);
      expect(summary.bids[2].bid).toBe(-1); // No bid yet
      expect(summary.bids[3].isDealer).toBe(true); // Player 2 is dealer
    });
  });

  describe('validateBiddingPhase', () => {
    let gameState: WizardGameState;

    beforeEach(() => {
      gameState = createTestGameState(3, 2);
    });

    it('should validate complete and correct bidding phase', () => {
      gameState.bids = [
        { playerId: 'player2', playerName: 'Player 2', amount: 1, isValid: true },
        { playerId: 'player3', playerName: 'Player 3', amount: 0, isValid: true },
        { playerId: 'player1', playerName: 'Player 1', amount: 0, isValid: true },
      ];
      
      const validation = BiddingSystem.validateBiddingPhase(gameState);
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should detect incomplete bidding', () => {
      gameState.bids = [
        { playerId: 'player2', playerName: 'Player 2', amount: 1, isValid: true },
      ];
      
      const validation = BiddingSystem.validateBiddingPhase(gameState);
      expect(validation.isValid).toBe(false);
      expect(validation.errors[0]).toContain('Not all players have bid');
    });

    it('should detect duplicate bids', () => {
      gameState.bids = [
        { playerId: 'player2', playerName: 'Player 2', amount: 1, isValid: true },
        { playerId: 'player2', playerName: 'Player 2', amount: 0, isValid: true }, // Duplicate
        { playerId: 'player1', playerName: 'Player 1', amount: 0, isValid: true },
      ];
      
      const validation = BiddingSystem.validateBiddingPhase(gameState);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Duplicate bids found');
    });

    it('should detect invalid bids', () => {
      gameState.bids = [
        { playerId: 'player2', playerName: 'Player 2', amount: 1, isValid: true },
        { playerId: 'player3', playerName: 'Player 3', amount: 1, isValid: true },
        { playerId: 'player1', playerName: 'Player 1', amount: 0, isValid: true }, // Dealer restriction violation
      ];
      
      const validation = BiddingSystem.validateBiddingPhase(gameState);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.some(error => error.includes('Player 1'))).toBe(true);
    });
  });

  describe('helper functions', () => {
    describe('createBid', () => {
      it('should create bid with correct properties', () => {
        const bid = BiddingSystem.createBid('p1', 'Player 1', 2, true);
        
        expect(bid.playerId).toBe('p1');
        expect(bid.playerName).toBe('Player 1');
        expect(bid.amount).toBe(2);
        expect(bid.isValid).toBe(true);
      });
    });

    describe('getPlayerBid', () => {
      it('should find player bid', () => {
        const bids: Bid[] = [
          { playerId: 'p1', playerName: 'P1', amount: 1, isValid: true },
          { playerId: 'p2', playerName: 'P2', amount: 2, isValid: true },
        ];
        
        const bid = BiddingSystem.getPlayerBid('p2', bids);
        expect(bid?.amount).toBe(2);
        
        const noBid = BiddingSystem.getPlayerBid('p3', bids);
        expect(noBid).toBeUndefined();
      });
    });

    describe('getPlayersWaitingToBid', () => {
      it('should return players who haven\'t bid', () => {
        const gameState = createTestGameState(4, 2);
        gameState.bids = [
          { playerId: 'player1', playerName: 'Player 1', amount: 1, isValid: true },
          { playerId: 'player3', playerName: 'Player 3', amount: 0, isValid: true },
        ];
        
        const waiting = BiddingSystem.getPlayersWaitingToBid(gameState);
        expect(waiting).toHaveLength(2);
        expect(waiting.map(p => p.id)).toEqual(['player2', 'player4']);
      });
    });
  });
});