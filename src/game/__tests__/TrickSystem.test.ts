import { TrickSystem } from '../TrickSystem';
import { WizardCard, WizardCardType, Suit, PlayedCard } from '@/types';
import { WizardDeck } from '../WizardDeck';

describe('TrickSystem', () => {
  // Helper function to create a played card
  const createPlayedCard = (
    card: WizardCard, 
    playerId: string, 
    playerName: string, 
    playOrder: number
  ): PlayedCard => ({
    card,
    playerId,
    playerName,
    playOrder,
  });

  // Helper cards for testing
  const aceOfSpades = WizardDeck.createRegularCard(Suit.SPADES, 14);
  const kingOfSpades = WizardDeck.createRegularCard(Suit.SPADES, 13);
  const queenOfHearts = WizardDeck.createRegularCard(Suit.HEARTS, 12);
  const jackOfHearts = WizardDeck.createRegularCard(Suit.HEARTS, 11);
  const tenOfClubs = WizardDeck.createRegularCard(Suit.CLUBS, 10);
  const nineOfDiamonds = WizardDeck.createRegularCard(Suit.DIAMONDS, 9);
  const wizard1 = WizardDeck.createWizardCard(1);
  const wizard2 = WizardDeck.createWizardCard(2);
  const jester1 = WizardDeck.createJesterCard(1);
  const jester2 = WizardDeck.createJesterCard(2);

  describe('determineWinner', () => {
    it('should throw error for empty trick', () => {
      expect(() => TrickSystem.determineWinner([])).toThrow('No cards played in trick');
    });

    it('should handle Wizard wins', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        createPlayedCard(wizard1, 'p2', 'Player 2', 1),
        createPlayedCard(kingOfSpades, 'p3', 'Player 3', 2),
      ];

      const winner = TrickSystem.determineWinner(playedCards);
      expect(winner.playerId).toBe('p2');
      expect(winner.card.type).toBe(WizardCardType.WIZARD);
    });

    it('should handle first Wizard wins when multiple Wizards', () => {
      const playedCards = [
        createPlayedCard(wizard2, 'p1', 'Player 1', 0),
        createPlayedCard(aceOfSpades, 'p2', 'Player 2', 1),
        createPlayedCard(wizard1, 'p3', 'Player 3', 2),
      ];

      const winner = TrickSystem.determineWinner(playedCards);
      expect(winner.playerId).toBe('p1');
      expect(winner.card).toBe(wizard2);
    });

    it('should handle all Jesters - first played wins', () => {
      const playedCards = [
        createPlayedCard(jester2, 'p1', 'Player 1', 0),
        createPlayedCard(jester1, 'p2', 'Player 2', 1),
      ];

      const winner = TrickSystem.determineWinner(playedCards);
      expect(winner.playerId).toBe('p1');
      expect(winner.card).toBe(jester2);
    });

    it('should handle trump suit wins', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0), // Lead suit
        createPlayedCard(nineOfDiamonds, 'p2', 'Player 2', 1), // Trump suit
        createPlayedCard(queenOfHearts, 'p3', 'Player 3', 2), // Off suit
      ];

      const winner = TrickSystem.determineWinner(playedCards, Suit.DIAMONDS);
      expect(winner.playerId).toBe('p2');
      expect(winner.card.suit).toBe(Suit.DIAMONDS);
    });

    it('should handle highest trump wins', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        createPlayedCard(nineOfDiamonds, 'p2', 'Player 2', 1), // Lower trump
        createPlayedCard(WizardDeck.createRegularCard(Suit.DIAMONDS, 14), 'p3', 'Player 3', 2), // Higher trump
      ];

      const winner = TrickSystem.determineWinner(playedCards, Suit.DIAMONDS);
      expect(winner.playerId).toBe('p3');
      expect(winner.card.rank).toBe(14);
    });

    it('should handle lead suit wins when no trump', () => {
      const playedCards = [
        createPlayedCard(kingOfSpades, 'p1', 'Player 1', 0), // Lead suit
        createPlayedCard(queenOfHearts, 'p2', 'Player 2', 1), // Off suit
        createPlayedCard(aceOfSpades, 'p3', 'Player 3', 2), // Higher lead suit
      ];

      const winner = TrickSystem.determineWinner(playedCards);
      expect(winner.playerId).toBe('p3');
      expect(winner.card.rank).toBe(14);
    });

    it('should handle ties - first played wins', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        createPlayedCard(WizardDeck.createRegularCard(Suit.HEARTS, 14), 'p2', 'Player 2', 1), // Same rank, different suit
      ];

      const winner = TrickSystem.determineWinner(playedCards);
      expect(winner.playerId).toBe('p1'); // First played wins
    });
  });

  describe('isValidPlay', () => {
    const hand = [aceOfSpades, queenOfHearts, tenOfClubs, wizard1, jester1];
    const emptyTrick = { id: 'trick1', cards: [], isComplete: false };

    it('should allow any card on empty trick', () => {
      expect(TrickSystem.isValidPlay(aceOfSpades, hand, emptyTrick)).toBe(true);
      expect(TrickSystem.isValidPlay(wizard1, hand, emptyTrick)).toBe(true);
      expect(TrickSystem.isValidPlay(jester1, hand, emptyTrick)).toBe(true);
    });

    it('should always allow Wizards and Jesters', () => {
      const trickWithSpades = {
        id: 'trick1',
        cards: [createPlayedCard(kingOfSpades, 'p1', 'Player 1', 0)],
        isComplete: false,
      };

      expect(TrickSystem.isValidPlay(wizard1, hand, trickWithSpades)).toBe(true);
      expect(TrickSystem.isValidPlay(jester1, hand, trickWithSpades)).toBe(true);
    });

    it('should require following suit when possible', () => {
      const trickWithSpades = {
        id: 'trick1',
        cards: [createPlayedCard(kingOfSpades, 'p1', 'Player 1', 0)],
        isComplete: false,
      };

      expect(TrickSystem.isValidPlay(aceOfSpades, hand, trickWithSpades)).toBe(true); // Has spades
      expect(TrickSystem.isValidPlay(queenOfHearts, hand, trickWithSpades)).toBe(false); // Has spades, must play
    });

    it('should allow any card when cannot follow suit', () => {
      const handWithoutSpades = [queenOfHearts, tenOfClubs, wizard1, jester1];
      const trickWithSpades = {
        id: 'trick1',
        cards: [createPlayedCard(kingOfSpades, 'p1', 'Player 1', 0)],
        isComplete: false,
      };

      expect(TrickSystem.isValidPlay(queenOfHearts, handWithoutSpades, trickWithSpades)).toBe(true);
      expect(TrickSystem.isValidPlay(tenOfClubs, handWithoutSpades, trickWithSpades)).toBe(true);
    });

    it('should handle Jester-led tricks', () => {
      const trickWithJester = {
        id: 'trick1',
        cards: [createPlayedCard(jester1, 'p1', 'Player 1', 0)],
        isComplete: false,
      };

      // Any card can be played after a Jester
      expect(TrickSystem.isValidPlay(aceOfSpades, hand, trickWithJester)).toBe(true);
      expect(TrickSystem.isValidPlay(queenOfHearts, hand, trickWithJester)).toBe(true);
    });
  });

  describe('getPlayableCards', () => {
    it('should return all cards for empty trick', () => {
      const hand = [aceOfSpades, queenOfHearts, wizard1, jester1];
      const emptyTrick = { id: 'trick1', cards: [], isComplete: false };

      const playable = TrickSystem.getPlayableCards(hand, emptyTrick);
      expect(playable).toHaveLength(4);
      expect(playable).toEqual(hand);
    });

    it('should return only valid cards when must follow suit', () => {
      const hand = [aceOfSpades, kingOfSpades, queenOfHearts, wizard1, jester1];
      const trickWithSpades = {
        id: 'trick1',
        cards: [createPlayedCard(tenOfClubs, 'p1', 'Player 1', 0)],
        leadSuit: Suit.CLUBS,
        isComplete: false,
      };

      const playable = TrickSystem.getPlayableCards(hand, trickWithSpades);
      // Should include Wizards, Jesters, and any card since no clubs in hand
      expect(playable).toHaveLength(5);
    });
  });

  describe('getLeadSuit', () => {
    it('should return undefined for empty array', () => {
      expect(TrickSystem.getLeadSuit([])).toBeUndefined();
    });

    it('should return undefined for all Jesters', () => {
      const playedCards = [
        createPlayedCard(jester1, 'p1', 'Player 1', 0),
        createPlayedCard(jester2, 'p2', 'Player 2', 1),
      ];

      expect(TrickSystem.getLeadSuit(playedCards)).toBeUndefined();
    });

    it('should return suit of first non-Jester card', () => {
      const playedCards = [
        createPlayedCard(jester1, 'p1', 'Player 1', 0),
        createPlayedCard(aceOfSpades, 'p2', 'Player 2', 1),
        createPlayedCard(queenOfHearts, 'p3', 'Player 3', 2),
      ];

      expect(TrickSystem.getLeadSuit(playedCards)).toBe(Suit.SPADES);
    });

    it('should return undefined for Wizard-only tricks', () => {
      const playedCards = [
        createPlayedCard(wizard1, 'p1', 'Player 1', 0),
        createPlayedCard(wizard2, 'p2', 'Player 2', 1),
      ];

      expect(TrickSystem.getLeadSuit(playedCards)).toBeUndefined();
    });
  });

  describe('getCardStrength', () => {
    it('should rank Wizards highest', () => {
      const wizardStrength = TrickSystem.getCardStrength(wizard1);
      const aceStrength = TrickSystem.getCardStrength(aceOfSpades);

      expect(wizardStrength).toBeGreaterThan(aceStrength);
      expect(wizardStrength).toBe(1000);
    });

    it('should rank Jesters lowest', () => {
      const jesterStrength = TrickSystem.getCardStrength(jester1);
      const twoStrength = TrickSystem.getCardStrength(WizardDeck.createRegularCard(Suit.SPADES, 2));

      expect(jesterStrength).toBeLessThan(twoStrength);
      expect(jesterStrength).toBe(0);
    });

    it('should rank trump cards higher than non-trump', () => {
      const trumpStrength = TrickSystem.getCardStrength(nineOfDiamonds, Suit.SPADES, Suit.DIAMONDS);
      const nonTrumpStrength = TrickSystem.getCardStrength(aceOfSpades, Suit.SPADES, Suit.DIAMONDS);

      expect(trumpStrength).toBeGreaterThan(nonTrumpStrength);
    });

    it('should rank lead suit higher than off-suit', () => {
      const leadStrength = TrickSystem.getCardStrength(aceOfSpades, Suit.SPADES, Suit.DIAMONDS);
      const offSuitStrength = TrickSystem.getCardStrength(queenOfHearts, Suit.SPADES, Suit.DIAMONDS);

      expect(leadStrength).toBeGreaterThan(offSuitStrength);
    });
  });

  describe('special case handlers', () => {
    describe('handleJesterLedTrick', () => {
      it('should return undefined for non-Jester led trick', () => {
        const playedCards = [
          createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        ];

        expect(TrickSystem.handleJesterLedTrick(playedCards)).toBeUndefined();
      });

      it('should return suit of first regular card after Jester', () => {
        const playedCards = [
          createPlayedCard(jester1, 'p1', 'Player 1', 0),
          createPlayedCard(aceOfSpades, 'p2', 'Player 2', 1),
          createPlayedCard(queenOfHearts, 'p3', 'Player 3', 2),
        ];

        expect(TrickSystem.handleJesterLedTrick(playedCards)).toBe(Suit.SPADES);
      });

      it('should return undefined if only Jesters and Wizards played', () => {
        const playedCards = [
          createPlayedCard(jester1, 'p1', 'Player 1', 0),
          createPlayedCard(wizard1, 'p2', 'Player 2', 1),
        ];

        expect(TrickSystem.handleJesterLedTrick(playedCards)).toBeUndefined();
      });
    });

    describe('isAllJesterTrick', () => {
      it('should return true for all Jesters', () => {
        const playedCards = [
          createPlayedCard(jester1, 'p1', 'Player 1', 0),
          createPlayedCard(jester2, 'p2', 'Player 2', 1),
        ];

        expect(TrickSystem.isAllJesterTrick(playedCards)).toBe(true);
      });

      it('should return false for mixed cards', () => {
        const playedCards = [
          createPlayedCard(jester1, 'p1', 'Player 1', 0),
          createPlayedCard(aceOfSpades, 'p2', 'Player 2', 1),
        ];

        expect(TrickSystem.isAllJesterTrick(playedCards)).toBe(false);
      });
    });

    describe('hasWizard', () => {
      it('should return true when trick contains Wizard', () => {
        const playedCards = [
          createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
          createPlayedCard(wizard1, 'p2', 'Player 2', 1),
        ];

        expect(TrickSystem.hasWizard(playedCards)).toBe(true);
      });

      it('should return false when no Wizards', () => {
        const playedCards = [
          createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
          createPlayedCard(jester1, 'p2', 'Player 2', 1),
        ];

        expect(TrickSystem.hasWizard(playedCards)).toBe(false);
      });
    });
  });

  describe('validateTrick', () => {
    it('should validate correct trick', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        createPlayedCard(queenOfHearts, 'p2', 'Player 2', 1),
      ];

      const validation = TrickSystem.validateTrick(playedCards);
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should detect empty trick', () => {
      const validation = TrickSystem.validateTrick([]);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Trick must contain at least one card');
    });

    it('should detect invalid play order', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        createPlayedCard(queenOfHearts, 'p2', 'Player 2', 2), // Should be 1
      ];

      const validation = TrickSystem.validateTrick(playedCards);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Invalid play order: expected 1, got 2');
    });

    it('should detect duplicate players', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        createPlayedCard(queenOfHearts, 'p1', 'Player 1', 1), // Same player
      ];

      const validation = TrickSystem.validateTrick(playedCards);
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Duplicate players in trick');
    });
  });

  describe('getTrickSummary', () => {
    it('should create summary for Wizard win', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        createPlayedCard(wizard1, 'p2', 'Player 2', 1),
      ];

      const summary = TrickSystem.getTrickSummary(playedCards);
      expect(summary.winner.playerId).toBe('p2');
      expect(summary.wizards).toHaveLength(1);
      expect(summary.summary).toContain('Wizard wins');
    });

    it('should create summary for trump win', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        createPlayedCard(nineOfDiamonds, 'p2', 'Player 2', 1),
      ];

      const summary = TrickSystem.getTrickSummary(playedCards, Suit.DIAMONDS);
      expect(summary.winner.playerId).toBe('p2');
      expect(summary.trumpCards).toHaveLength(1);
      expect(summary.summary).toContain('Trump suit wins');
    });

    it('should create summary for lead suit win', () => {
      const playedCards = [
        createPlayedCard(aceOfSpades, 'p1', 'Player 1', 0),
        createPlayedCard(queenOfHearts, 'p2', 'Player 2', 1),
      ];

      const summary = TrickSystem.getTrickSummary(playedCards);
      expect(summary.winner.playerId).toBe('p1');
      expect(summary.leadSuit).toBe(Suit.SPADES);
      expect(summary.summary).toContain('Lead suit: spades');
    });
  });
});