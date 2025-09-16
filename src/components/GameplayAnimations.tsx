import React, { useRef, useEffect, useState } from "react";
import { View, StyleSheet, Dimensions, Animated, Text } from "react-native";
import { AnimatedCard } from "./AnimatedCard";
import { WizardCard, WizardPlayer, GamePhase } from "@/types";
import { WizardAnimations, CardPosition } from "@/utils/animations";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

interface GameplayAnimationsProps {
  children: React.ReactNode;
  currentPhase: GamePhase;
  onPhaseTransitionComplete?: () => void;
}

export const GameplayAnimations: React.FC<GameplayAnimationsProps> = ({
  children,
  currentPhase,
  onPhaseTransitionComplete,
}) => {
  const fadeValue = useRef(new Animated.Value(1)).current;
  const slideValue = useRef(new Animated.Value(0)).current;
  const [showTransition, setShowTransition] = useState(false);
  const [transitionText, setTransitionText] = useState("");

  useEffect(() => {
    const phaseTexts = {
      [GamePhase.SETUP]: "Setting up game...",
      [GamePhase.DEALING]: "Dealing cards...",
      [GamePhase.TRUMP_REVEAL]: "Revealing trump...",
      [GamePhase.BIDDING]: "Bidding phase",
      [GamePhase.PLAYING]: "Playing tricks",
      [GamePhase.ROUND_END]: "Round complete",
      [GamePhase.GAME_END]: "Game over",
    };

    const text = phaseTexts[currentPhase] || "";
    if (text) {
      setTransitionText(text);
      setShowTransition(true);

      const animation = WizardAnimations.createPhaseTransitionAnimation(
        fadeValue,
        slideValue,
        { duration: 1000 }
      );

      animation.start(() => {
        setTimeout(() => {
          setShowTransition(false);
          onPhaseTransitionComplete?.();
        }, 1500);
      });
    }
  }, [currentPhase]);

  return (
    <View style={styles.container}>
      {children}

      {/* Phase Transition Overlay */}
      {showTransition && (
        <Animated.View
          style={[
            styles.transitionOverlay,
            {
              opacity: fadeValue,
              transform: [{ translateY: slideValue }],
            },
          ]}
        >
          <Text style={styles.transitionText}>{transitionText}</Text>
        </Animated.View>
      )}
    </View>
  );
};

interface CardPlayAnimationProps {
  card: WizardCard;
  fromPosition: CardPosition;
  toPosition: CardPosition;
  onAnimationComplete?: () => void;
  delay?: number;
}

export const CardPlayAnimation: React.FC<CardPlayAnimationProps> = ({
  card,
  fromPosition,
  toPosition,
  onAnimationComplete,
  delay = 0,
}) => {
  return (
    <AnimatedCard
      card={card}
      animateEntry={true}
      entryDelay={delay}
      fromPosition={fromPosition}
      toPosition={toPosition}
      onAnimationComplete={onAnimationComplete}
      style={styles.playingCard}
    />
  );
};

interface TrickCollectionAnimationProps {
  cards: Array<{
    card: WizardCard;
    currentPosition: CardPosition;
  }>;
  winnerPosition: CardPosition;
  onCollectionComplete?: () => void;
}

export const TrickCollectionAnimation: React.FC<
  TrickCollectionAnimationProps
> = ({ cards, winnerPosition, onCollectionComplete }) => {
  const animatedValues = useRef(
    cards.map(() => new Animated.ValueXY())
  ).current;

  useEffect(() => {
    // Set initial positions
    cards.forEach((cardData, index) => {
      animatedValues[index].setValue(cardData.currentPosition);
    });

    // Start collection animation
    const animation = WizardAnimations.createTrickCollectionAnimation(
      animatedValues,
      winnerPosition,
      {
        gatherDuration: 600,
        moveDuration: 800,
        stackOffset: 3,
      }
    );

    animation.start(() => {
      onCollectionComplete?.();
    });
  }, [cards, winnerPosition]);

  return (
    <View style={styles.trickCollection}>
      {cards.map((cardData, index) => (
        <Animated.View
          key={`trick-card-${index}`}
          style={[
            styles.collectingCard,
            {
              transform: [
                { translateX: animatedValues[index].x },
                { translateY: animatedValues[index].y },
              ],
            },
          ]}
        >
          <AnimatedCard card={cardData.card} style={styles.cardInCollection} />
        </Animated.View>
      ))}
    </View>
  );
};

