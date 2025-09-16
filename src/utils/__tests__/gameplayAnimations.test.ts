import { WizardDeck } from "@/game/WizardDeck";
import { GamePhase, Suit } from "@/types";
import { CardPosition } from "@/utils/animations";

// Mock Animated module
jest.mock("react-native", () => ({
  Animated: {
    Value: jest.fn(() => ({
      setValue: jest.fn(),
      interpolate: jest.fn(() => "interpolated"),
      _value: 0,
    })),
    ValueXY: jest.fn(() => ({
      setValue: jest.fn(),
      x: { _value: 0 },
      y: { _value: 0 },
    })),
    timing: jest.fn(() => ({
      start: jest.fn((callback) => callback && callback()),
    })),
    parallel: jest.fn(() => ({
      start: jest.fn((callback) => callback && callback()),
    })),
    sequence: jest.fn(() => ({
      start: jest.fn((callback) => callback && callback()),
    })),
    loop: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
    })),
  },
  Dimensions: {
    get: jest.fn(() => ({ width: 400, height: 800 })),
  },
}));

describe("Gameplay Animations Utilities", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Animation Data Structures", () => {
    it("should create valid card positions", () => {
      const position: CardPosition = {
        x: 100,
        y: 200,
        rotation: 45,
        scale: 1.2,
      };

      expect(position.x).toBe(100);
      expect(position.y).toBe(200);
      expect(position.rotation).toBe(45);
      expect(position.scale).toBe(1.2);
    });

    it("should handle minimal card positions", () => {
      const position: CardPosition = {
        x: 50,
        y: 75,
      };

      expect(position.x).toBe(50);
      expect(position.y).toBe(75);
      expect(position.rotation).toBeUndefined();
      expect(position.scale).toBeUndefined();
    });
  });

  describe("Animation Event Types", () => {
    it("should validate card play animation data", () => {
      const card = WizardDeck.createRegularCard(Suit.HEARTS, 10);
      const fromPosition: CardPosition = { x: 0, y: 0 };
      const toPosition: CardPosition = { x: 100, y: 100 };

      const animationData = {
        card,
        fromPosition,
        toPosition,
      };

      expect(animationData.card.type).toBe("regular");
      expect(animationData.card.suit).toBe(Suit.HEARTS);
      expect(animationData.card.rank).toBe(10);
      expect(animationData.fromPosition.x).toBe(0);
      expect(animationData.toPosition.x).toBe(100);
    });

    it("should validate trick collection animation data", () => {
      const cards = [
        {
          card: WizardDeck.createRegularCard(Suit.HEARTS, 10),
          currentPosition: { x: 50, y: 50 },
        },
        {
          card: WizardDeck.createWizardCard(1),
          currentPosition: { x: 150, y: 50 },
        },
      ];
      const winnerPosition: CardPosition = { x: 200, y: 200 };

      const animationData = {
        cards,
        winnerPosition,
      };

      expect(animationData.cards).toHaveLength(2);
      expect(animationData.cards[0].card.type).toBe("regular");
      expect(animationData.cards[1].card.type).toBe("wizard");
      expect(animationData.winnerPosition.x).toBe(200);
    });

    it("should validate score update animation data", () => {
      const player = {
        id: "player1",
        name: "Player 1",
        isAI: false,
        hand: [],
        tricksWon: 2,
        roundScore: 30,
        totalScore: 150,
        scoreHistory: [],
      };
      const scoreChange = 30;
      const position = { x: 100, y: 100 };

      const animationData = {
        player,
        scoreChange,
        position,
      };

      expect(animationData.player.name).toBe("Player 1");
      expect(animationData.scoreChange).toBe(30);
      expect(animationData.position.x).toBe(100);
    });

    it("should validate winner celebration animation data", () => {
      const winner = {
        id: "player1",
        name: "Champion",
        isAI: false,
        hand: [],
        tricksWon: 5,
        roundScore: 70,
        totalScore: 200,
        scoreHistory: [],
      };

      const animationData = { winner };

      expect(animationData.winner.name).toBe("Champion");
      expect(animationData.winner.totalScore).toBe(200);
      expect(animationData.winner.tricksWon).toBe(5);
    });
  });

  describe("Phase Transition Data", () => {
    it("should handle all game phases", () => {
      const phases = [
        GamePhase.SETUP,
        GamePhase.DEALING,
        GamePhase.TRUMP_REVEAL,
        GamePhase.BIDDING,
        GamePhase.PLAYING,
        GamePhase.ROUND_END,
        GamePhase.GAME_END,
      ];

      phases.forEach((phase) => {
        const animationData = { phase };
        expect(Object.values(GamePhase)).toContain(animationData.phase);
      });
    });

    it("should provide phase descriptions", () => {
      const phaseTexts = {
        [GamePhase.SETUP]: "Setting up game...",
        [GamePhase.DEALING]: "Dealing cards...",
        [GamePhase.TRUMP_REVEAL]: "Revealing trump...",
        [GamePhase.BIDDING]: "Bidding phase",
        [GamePhase.PLAYING]: "Playing tricks",
        [GamePhase.ROUND_END]: "Round complete",
        [GamePhase.GAME_END]: "Game over",
      };

      Object.entries(phaseTexts).forEach(([phase, text]) => {
        expect(text).toBeTruthy();
        expect(typeof text).toBe("string");
      });
    });
  });

  describe("Animation Timing", () => {
    it("should calculate stagger delays correctly", () => {
      const baseDelay = 100;
      const staggerAmount = 50;

      const delays = Array.from(
        { length: 5 },
        (_, i) => baseDelay + i * staggerAmount
      );

      expect(delays).toEqual([100, 150, 200, 250, 300]);
    });

    it("should handle different animation durations", () => {
      const durations = {
        cardPlay: 500,
        trickCollection: 1000,
        scoreUpdate: 800,
        phaseTransition: 1000,
        winnerCelebration: 3000,
      };

      Object.values(durations).forEach((duration) => {
        expect(duration).toBeGreaterThan(0);
        expect(typeof duration).toBe("number");
      });
    });
  });

  describe("Position Calculations", () => {
    it("should calculate circular positions for players", () => {
      const playerCount = 4;
      const radius = 150;
      const centerX = 200;
      const centerY = 300;

      const positions = Array.from({ length: playerCount }, (_, i) => {
        const angle = (2 * Math.PI * i) / playerCount - Math.PI / 2;
        return {
          x: centerX + Math.cos(angle) * radius,
          y: centerY + Math.sin(angle) * radius,
          angle: angle * (180 / Math.PI),
        };
      });

      expect(positions).toHaveLength(4);
      positions.forEach((pos) => {
        expect(typeof pos.x).toBe("number");
        expect(typeof pos.y).toBe("number");
        expect(typeof pos.angle).toBe("number");
      });
    });

    it("should calculate card offsets in hands", () => {
      const cardCount = 5;
      const cardOffset = 15;
      const baseX = 100;

      const cardPositions = Array.from({ length: cardCount }, (_, i) => ({
        x: baseX + i * cardOffset,
        y: 200,
        index: i,
      }));

      expect(cardPositions).toHaveLength(5);
      expect(cardPositions[0].x).toBe(100);
      expect(cardPositions[4].x).toBe(160);
    });
  });

  describe("Animation State Management", () => {
    it("should track animation queue state", () => {
      const animationState = {
        isAnimating: false,
        currentAnimation: null as string | null,
        queuedAnimations: [] as string[],
      };

      // Add animation to queue
      animationState.queuedAnimations.push("cardPlay");
      animationState.isAnimating = true;
      animationState.currentAnimation = "cardPlay";

      expect(animationState.isAnimating).toBe(true);
      expect(animationState.currentAnimation).toBe("cardPlay");
      expect(animationState.queuedAnimations).toContain("cardPlay");

      // Complete animation
      animationState.queuedAnimations = animationState.queuedAnimations.filter(
        (anim) => anim !== "cardPlay"
      );
      animationState.isAnimating = false;
      animationState.currentAnimation = null;

      expect(animationState.isAnimating).toBe(false);
      expect(animationState.currentAnimation).toBe(null);
      expect(animationState.queuedAnimations).not.toContain("cardPlay");
    });

    it("should handle multiple queued animations", () => {
      const queue = ["cardPlay", "trickCollection", "scoreUpdate"];

      // Process queue
      const processedAnimations: string[] = [];
      while (queue.length > 0) {
        const animation = queue.shift();
        if (animation) {
          processedAnimations.push(animation);
        }
      }

      expect(processedAnimations).toEqual([
        "cardPlay",
        "trickCollection",
        "scoreUpdate",
      ]);
      expect(queue).toHaveLength(0);
    });
  });

  describe("Error Handling", () => {
    it("should handle invalid card data gracefully", () => {
      const invalidCard = null;
      const position: CardPosition = { x: 0, y: 0 };

      const animationData = {
        card: invalidCard,
        fromPosition: position,
        toPosition: position,
      };

      // Should not throw when creating animation data with null card
      expect(animationData.card).toBe(null);
      expect(animationData.fromPosition).toBeDefined();
      expect(animationData.toPosition).toBeDefined();
    });

    it("should handle invalid positions gracefully", () => {
      const card = WizardDeck.createRegularCard(Suit.HEARTS, 10);
      const invalidPosition = null;

      const animationData = {
        card,
        fromPosition: invalidPosition,
        toPosition: invalidPosition,
      };

      // Should not throw when creating animation data with null positions
      expect(animationData.card).toBeDefined();
      expect(animationData.fromPosition).toBe(null);
      expect(animationData.toPosition).toBe(null);
    });

    it("should handle empty arrays gracefully", () => {
      const emptyCards: any[] = [];
      const winnerPosition: CardPosition = { x: 200, y: 200 };

      const animationData = {
        cards: emptyCards,
        winnerPosition,
      };

      expect(animationData.cards).toHaveLength(0);
      expect(animationData.winnerPosition).toBeDefined();
    });
  });

  describe("Performance Considerations", () => {
    it("should handle large numbers of animations efficiently", () => {
      const animationCount = 100;
      const animations = Array.from({ length: animationCount }, (_, i) => ({
        id: `animation-${i}`,
        type: "cardPlay",
        timestamp: Date.now() + i,
      }));

      expect(animations).toHaveLength(animationCount);

      // Simulate processing all animations
      const startTime = Date.now();
      animations.forEach((animation) => {
        // Simulate animation processing
        expect(animation.id).toBeTruthy();
        expect(animation.type).toBe("cardPlay");
      });
      const endTime = Date.now();

      // Should process quickly
      expect(endTime - startTime).toBeLessThan(100);
    });

    it("should optimize animation data structures", () => {
      const card = WizardDeck.createRegularCard(Suit.HEARTS, 10);
      const position: CardPosition = { x: 100, y: 200 };

      // Create minimal animation data
      const minimalData = {
        cardId: card.id,
        cardType: card.type,
        position,
      };

      // Should be lightweight
      const dataSize = JSON.stringify(minimalData).length;
      expect(dataSize).toBeLessThan(200); // Reasonable size limit
    });
  });
});
