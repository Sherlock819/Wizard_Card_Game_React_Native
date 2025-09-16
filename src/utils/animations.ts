import { Animated, Easing } from "react-native";

export interface AnimationConfig {
  duration?: number;
  delay?: number;
  easing?: (value: number) => number;
  useNativeDriver?: boolean;
}

export interface CardPosition {
  x: number;
  y: number;
  rotation?: number;
  scale?: number;
}

export interface DealingAnimationConfig extends AnimationConfig {
  staggerDelay?: number;
  cardCount?: number;
  fromPosition: CardPosition;
  toPositions: CardPosition[];
}

export interface TrumpRevealConfig extends AnimationConfig {
  flipDuration?: number;
  scaleDuration?: number;
  glowDuration?: number;
}

export interface TrickCollectionConfig extends AnimationConfig {
  gatherDuration?: number;
  moveDuration?: number;
  stackOffset?: number;
}

export class WizardAnimations {
  // Default animation configurations
  static readonly DEFAULT_DURATION = 300;
  static readonly DEFAULT_STAGGER_DELAY = 100;
  static readonly DEFAULT_EASING = Easing.out(Easing.cubic);

  /**
   * Creates a staggered card dealing animation
   */
  static createDealingAnimation(
    animatedValues: Animated.ValueXY[],
    config: DealingAnimationConfig
  ): Animated.CompositeAnimation {
    const {
      duration = this.DEFAULT_DURATION,
      delay = 0,
      staggerDelay = this.DEFAULT_STAGGER_DELAY,
      easing = this.DEFAULT_EASING,
      useNativeDriver = true,
      fromPosition,
      toPositions,
    } = config;

    const animations = animatedValues.map((animatedValue, index) => {
      const toPosition = toPositions[index] || toPositions[0];

      // Set initial position
      animatedValue.setValue(fromPosition);

      return Animated.timing(animatedValue, {
        toValue: toPosition,
        duration,
        delay: delay + index * staggerDelay,
        easing,
        useNativeDriver,
      });
    });

    return Animated.parallel(animations);
  }