interface ScoreUpdateAnimationProps {
  score: number;
  previousScore: number;
  playerName: string;
  position: { x: number; y: number };
  onAnimationComplete?: () => void;
}

export const ScoreUpdateAnimation: React.FC<ScoreUpdateAnimationProps> = ({
  score,
  previousScore,
  playerName,
  position,
  onAnimationComplete,
}) => {
  const scaleValue = useRef(new Animated.Value(1)).current;
  const opacityValue = useRef(new Animated.Value(1)).current;
  const slideValue = useRef(new Animated.Value(0)).current;
  const [showAnimation, setShowAnimation] = useState(false);

  useEffect(() => {
    if (score !== previousScore) {
      setShowAnimation(true);

      const animation = WizardAnimations.createScoreUpdateAnimation(
        scaleValue,
        opacityValue,
        { duration: 800 }
      );

      // Slide up animation for score change
      const slideAnimation = Animated.timing(slideValue, {
        toValue: -30,
        duration: 800,
        useNativeDriver: true,
      });

      Animated.parallel([animation, slideAnimation]).start(() => {
        setTimeout(() => {
          setShowAnimation(false);
          slideValue.setValue(0);
          onAnimationComplete?.();
        }, 500);
      });
    }
  }, [score, previousScore]);

  if (!showAnimation) return null;

  const scoreDifference = score - previousScore;
  const isPositive = scoreDifference > 0;

  return (
    <Animated.View
      style={[
        styles.scoreUpdate,
        {
          left: position.x,
          top: position.y,
          transform: [{ scale: scaleValue }, { translateY: slideValue }],
          opacity: opacityValue,
        },
      ]}
    >
      <Text style={styles.playerNameText}>{playerName}</Text>
      <Text
        style={[
          styles.scoreText,
          isPositive ? styles.positiveScore : styles.negativeScore,
        ]}
      >
        {isPositive ? "+" : ""}
        {scoreDifference}
      </Text>
      <Text style={styles.totalScoreText}>Total: {score}</Text>
    </Animated.View>
  );
};

interface WinnerCelebrationProps {
  winner: WizardPlayer;
  onCelebrationComplete?: () => void;
}

