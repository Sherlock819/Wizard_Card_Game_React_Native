import { Animated } from "react-native";
import { WizardAnimations } from "../animations";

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
      start: jest.fn(),
    })),
    spring: jest.fn(() => ({
      start: jest.fn(),
    })),
    parallel: jest.fn(() => ({
      start: jest.fn(),
    })),
    sequence: jest.fn(() => ({
      start: jest.fn(),
    })),
    loop: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
    })),
  },
  Easing: {
    out: jest.fn((fn) => fn),
    inOut: jest.fn((fn) => fn),
    cubic: jest.fn(),
    back: jest.fn(() => jest.fn()),
    bounce: jest.fn(),
    ease: jest.fn(),
    sine: jest.fn(),
  },
}));

describe("WizardAnimations", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createDealingAnimation", () => {
    it("should create dealing animation with correct parameters", () => {
      const animatedValues = [new Animated.ValueXY(), new Animated.ValueXY()];
      const config = {
        fromPosition: { x: 0, y: 0 },
        toPositions: [
          { x: 100, y: 100 },
          { x: 200, y: 200 },
        ],
        duration: 500,
        staggerDelay: 100,
      };

      const animation = WizardAnimations.createDealingAnimation(
        animatedValues,
        config
      );

      expect(Animated.timing).toHaveBeenCalledTimes(2);
      expect(Animated.parallel).toHaveBeenCalledWith(expect.any(Array));
      expect(animation).toBeDefined();
    });

    it("should use default values when config is minimal", () => {
      const animatedValues = [new Animated.ValueXY()];
      const config = {
        fromPosition: { x: 0, y: 0 },
        toPositions: [{ x: 100, y: 100 }],
      };

      WizardAnimations.createDealingAnimation(animatedValues, config);

      expect(Animated.timing).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          duration: WizardAnimations.DEFAULT_DURATION,
          delay: WizardAnimations.DEFAULT_STAGGER_DELAY * 0, // First card has no stagger
          useNativeDriver: true,
        })
      );
    });

    it("should handle empty animated values array", () => {
      const config = {
        fromPosition: { x: 0, y: 0 },
        toPositions: [{ x: 100, y: 100 }],
      };

      const animation = WizardAnimations.createDealingAnimation([], config);

      expect(Animated.parallel).toHaveBeenCalledWith([]);
      expect(animation).toBeDefined();
    });
  });

  describe("createShuffleAnimation", () => {
    it("should create shuffle animation sequence", () => {
      const animatedValue = new Animated.Value(0);
      const config = { duration: 800 };

      const animation = WizardAnimations.createShuffleAnimation(
        animatedValue,
        config
      );

      expect(Animated.timing).toHaveBeenCalledTimes(3); // Three phases of shuffle
      expect(Animated.sequence).toHaveBeenCalledWith(expect.any(Array));
      expect(animation).toBeDefined();
    });

    it("should use default config when none provided", () => {
      const animatedValue = new Animated.Value(0);

      WizardAnimations.createShuffleAnimation(animatedValue);

      expect(Animated.timing).toHaveBeenCalledWith(
        animatedValue,
        expect.objectContaining({
          duration: 800 / 4, // First phase duration
          useNativeDriver: true,
        })
      );
    });
  });

  describe("createTrumpRevealAnimation", () => {
    it("should create trump reveal animation with all effects", () => {
      const flipValue = new Animated.Value(0);
      const scaleValue = new Animated.Value(1);
      const glowValue = new Animated.Value(0);

      const animation = WizardAnimations.createTrumpRevealAnimation(
        flipValue,
        scaleValue,
        glowValue
      );

      expect(flipValue.setValue).toHaveBeenCalledWith(0);
      expect(scaleValue.setValue).toHaveBeenCalledWith(1);
      expect(glowValue.setValue).toHaveBeenCalledWith(0);
      expect(Animated.parallel).toHaveBeenCalled();
      expect(animation).toBeDefined();
    });

    it("should handle custom config", () => {
      const flipValue = new Animated.Value(0);
      const scaleValue = new Animated.Value(1);
      const glowValue = new Animated.Value(0);
      const config = {
        flipDuration: 1000,
        scaleDuration: 800,
        glowDuration: 1500,
        delay: 200,
      };

      WizardAnimations.createTrumpRevealAnimation(
        flipValue,
        scaleValue,
        glowValue,
        config
      );

      expect(Animated.timing).toHaveBeenCalledWith(
        flipValue,
        expect.objectContaining({
          duration: 1000,
          delay: 200,
        })
      );
    });
  });

  describe("createCardPlayAnimation", () => {
    it("should create card play animation", () => {
      const positionValue = new Animated.ValueXY();
      const rotationValue = new Animated.Value(0);
      const fromPosition = { x: 0, y: 0, rotation: 0 };
      const toPosition = { x: 100, y: 100, rotation: 45 };

      const animation = WizardAnimations.createCardPlayAnimation(
        positionValue,
        rotationValue,
        fromPosition,
        toPosition
      );

      expect(positionValue.setValue).toHaveBeenCalledWith(fromPosition);
      expect(rotationValue.setValue).toHaveBeenCalledWith(0);
      expect(Animated.parallel).toHaveBeenCalled();
      expect(animation).toBeDefined();
    });

    it("should handle missing rotation values", () => {
      const positionValue = new Animated.ValueXY();
      const rotationValue = new Animated.Value(0);
      const fromPosition = { x: 0, y: 0 };
      const toPosition = { x: 100, y: 100 };

      WizardAnimations.createCardPlayAnimation(
        positionValue,
        rotationValue,
        fromPosition,
        toPosition
      );

      expect(rotationValue.setValue).toHaveBeenCalledWith(0);
      expect(Animated.timing).toHaveBeenCalledWith(
        rotationValue,
        expect.objectContaining({
          toValue: 0, // Default rotation
        })
      );
    });
  });

  describe("createTrickCollectionAnimation", () => {
    it("should create trick collection animation sequence", () => {
      const animatedValues = [new Animated.ValueXY(), new Animated.ValueXY()];
      const winnerPosition = { x: 200, y: 200 };

      const animation = WizardAnimations.createTrickCollectionAnimation(
        animatedValues,
        winnerPosition
      );

      expect(Animated.sequence).toHaveBeenCalled();
      expect(Animated.parallel).toHaveBeenCalledTimes(2); // Gather and move phases
      expect(animation).toBeDefined();
    });

    it("should handle custom stack offset", () => {
      const animatedValues = [new Animated.ValueXY()];
      const winnerPosition = { x: 200, y: 200 };
      const config = { stackOffset: 5 };

      WizardAnimations.createTrickCollectionAnimation(
        animatedValues,
        winnerPosition,
        config
      );

      expect(Animated.timing).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          toValue: expect.objectContaining({
            x: expect.any(Number),
            y: expect.any(Number),
          }),
        })
      );
    });
  });

  describe("createScoreUpdateAnimation", () => {
    it("should create score update animation with bounce effect", () => {
      const scaleValue = new Animated.Value(1);
      const opacityValue = new Animated.Value(1);

      const animation = WizardAnimations.createScoreUpdateAnimation(
        scaleValue,
        opacityValue
      );

      expect(scaleValue.setValue).toHaveBeenCalledWith(1);
      expect(opacityValue.setValue).toHaveBeenCalledWith(1);
      expect(Animated.parallel).toHaveBeenCalled();
      expect(animation).toBeDefined();
    });
  });

  describe("createPhaseTransitionAnimation", () => {
    it("should create phase transition animation", () => {
      const fadeValue = new Animated.Value(0);
      const slideValue = new Animated.Value(-100);

      const animation = WizardAnimations.createPhaseTransitionAnimation(
        fadeValue,
        slideValue
      );

      expect(fadeValue.setValue).toHaveBeenCalledWith(0);
      expect(slideValue.setValue).toHaveBeenCalledWith(-100);
      expect(Animated.parallel).toHaveBeenCalled();
      expect(animation).toBeDefined();
    });
  });

  describe("createWinnerCelebrationAnimation", () => {
    it("should create winner celebration animation with multiple effects", () => {
      const scaleValue = new Animated.Value(1);
      const rotationValue = new Animated.Value(0);
      const glowValue = new Animated.Value(0);

      const animation = WizardAnimations.createWinnerCelebrationAnimation(
        scaleValue,
        rotationValue,
        glowValue
      );

      expect(scaleValue.setValue).toHaveBeenCalledWith(1);
      expect(rotationValue.setValue).toHaveBeenCalledWith(0);
      expect(glowValue.setValue).toHaveBeenCalledWith(0);
      expect(Animated.parallel).toHaveBeenCalled();
      expect(animation).toBeDefined();
    });
  });

  describe("createSpringAnimation", () => {
    it("should create spring animation with default config", () => {
      const animatedValue = new Animated.Value(0);
      const toValue = 100;

      const animation = WizardAnimations.createSpringAnimation(
        animatedValue,
        toValue
      );

      expect(Animated.spring).toHaveBeenCalledWith(
        animatedValue,
        expect.objectContaining({
          toValue: 100,
          tension: 100,
          friction: 8,
          delay: 0,
          useNativeDriver: true,
        })
      );
      expect(animation).toBeDefined();
    });

    it("should handle custom spring config", () => {
      const animatedValue = new Animated.ValueXY();
      const toValue = { x: 50, y: 75 };
      const config = {
        tension: 200,
        friction: 10,
        delay: 100,
        useNativeDriver: false,
      };

      WizardAnimations.createSpringAnimation(animatedValue, toValue, config);

      expect(Animated.spring).toHaveBeenCalledWith(
        animatedValue,
        expect.objectContaining({
          toValue: { x: 50, y: 75 },
          tension: 200,
          friction: 10,
          delay: 100,
          useNativeDriver: false,
        })
      );
    });
  });

  describe("interpolateRotation", () => {
    it("should create rotation interpolation", () => {
      const animatedValue = new Animated.Value(0);
      const mockInterpolate = jest.fn(() => "rotationInterpolation");
      (animatedValue as any).interpolate = mockInterpolate;

      const result = WizardAnimations.interpolateRotation(animatedValue);

      expect(mockInterpolate).toHaveBeenCalledWith({
        inputRange: [0, 360],
        outputRange: ["0deg", "360deg"],
      });
      expect(result).toBe("rotationInterpolation");
    });
  });

  describe("interpolateFlip", () => {
    it("should create flip interpolations for front and back", () => {
      const animatedValue = new Animated.Value(0);
      const mockInterpolate = jest
        .fn()
        .mockReturnValueOnce("frontInterpolation")
        .mockReturnValueOnce("backInterpolation");
      (animatedValue as any).interpolate = mockInterpolate;

      const result = WizardAnimations.interpolateFlip(animatedValue);

      expect(mockInterpolate).toHaveBeenCalledTimes(2);
      expect(mockInterpolate).toHaveBeenNthCalledWith(1, {
        inputRange: [0, 0.5, 1],
        outputRange: [0, 90, 180],
      });
      expect(mockInterpolate).toHaveBeenNthCalledWith(2, {
        inputRange: [0, 0.5, 1],
        outputRange: [180, 90, 0],
      });
      expect(result).toEqual({
        front: "frontInterpolation",
        back: "backInterpolation",
      });
    });
  });

  describe("getStaggerDelay", () => {
    it("should calculate stagger delay correctly", () => {
      expect(WizardAnimations.getStaggerDelay(0)).toBe(0);
      expect(WizardAnimations.getStaggerDelay(1)).toBe(100);
      expect(WizardAnimations.getStaggerDelay(2, 50, 200)).toBe(450);
    });
  });

  describe("resetAnimatedValues", () => {
    it("should reset all animated values", () => {
      const value1 = new Animated.Value(0);
      const value2 = new Animated.ValueXY();

      // Mock the instanceof check
      Object.setPrototypeOf(value2, Animated.ValueXY.prototype);

      const values = [value1, value2];

      WizardAnimations.resetAnimatedValues(values);

      expect(value1.setValue).toHaveBeenCalledWith(0);
      expect(value2.setValue).toHaveBeenCalledWith({ x: 0, y: 0 });
    });

    it("should handle empty array", () => {
      expect(() => WizardAnimations.resetAnimatedValues([])).not.toThrow();
    });
  });

  describe("Constants", () => {
    it("should have correct default values", () => {
      expect(WizardAnimations.DEFAULT_DURATION).toBe(300);
      expect(WizardAnimations.DEFAULT_STAGGER_DELAY).toBe(100);
      expect(WizardAnimations.DEFAULT_EASING).toBeDefined();
    });
  });
});
