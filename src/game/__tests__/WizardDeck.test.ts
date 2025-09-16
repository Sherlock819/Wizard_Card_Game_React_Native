import { WizardDeck } from '../WizardDeck';
import { WizardCard, WizardCardType, Suit } from '@/types';

describe('WizardDeck', () => {
  describe('createDeck', () => {
    it('should create a complete 60-card deck', () => {
      const deck = WizardDeck.createDeck();
      expect(deck).toHaveLength(60);
    });

    it('should contain exactly 52 regular cards', () => {
      const deck = WizardDeck.createDeck();
      const regularCards = deck.filter(card => card.type === WizardCardType.REGULAR);
      expect(regularCards).toHaveLength(52);
    });

    it('should contain exactly 4 Wizard cards', () => {
      const deck = WizardDeck.createDeck();
      const wizardCards = deck.filter(card => card.type === WizardCardType.WIZARD);
      expect(wizardCards).toHaveLength(4);
    });

    it('should contain exactly 4 Jester cards', () => {
      const deck = WizardDeck.createDeck();
      const jesterCards = deck.filter(card => card.type === WizardCardType.JESTER);
      expect(jesterCards).toHaveLength(4);
    });

    it('should contain 13 cards of each suit', () => {
      const deck = WizardDeck.createDeck();
      const suits = [Suit.HEARTS, Suit.DIAMONDS, Suit.CLUBS, Suit.SPADES];
      
      suits.forEach(suit => {
        const suitCards = deck.filter(card => card.suit === suit);
        expect(suitCards).toHaveLength(13);
      });
    });

    it('should contain all ranks from 2 to 14 for each suit', () => {
      const deck = WizardDeck.createDeck();
      const suits = [Suit.HEARTS, Suit.DIAMONDS, Suit.CLUBS, Suit.SPADES];
      const ranks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
      
      suits.forEach(suit => {
        ranks.forEach(rank => {
          const card = deck.find(c => c.suit === suit && c.rank === rank);
          expect(card).toBeDefined();
          expect(card?.type).toBe(WizardCardType.REGULAR);
        });
      });
    });

    it('should have unique card IDs', () => {
      const deck = WizardDeck.createDeck();
      const ids = deck.map(card => card.id);
      const uniqueIds = new Set(ids);
      expect(ids.length).toBe(uniqueIds.size);
    });
  });

  describe('createShuffledDeck', () => {
    it('should create a shuffled deck with same composition', () => {
      const originalDeck = WizardDeck.createDeck();
      const shuffledDeck = WizardDeck.createShuffledDeck();
      
      expect(shuffledDeck).toHaveLength(60);
      
      // Should have same cards, just in different order
      const originalIds = originalDeck.map(c => c.id).sort();
      const shuffledIds = shuffledDeck.map(c => c.id).sort();
      expect(shuffledIds).toEqual(originalIds);
    });

    it('should produce different orders on multiple shuffles', () => {
      const shuffle1 = WizardDeck.createShuffledDeck();
      const shuffle2 = WizardDeck.createShuffledDeck();
      
      // Very unlikely to be identical (but theoretically possible)
      const ids1 = shuffle1.map(c => c.id);
      const ids2 = shuffle2.map(c => c.id);
      expect(ids1).not.toEqual(ids2);
    });
  });

  describe('createRegularCard', () => {
    it('should create a regular card with correct properties', () => {
      const card = WizardDeck.createRegularCard(Suit.HEARTS, 14);
      
      expect(card.type).toBe(WizardCardType.REGULAR);
      expect(card.suit).toBe(Suit.HEARTS);
      expect(card.rank).toBe(14);
      expect(card.displayName).toBe('Ace of Hearts');
      expect(card.id).toBe('hearts_14');
    });

    it('should create face cards with correct names', () => {
      const jack = WizardDeck.createRegularCard(Suit.SPADES, 11);
      const queen = WizardDeck.createRegularCard(Suit.DIAMONDS, 12);
      const king = WizardDeck.createRegularCard(Suit.CLUBS, 13);
      
      expect(jack.displayName).toBe('Jack of Spades');
      expect(queen.displayName).toBe('Queen of Diamonds');
      expect(king.displayName).toBe('King of Clubs');
    });
  });

  describe('createWizardCard', () => {
    it('should create a Wizard card with correct properties', () => {
      const card = WizardDeck.createWizardCard(1);
      
      expect(card.type).toBe(WizardCardType.WIZARD);
      expect(card.suit).toBeUndefined();
      expect(card.rank).toBeUndefined();
      expect(card.displayName).toBe('Wizard');
      expect(card.id).toBe('wizard_1');
    });
  });

  describe('createJesterCard', () => {
    it('should create a Jester card with correct properties', () => {
      const card = WizardDeck.createJesterCard(2);
      
      expect(card.type).toBe(WizardCardType.JESTER);
      expect(card.suit).toBeUndefined();
      expect(card.rank).toBeUndefined();
      expect(card.displayName).toBe('Jester');
      expect(card.id).toBe('jester_2');
    });
  });

  describe('dealCards', () => {
    it('should deal correct number of cards to each player', () => {
      const deck = WizardDeck.createShuffledDeck();
      const result = WizardDeck.dealCards(deck, 4, 3);
      
      expect(result.hands).toHaveLength(4);
      result.hands.forEach(hand => {
        expect(hand).toHaveLength(3);
      });
    });

    it('should reveal a trump card', () => {
      const deck = WizardDeck.createShuffledDeck();
      const result = WizardDeck.dealCards(deck, 4, 3);
      
      expect(result.trumpCard).toBeDefined();
    });

    it('should return remaining deck', () => {
      const deck = WizardDeck.createShuffledDeck();
      const result = WizardDeck.dealCards(deck, 4, 3);
      
      // 60 - (4 players * 3 cards) - 1 trump card = 47 remaining
      expect(result.remainingDeck).toHaveLength(47);
    });

    it('should throw error if not enough cards', () => {
      const deck = WizardDeck.createShuffledDeck();
      
      expect(() => {
        WizardDeck.dealCards(deck, 6, 15); // Would need 91 cards
      }).toThrow('Not enough cards in deck');
    });
  });

  describe('utility methods', () => {
    let testDeck: WizardCard[];

    beforeEach(() => {
      testDeck = WizardDeck.createDeck();
    });

    describe('getCardsByType', () => {
      it('should return all Wizards', () => {
        const wizards = WizardDeck.getCardsByType(testDeck, WizardCardType.WIZARD);
        expect(wizards).toHaveLength(4);
        wizards.forEach(card => {
          expect(card.type).toBe(WizardCardType.WIZARD);
        });
      });
    });

    describe('getCardsBySuit', () => {
      it('should return all Hearts', () => {
        const hearts = WizardDeck.getCardsBySuit(testDeck, Suit.HEARTS);
        expect(hearts).toHaveLength(13);
        hearts.forEach(card => {
          expect(card.suit).toBe(Suit.HEARTS);
        });
      });
    });

    describe('getCardsByRank', () => {
      it('should return all Aces', () => {
        const aces = WizardDeck.getCardsByRank(testDeck, 14);
        expect(aces).toHaveLength(4);
        aces.forEach(card => {
          expect(card.rank).toBe(14);
        });
      });
    });

    describe('findCardById', () => {
      it('should find existing card', () => {
        const card = WizardDeck.findCardById(testDeck, 'hearts_14');
        expect(card).toBeDefined();
        expect(card?.suit).toBe(Suit.HEARTS);
        expect(card?.rank).toBe(14);
      });

      it('should return undefined for non-existent card', () => {
        const card = WizardDeck.findCardById(testDeck, 'invalid_id');
        expect(card).toBeUndefined();
      });
    });

    describe('hasCard', () => {
      it('should return true for existing card', () => {
        expect(WizardDeck.hasCard(testDeck, 'wizard_1')).toBe(true);
      });

      it('should return false for non-existent card', () => {
        expect(WizardDeck.hasCard(testDeck, 'invalid_id')).toBe(false);
      });
    });

    describe('removeCard', () => {
      it('should remove specified card', () => {
        const originalLength = testDeck.length;
        const filtered = WizardDeck.removeCard(testDeck, 'hearts_14');
        
        expect(filtered).toHaveLength(originalLength - 1);
        expect(WizardDeck.hasCard(filtered, 'hearts_14')).toBe(false);
      });
    });
  });

  describe('sortCards', () => {
    it('should sort cards with Wizards first, Jesters last', () => {
      const unsortedCards = [
        WizardDeck.createJesterCard(1),
        WizardDeck.createRegularCard(Suit.HEARTS, 5),
        WizardDeck.createWizardCard(1),
        WizardDeck.createRegularCard(Suit.SPADES, 2),
      ];

      const sorted = WizardDeck.sortCards(unsortedCards);
      
      expect(sorted[0].type).toBe(WizardCardType.WIZARD);
      expect(sorted[sorted.length - 1].type).toBe(WizardCardType.JESTER);
    });
  });

  describe('getDeckStats', () => {
    it('should return correct statistics', () => {
      const deck = WizardDeck.createDeck();
      const stats = WizardDeck.getDeckStats(deck);
      
      expect(stats.total).toBe(60);
      expect(stats.wizards).toBe(4);
      expect(stats.jesters).toBe(4);
      expect(stats.regular).toBe(52);
      expect(stats.bySuit[Suit.HEARTS]).toBe(13);
      expect(stats.bySuit[Suit.DIAMONDS]).toBe(13);
      expect(stats.bySuit[Suit.CLUBS]).toBe(13);
      expect(stats.bySuit[Suit.SPADES]).toBe(13);
    });
  });

  describe('validateDeck', () => {
    it('should validate a correct deck', () => {
      const deck = WizardDeck.createDeck();
      const validation = WizardDeck.validateDeck(deck);
      
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should detect incorrect deck size', () => {
      const deck = WizardDeck.createDeck().slice(0, 59);
      const validation = WizardDeck.validateDeck(deck);
      
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Wizard deck must have exactly 60 cards (currently 59)');
    });

    it('should detect missing Wizards', () => {
      const deck = WizardDeck.createDeck().filter(c => c.type !== WizardCardType.WIZARD);
      const validation = WizardDeck.validateDeck(deck);
      
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Must have exactly 4 Wizards (currently 0)');
    });

    it('should detect missing suit cards', () => {
      const deck = WizardDeck.createDeck().filter(c => c.suit !== Suit.HEARTS);
      const validation = WizardDeck.validateDeck(deck);
      
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Must have exactly 13 hearts cards (currently 0)');
    });
  });

  describe('card display utilities', () => {
    describe('getCardColor', () => {
      it('should return red for Hearts and Diamonds', () => {
        const heartCard = WizardDeck.createRegularCard(Suit.HEARTS, 5);
        const diamondCard = WizardDeck.createRegularCard(Suit.DIAMONDS, 10);
        
        expect(WizardDeck.getCardColor(heartCard)).toBe('red');
        expect(WizardDeck.getCardColor(diamondCard)).toBe('red');
      });

      it('should return black for Clubs and Spades', () => {
        const clubCard = WizardDeck.createRegularCard(Suit.CLUBS, 7);
        const spadeCard = WizardDeck.createRegularCard(Suit.SPADES, 12);
        
        expect(WizardDeck.getCardColor(clubCard)).toBe('black');
        expect(WizardDeck.getCardColor(spadeCard)).toBe('black');
      });

      it('should return special for Wizards and Jesters', () => {
        const wizard = WizardDeck.createWizardCard(1);
        const jester = WizardDeck.createJesterCard(1);
        
        expect(WizardDeck.getCardColor(wizard)).toBe('special');
        expect(WizardDeck.getCardColor(jester)).toBe('special');
      });
    });

    describe('getCardSymbol', () => {
      it('should return correct suit symbols', () => {
        const heartCard = WizardDeck.createRegularCard(Suit.HEARTS, 5);
        const diamondCard = WizardDeck.createRegularCard(Suit.DIAMONDS, 10);
        const clubCard = WizardDeck.createRegularCard(Suit.CLUBS, 7);
        const spadeCard = WizardDeck.createRegularCard(Suit.SPADES, 12);
        
        expect(WizardDeck.getCardSymbol(heartCard)).toBe('♥️');
        expect(WizardDeck.getCardSymbol(diamondCard)).toBe('♦️');
        expect(WizardDeck.getCardSymbol(clubCard)).toBe('♣️');
        expect(WizardDeck.getCardSymbol(spadeCard)).toBe('♠️');
      });

      it('should return special symbols for Wizards and Jesters', () => {
        const wizard = WizardDeck.createWizardCard(1);
        const jester = WizardDeck.createJesterCard(1);
        
        expect(WizardDeck.getCardSymbol(wizard)).toBe('🧙‍♂️');
        expect(WizardDeck.getCardSymbol(jester)).toBe('🃏');
      });
    });
  });
});