export const WinnerCelebration: React.FC<WinnerCelebrationProps> = ({
  winner,
  onCelebrationComplete,
}) => {
  const scaleValue = useRef(new Animated.Value(1)).current;
  const rotationValue = useRef(new Animated.Value(0)).current;
  const glowValue = useRef(new Animated.Value(0)).current;
  const fadeValue = useRef(new Animated.Value(0)).current;
  const [showCelebration, setShowCelebration] = useState(true);

  useEffect(() => {
    // Fade in the celebration
    const fadeIn = Animated.timing(fadeValue, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    });

    // Main celebration animation
    const celebrationAnimation =
      WizardAnimations.createWinnerCelebrationAnimation(
        scaleValue,
        rotationValue,
        glowValue,
        { duration: 3000 }
      );

    // Fade out after celebration
    const fadeOut = Animated.timing(fadeValue, {
      toValue: 0,
      duration: 1000,
      delay: 3000,
      useNativeDriver: true,
    });

    Animated.sequence([fadeIn, celebrationAnimation, fadeOut]).start(() => {
      setShowCelebration(false);
      onCelebrationComplete?.();
    });
  }, [winner]);

  if (!showCelebration) return null;

  const rotationInterpolation =
    WizardAnimations.interpolateRotation(rotationValue);
  const glowOpacity = glowValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.8],
  });

  return (
    <Animated.View style={[styles.celebrationOverlay, { opacity: fadeValue }]}>
      {/* Background glow */}
      <Animated.View
        style={[styles.celebrationGlow, { opacity: glowOpacity }]}
      />

      {/* Winner announcement */}
      <Animated.View
        style={[
          styles.celebrationContent,
          {
            transform: [
              { scale: scaleValue },
              { rotate: rotationInterpolation },
            ],
          },
        ]}
      >
        <Text style={styles.winnerTitle}>🎉 WINNER! 🎉</Text>
        <Text style={styles.winnerName}>{winner.name}</Text>
        <Text style={styles.winnerScore}>Final Score: {winner.totalScore}</Text>

        {/* Confetti effect */}
        <View style={styles.confetti}>
          {Array.from({ length: 20 }, (_, i) => (
            <ConfettiPiece key={i} index={i} />
          ))}
        </View>
      </Animated.View>
    </Animated.View>
  );
};

interface ConfettiPieceProps {
  index: number;
}

const ConfettiPiece: React.FC<ConfettiPieceProps> = ({ index }) => {
  const translateY = useRef(new Animated.Value(-50)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const randomX = (Math.random() - 0.5) * 200;
    const randomRotation = Math.random() * 720;
    const delay = index * 100;

    const fallAnimation = Animated.parallel([
      Animated.timing(translateY, {
        toValue: screenHeight + 100,
        duration: 3000 + Math.random() * 1000,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: randomX,
        duration: 3000 + Math.random() * 1000,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(rotation, {
        toValue: randomRotation,
        duration: 3000 + Math.random() * 1000,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 3000,
        delay: delay + 1000,
        useNativeDriver: true,
      }),
    ]);

    fallAnimation.start();
  }, [index]);

  const colors = [
    "#FFD700",
    "#FF6B6B",
    "#4ECDC4",
    "#45B7D1",
    "#96CEB4",
    "#FFEAA7",
  ];
  const color = colors[index % colors.length];

  return (
    <Animated.View
      style={[
        styles.confettiPiece,
        {
          backgroundColor: color,
          transform: [
            { translateX },
            { translateY },
            {
              rotate: rotation.interpolate({
                inputRange: [0, 360],
                outputRange: ["0deg", "360deg"],
              }),
            },
          ],
          opacity,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  transitionOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  transitionText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#FFFFFF",
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.5)",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  playingCard: {
    position: "absolute",
    zIndex: 100,
  },
  trickCollection: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: "none",
    zIndex: 200,
  },
  collectingCard: {
    position: "absolute",
  },
  cardInCollection: {
    // Styles handled by AnimatedCard
  },
  scoreUpdate: {
    position: "absolute",
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
    zIndex: 300,
    minWidth: 120,
  },
  playerNameText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  scoreText: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 4,
  },
  positiveScore: {
    color: "#4CAF50",
  },
  negativeScore: {
    color: "#F44336",
  },
  totalScoreText: {
    fontSize: 12,
    color: "#CCCCCC",
  },
  celebrationOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  celebrationGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FFD700",
  },
  celebrationContent: {
    alignItems: "center",
    padding: 40,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  winnerTitle: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#FFD700",
    marginBottom: 20,
    textAlign: "center",
  },
  winnerName: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 10,
    textAlign: "center",
  },
  winnerScore: {
    fontSize: 20,
    color: "#CCCCCC",
    textAlign: "center",
  },
  confetti: {
    position: "absolute",
    top: -50,
    left: -100,
    right: -100,
    height: 100,
  },
  confettiPiece: {
    position: "absolute",
    width: 8,
    height: 8,
    left: "50%",
    top: 0,
  },
});
