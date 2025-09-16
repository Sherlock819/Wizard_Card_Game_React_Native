import { useRef, useCallback, useState } from "react";
import { Animated } from "react-native";
import { WizardCard, WizardPlayer, GamePhase } from "@/types";
import { CardPosition } from "@/utils/animations";

export interface AnimationState {
  isAnimating: boolean;
  currentAnimation: string | null;
  queuedAnimations: string[];
}

export interface GameplayAnimationCallbacks {
  onCardPlay: (
    card: WizardCard,
    fromPosition: CardPosition,
    toPosition: CardPosition
  ) => Promise<void>;
  onTrickCollection: (
    cards: WizardCard[],
    winnerPosition: CardPosition
  ) => Promise<void>;
  onScoreUpdate: (player: WizardPlayer, scoreChange: number) => Promise<void>;
  onPhaseTransition: (newPhase: GamePhase) => Promise<void>;
  onWinnerCelebration: (winner: WizardPlayer) => Promise<void>;
}

export const useGameplayAnimations = () => {
  const [animationState, setAnimationState] = useState<AnimationState>({
    isAnimating: false,
    currentAnimation: null,
    queuedAnimations: [],
  });

  const animationQueue = useRef<Array<() => Promise<void>>>([]);
  const isProcessingQueue = useRef(false);

  // Process animation queue
  const processAnimationQueue = useCallback(async () => {
    if (isProcessingQueue.current || animationQueue.current.length === 0) {
      return;
    }

    isProcessingQueue.current = true;
    setAnimationState((prev) => ({ ...prev, isAnimating: true }));

    while (animationQueue.current.length > 0) {
      const animation = animationQueue.current.shift();
      if (animation) {
        try {
          await animation();
        } catch (error) {
          console.error("Animation error:", error);
        }
      }
    }

    isProcessingQueue.current = false;
    setAnimationState({
      isAnimating: false,
      currentAnimation: null,
      queuedAnimations: [],
    });
  }, []);

  // Add animation to queue
  const queueAnimation = useCallback(
    (animationName: string, animationFn: () => Promise<void>) => {
      animationQueue.current.push(animationFn);
      setAnimationState((prev) => ({
        ...prev,
        queuedAnimations: [...prev.queuedAnimations, animationName],
      }));
      processAnimationQueue();
    },
    [processAnimationQueue]
  );

  // Card play animation
  const animateCardPlay = useCallback(
    (
      card: WizardCard,
      fromPosition: CardPosition,
      toPosition: CardPosition,
      duration: number = 500
    ): Promise<void> => {
      return new Promise((resolve) => {
        queueAnimation("cardPlay", async () => {
          setAnimationState((prev) => ({
            ...prev,
            currentAnimation: "cardPlay",
          }));

          // Create animation
          const positionValue = new Animated.ValueXY(fromPosition);
          const rotationValue = new Animated.Value(fromPosition.rotation || 0);

          const animation = Animated.parallel([
            Animated.timing(positionValue, {
              toValue: toPosition,
              duration,
              useNativeDriver: true,
            }),
            Animated.timing(rotationValue, {
              toValue: toPosition.rotation || 0,
              duration,
              useNativeDriver: true,
            }),
          ]);

          animation.start(() => {
            resolve();
          });
        });
      });
    },
    [queueAnimation]
  );

  // Trick collection animation
  const animateTrickCollection = useCallback(
    (
      cards: Array<{ card: WizardCard; position: CardPosition }>,
      winnerPosition: CardPosition,
      duration: number = 1000
    ): Promise<void> => {
      return new Promise((resolve) => {
        queueAnimation("trickCollection", async () => {
          setAnimationState((prev) => ({
            ...prev,
            currentAnimation: "trickCollection",
          }));

          // Create collection animations
          const animations = cards.map((cardData, index) => {
            const positionValue = new Animated.ValueXY(cardData.position);

            return Animated.sequence([
              // First gather to center
              Animated.timing(positionValue, {
                toValue: {
                  x: winnerPosition.x,
                  y: winnerPosition.y - 50,
                },
                duration: duration / 2,
                delay: index * 100,
                useNativeDriver: true,
              }),
              // Then move to winner position
              Animated.timing(positionValue, {
                toValue: {
                  x: winnerPosition.x + index * 2,
                  y: winnerPosition.y + index * 2,
                },
                duration: duration / 2,
                useNativeDriver: true,
              }),
            ]);
          });

          Animated.parallel(animations).start(() => {
            resolve();
          });
        });
      });
    },
    [queueAnimation]
  );

  // Score update animation
  const animateScoreUpdate = useCallback(
    (
      player: WizardPlayer,
      scoreChange: number,
      position: { x: number; y: number },
      duration: number = 800
    ): Promise<void> => {
      return new Promise((resolve) => {
        queueAnimation("scoreUpdate", async () => {
          setAnimationState((prev) => ({
            ...prev,
            currentAnimation: "scoreUpdate",
          }));

          const scaleValue = new Animated.Value(1);
          const opacityValue = new Animated.Value(1);
          const slideValue = new Animated.Value(0);

          const animation = Animated.parallel([
            Animated.sequence([
              Animated.timing(scaleValue, {
                toValue: 1.3,
                duration: duration / 3,
                useNativeDriver: true,
              }),
              Animated.timing(scaleValue, {
                toValue: 1,
                duration: (duration * 2) / 3,
                useNativeDriver: true,
              }),
            ]),
            Animated.timing(slideValue, {
              toValue: -30,
              duration,
              useNativeDriver: true,
            }),
            Animated.timing(opacityValue, {
              toValue: 0,
              duration: duration / 2,
              delay: duration / 2,
              useNativeDriver: true,
            }),
          ]);

          animation.start(() => {
            resolve();
          });
        });
      });
    },
    [queueAnimation]
  );

  // Phase transition animation
  const animatePhaseTransition = useCallback(
    (newPhase: GamePhase, duration: number = 1000): Promise<void> => {
      return new Promise((resolve) => {
        queueAnimation("phaseTransition", async () => {
          setAnimationState((prev) => ({
            ...prev,
            currentAnimation: "phaseTransition",
          }));

          const fadeValue = new Animated.Value(0);
          const slideValue = new Animated.Value(-100);

          const animation = Animated.parallel([
            Animated.timing(fadeValue, {
              toValue: 1,
              duration: duration / 2,
              delay: duration / 4,
              useNativeDriver: true,
            }),
            Animated.timing(slideValue, {
              toValue: 0,
              duration,
              useNativeDriver: true,
            }),
          ]);

          animation.start(() => {
            setTimeout(() => {
              resolve();
            }, 1500); // Show transition for a bit longer
          });
        });
      });
    },
    [queueAnimation]
  );

  // Winner celebration animation
  const animateWinnerCelebration = useCallback(
    (winner: WizardPlayer, duration: number = 3000): Promise<void> => {
      return new Promise((resolve) => {
        queueAnimation("winnerCelebration", async () => {
          setAnimationState((prev) => ({
            ...prev,
            currentAnimation: "winnerCelebration",
          }));

          const scaleValue = new Animated.Value(1);
          const rotationValue = new Animated.Value(0);
          const glowValue = new Animated.Value(0);

          const animation = Animated.parallel([
            // Scale pulsing
            Animated.loop(
              Animated.sequence([
                Animated.timing(scaleValue, {
                  toValue: 1.1,
                  duration: duration / 4,
                  useNativeDriver: true,
                }),
                Animated.timing(scaleValue, {
                  toValue: 1,
                  duration: duration / 4,
                  useNativeDriver: true,
                }),
              ]),
              { iterations: 4 }
            ),
            // Rotation
            Animated.timing(rotationValue, {
              toValue: 360,
              duration,
              useNativeDriver: true,
            }),
            // Glow effect
            Animated.loop(
              Animated.sequence([
                Animated.timing(glowValue, {
                  toValue: 1,
                  duration: duration / 8,
                  useNativeDriver: true,
                }),
                Animated.timing(glowValue, {
                  toValue: 0,
                  duration: duration / 8,
                  useNativeDriver: true,
                }),
              ]),
              { iterations: 8 }
            ),
          ]);

          animation.start(() => {
            resolve();
          });
        });
      });
    },
    [queueAnimation]
  );

  // Clear all animations
  const clearAnimations = useCallback(() => {
    animationQueue.current = [];
    setAnimationState({
      isAnimating: false,
      currentAnimation: null,
      queuedAnimations: [],
    });
  }, []);

  // Skip current animation
  const skipCurrentAnimation = useCallback(() => {
    if (animationState.currentAnimation) {
      // Force complete current animation
      animationQueue.current.shift();
      processAnimationQueue();
    }
  }, [animationState.currentAnimation, processAnimationQueue]);

  return {
    animationState,
    animations: {
      animateCardPlay,
      animateTrickCollection,
      animateScoreUpdate,
      animatePhaseTransition,
      animateWinnerCelebration,
    },
    controls: {
      clearAnimations,
      skipCurrentAnimation,
    },
  };
};