  /**
   * Creates a card shuffle animation
   */
  static createShuffleAnimation(
    animatedValue: Animated.Value,
    config: AnimationConfig = {}
  ): Animated.CompositeAnimation {
    const {
      duration = 800,
      easing = Easing.inOut(Easing.ease),
      useNativeDriver = true,
    } = config;

    const shuffleSequence = [
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: duration / 4,
        easing,
        useNativeDriver,
      }),
      Animated.timing(animatedValue, {
        toValue: -1,
        duration: duration / 2,
        easing,
        useNativeDriver,
      }),
      Animated.timing(animatedValue, {
        toValue: 0,
        duration: duration / 4,
        easing,
        useNativeDriver,
      }),
    ];

    return Animated.sequence(shuffleSequence);
  }

  /**
   * Creates a trump card reveal animation with flip and glow effects
   */
  static createTrumpRevealAnimation(
    flipValue: Animated.Value,
    scaleValue: Animated.Value,
    glowValue: Animated.Value,
    config: TrumpRevealConfig = {}
  ): Animated.CompositeAnimation {
    const {
      flipDuration = 600,
      scaleDuration = 400,
      glowDuration = 1000,
      delay = 0,
      easing = this.DEFAULT_EASING,
      useNativeDriver = true,
    } = config;

    // Reset values
    flipValue.setValue(0);
    scaleValue.setValue(1);
    glowValue.setValue(0);

    const flipAnimation = Animated.timing(flipValue, {
      toValue: 1,
      duration: flipDuration,
      delay,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver,
    });

    const scaleAnimation = Animated.sequence([
      Animated.timing(scaleValue, {
        toValue: 1.2,
        duration: scaleDuration / 2,
        delay: delay + flipDuration / 2,
        easing,
        useNativeDriver,
      }),
      Animated.timing(scaleValue, {
        toValue: 1,
        duration: scaleDuration / 2,
        easing,
        useNativeDriver,
      }),
    ]);

    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(glowValue, {
          toValue: 1,
          duration: glowDuration / 2,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
        Animated.timing(glowValue, {
          toValue: 0,
          duration: glowDuration / 2,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
      ]),
      { iterations: 3 }
    );

    return Animated.parallel([flipAnimation, scaleAnimation, glowAnimation]);
  }

  /**
   * Creates a card play animation from hand to trick area
   */
  static createCardPlayAnimation(
    animatedValue: Animated.ValueXY,
    rotationValue: Animated.Value,
    fromPosition: CardPosition,
    toPosition: CardPosition,
    config: AnimationConfig = {}
  ): Animated.CompositeAnimation {
    const {
      duration = 500,
      delay = 0,
      easing = Easing.out(Easing.back(1.2)),
      useNativeDriver = true,
    } = config;

    // Set initial position and rotation
    animatedValue.setValue(fromPosition);
    rotationValue.setValue(fromPosition.rotation || 0);

    const moveAnimation = Animated.timing(animatedValue, {
      toValue: toPosition,
      duration,
      delay,
      easing,
      useNativeDriver,
    });

    const rotateAnimation = Animated.timing(rotationValue, {
      toValue: toPosition.rotation || 0,
      duration,
      delay,
      easing,
      useNativeDriver,
    });

    return Animated.parallel([moveAnimation, rotateAnimation]);
  }

  /**
   * Creates a trick collection animation
   */
  static createTrickCollectionAnimation(
    animatedValues: Animated.ValueXY[],
    winnerPosition: CardPosition,
    config: TrickCollectionConfig = {}
  ): Animated.CompositeAnimation {
    const {
      gatherDuration = 400,
      moveDuration = 600,
      delay = 0,
      stackOffset = 2,
      easing = this.DEFAULT_EASING,
      useNativeDriver = true,
    } = config;

    // First, gather cards to center
    const centerPosition = {
      x: winnerPosition.x,
      y: winnerPosition.y - 50,
    };

    const gatherAnimations = animatedValues.map((animatedValue, index) =>
      Animated.timing(animatedValue, {
        toValue: {
          x: centerPosition.x + index * stackOffset,
          y: centerPosition.y + index * stackOffset,
        },
        duration: gatherDuration,
        delay: delay + index * 50,
        easing,
        useNativeDriver,
      })
    );

    // Then move to winner's position
    const moveAnimations = animatedValues.map((animatedValue, index) =>
      Animated.timing(animatedValue, {
        toValue: {
          x: winnerPosition.x + index * stackOffset,
          y: winnerPosition.y + index * stackOffset,
        },
        duration: moveDuration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      })
    );

    return Animated.sequence([
      Animated.parallel(gatherAnimations),
      Animated.parallel(moveAnimations),
    ]);
  }

  /**
   * Creates a score update animation with bounce effect
   */
  static createScoreUpdateAnimation(
    scaleValue: Animated.Value,
    opacityValue: Animated.Value,
    config: AnimationConfig = {}
  ): Animated.CompositeAnimation {
    const { duration = 600, delay = 0, useNativeDriver = true } = config;

    // Reset values
    scaleValue.setValue(1);
    opacityValue.setValue(1);

    const scaleAnimation = Animated.sequence([
      Animated.timing(scaleValue, {
        toValue: 1.3,
        duration: duration / 3,
        delay,
        easing: Easing.out(Easing.back(2)),
        useNativeDriver,
      }),
      Animated.timing(scaleValue, {
        toValue: 1,
        duration: (duration * 2) / 3,
        easing: Easing.out(Easing.bounce),
        useNativeDriver,
      }),
    ]);

    const pulseAnimation = Animated.sequence([
      Animated.timing(opacityValue, {
        toValue: 0.7,
        duration: duration / 4,
        delay,
        useNativeDriver,
      }),
      Animated.timing(opacityValue, {
        toValue: 1,
        duration: duration / 4,
        useNativeDriver,
      }),
      Animated.timing(opacityValue, {
        toValue: 0.8,
        duration: duration / 4,
        useNativeDriver,
      }),
      Animated.timing(opacityValue, {
        toValue: 1,
        duration: duration / 4,
        useNativeDriver,
      }),
    ]);

    return Animated.parallel([scaleAnimation, pulseAnimation]);
  }

  /**
   * Creates a phase transition animation
   */
  static createPhaseTransitionAnimation(
    fadeValue: Animated.Value,
    slideValue: Animated.Value,
    config: AnimationConfig = {}
  ): Animated.CompositeAnimation {
    const {
      duration = 800,
      delay = 0,
      easing = this.DEFAULT_EASING,
      useNativeDriver = true,
    } = config;

    // Reset values
    fadeValue.setValue(0);
    slideValue.setValue(-100);

    const fadeIn = Animated.timing(fadeValue, {
      toValue: 1,
      duration: duration / 2,
      delay: delay + duration / 4,
      easing,
      useNativeDriver,
    });

    const slideIn = Animated.timing(slideValue, {
      toValue: 0,
      duration: duration,
      delay,
      easing: Easing.out(Easing.back(1.5)),
      useNativeDriver,
    });

    return Animated.parallel([fadeIn, slideIn]);
  }

  /**
   * Creates a winner celebration animation
   */
  static createWinnerCelebrationAnimation(
    scaleValue: Animated.Value,
    rotationValue: Animated.Value,
    glowValue: Animated.Value,
    config: AnimationConfig = {}
  ): Animated.CompositeAnimation {
    const { duration = 2000, delay = 0, useNativeDriver = true } = config;

    // Reset values
    scaleValue.setValue(1);
    rotationValue.setValue(0);
    glowValue.setValue(0);

    const scaleAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleValue, {
          toValue: 1.1,
          duration: duration / 4,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
        Animated.timing(scaleValue, {
          toValue: 1,
          duration: duration / 4,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
      ]),
      { iterations: 4 }
    );

    const rotationAnimation = Animated.timing(rotationValue, {
      toValue: 360,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver,
    });

    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(glowValue, {
          toValue: 1,
          duration: duration / 8,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
        Animated.timing(glowValue, {
          toValue: 0,
          duration: duration / 8,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver,
        }),
      ]),
      { iterations: 8 }
    );

    return Animated.parallel([
      scaleAnimation,
      rotationAnimation,
      glowAnimation,
    ]);
  }

  /**
   * Utility function to create a spring animation
   */
  static createSpringAnimation(
    animatedValue: Animated.Value | Animated.ValueXY,
    toValue: any,
    config: {
      tension?: number;
      friction?: number;
      delay?: number;
      useNativeDriver?: boolean;
    } = {}
  ): Animated.CompositeAnimation {
    const {
      tension = 100,
      friction = 8,
      delay = 0,
      useNativeDriver = true,
    } = config;

    return Animated.spring(animatedValue, {
      toValue,
      tension,
      friction,
      delay,
      useNativeDriver,
    });
  }

  /**
   * Utility function to interpolate rotation values
   */
  static interpolateRotation(animatedValue: Animated.Value): any {
    return animatedValue.interpolate({
      inputRange: [0, 360],
      outputRange: ["0deg", "360deg"],
    });
  }

  /**
   * Utility function to interpolate flip values
   */
  static interpolateFlip(animatedValue: Animated.Value): {
    front: any;
    back: any;
  } {
    const frontInterpolate = animatedValue.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0, 90, 180],
    });

    const backInterpolate = animatedValue.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [180, 90, 0],
    });

    return {
      front: frontInterpolate,
      back: backInterpolate,
    };
  }

  /**
   * Utility function to create a stagger delay
   */
  static getStaggerDelay(
    index: number,
    baseDelay: number = 0,
    staggerAmount: number = 100
  ): number {
    return baseDelay + index * staggerAmount;
  }

  /**
   * Utility function to reset animated values
   */
  static resetAnimatedValues(
    values: (Animated.Value | Animated.ValueXY)[]
  ): void {
    values.forEach((value) => {
      if (value instanceof Animated.ValueXY) {
        value.setValue({ x: 0, y: 0 });
      } else {
        value.setValue(0);
      }
    });
  }
}
