import React, { useRef, useEffect, useState } from "react";
import { View, StyleSheet, Dimensions, Animated } from "react-native";
import { AnimatedCard } from "./AnimatedCard";
import { WizardCard, WizardPlayer } from "@/types";
import { WizardAnimations, CardPosition } from "@/utils/animations";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

interface CardDealingAnimationProps {
  players: WizardPlayer[];
  cardsPerPlayer: number;
  trumpCard?: WizardCard;
  onDealingComplete?: () => void;
  onTrumpReveal?: () => void;
  dealingSpeed?: "slow" | "normal" | "fast";
  showDeck?: boolean;
}

interface DealingCard {
  id: string;
  card: WizardCard;
  targetPlayerId: string;
  dealOrder: number;
  isDealt: boolean;
}

export const CardDealingAnimation: React.FC<CardDealingAnimationProps> = ({
  players,
  cardsPerPlayer,
  trumpCard,
  onDealingComplete,
  onTrumpReveal,
  dealingSpeed = "normal",
  showDeck = true,
}) => {
  const [dealingCards, setDealingCards] = useState<DealingCard[]>([]);
  const [isDealingComplete, setIsDealingComplete] = useState(false);
  const [showTrump, setShowTrump] = useState(false);

  // Animation values
  const deckShuffleValue = useRef(new Animated.Value(0)).current;
  const trumpFlipValue = useRef(new Animated.Value(0)).current;
  const trumpScaleValue = useRef(new Animated.Value(1)).current;
  const trumpGlowValue = useRef(new Animated.Value(0)).current;

  // Speed configurations
  const speedConfig = {
    slow: { staggerDelay: 200, cardDuration: 600 },
    normal: { staggerDelay: 100, cardDuration: 400 },
    fast: { staggerDelay: 50, cardDuration: 200 },
  };

  const { staggerDelay, cardDuration } = speedConfig[dealingSpeed];

  // Calculate positions
  const getDeckPosition = (): CardPosition => ({
    x: screenWidth / 2 - 35, // Center horizontally, offset for card width
    y: screenHeight / 2 - 50, // Center vertically, offset for card height
    rotation: 0,
    scale: 1,
  });

  const getPlayerPosition = (
    playerIndex: number,
    cardIndex: number
  ): CardPosition => {
    const playerCount = players.length;
    const angleStep = (2 * Math.PI) / playerCount;
    const radius = Math.min(screenWidth, screenHeight) * 0.3;

    const angle = angleStep * playerIndex - Math.PI / 2; // Start from top
    const baseX = screenWidth / 2 + Math.cos(angle) * radius;
    const baseY = screenHeight / 2 + Math.sin(angle) * radius;

    // Offset cards in hand
    const cardOffset = 15;
    const handWidth = (cardsPerPlayer - 1) * cardOffset;
    const startX = baseX - handWidth / 2;

    return {
      x: startX + cardIndex * cardOffset,
      y: baseY,
      rotation: angle * (180 / Math.PI) + 90, // Convert to degrees and adjust
      scale: 0.8,
    };
  };

  const getTrumpPosition = (): CardPosition => ({
    x: screenWidth / 2 + 60, // Slightly offset from deck
    y: screenHeight / 2 - 50,
    rotation: 15, // Slight angle
    scale: 1.1,
  });

  // Initialize dealing cards
  useEffect(() => {
    const cards: DealingCard[] = [];
    let dealOrder = 0;

    // Create cards for each player
    for (let cardIndex = 0; cardIndex < cardsPerPlayer; cardIndex++) {
      for (let playerIndex = 0; playerIndex < players.length; playerIndex++) {
        const player = players[playerIndex];
        const card = player.hand[cardIndex];

        if (card) {
          cards.push({
            id: `${player.id}-${cardIndex}`,
            card,
            targetPlayerId: player.id,
            dealOrder,
            isDealt: false,
          });
          dealOrder++;
        }
      }
    }

    setDealingCards(cards);
  }, [players, cardsPerPlayer]);

  // Start dealing animation
  useEffect(() => {
    if (dealingCards.length === 0) return;

    // First, shuffle the deck
    const shuffleAnimation = WizardAnimations.createShuffleAnimation(
      deckShuffleValue,
      {
        duration: 1000,
      }
    );

    shuffleAnimation.start(() => {
      // Then start dealing cards
      startDealingAnimation();
    });
  }, [dealingCards]);

  const startDealingAnimation = () => {
    const animations: Animated.CompositeAnimation[] = [];

    dealingCards.forEach((dealingCard, index) => {
      const playerIndex = players.findIndex(
        (p) => p.id === dealingCard.targetPlayerId
      );
      const cardIndex = Math.floor(index / players.length);

      const fromPosition = getDeckPosition();
      const toPosition = getPlayerPosition(playerIndex, cardIndex);

      const positionValue = new Animated.ValueXY(fromPosition);
      const rotationValue = new Animated.Value(fromPosition.rotation || 0);

      const animation = WizardAnimations.createCardPlayAnimation(
        positionValue,
        rotationValue,
        fromPosition,
        toPosition,
        {
          duration: cardDuration,
          delay: index * staggerDelay,
        }
      );

      animations.push(animation);
    });

    // Run all dealing animations in parallel
    Animated.parallel(animations).start(() => {
      setIsDealingComplete(true);

      // Show trump card after dealing is complete
      if (trumpCard) {
        setTimeout(() => {
          setShowTrump(true);
          startTrumpRevealAnimation();
        }, 500);
      } else {
        onDealingComplete?.();
      }
    });
  };

  const startTrumpRevealAnimation = () => {
    const trumpAnimation = WizardAnimations.createTrumpRevealAnimation(
      trumpFlipValue,
      trumpScaleValue,
      trumpGlowValue,
      {
        flipDuration: 800,
        scaleDuration: 600,
        glowDuration: 1200,
      }
    );

    trumpAnimation.start(() => {
      onTrumpReveal?.();
      setTimeout(() => {
        onDealingComplete?.();
      }, 1000);
    });
  };

  // Interpolated values for deck shuffle
  const deckRotation = deckShuffleValue.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ["-5deg", "0deg", "5deg"],
  });

  const deckTranslateX = deckShuffleValue.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [-10, 0, 10],
  });

  // Trump card interpolations
  const trumpFlipInterpolation =
    WizardAnimations.interpolateFlip(trumpFlipValue);
  const trumpGlowOpacity = trumpGlowValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.8],
  });

  return (
    <View style={styles.container}>
      {/* Deck */}
      {showDeck && (
        <Animated.View
          style={[
            styles.deck,
            {
              transform: [
                { translateX: deckTranslateX },
                { rotate: deckRotation },
              ],
            },
          ]}
        >
          <View style={styles.deckCard} />
          <View style={[styles.deckCard, styles.deckCardOffset]} />
          <View style={[styles.deckCard, styles.deckCardOffset2]} />
        </Animated.View>
      )}

      {/* Dealing Cards */}
      {dealingCards.map((dealingCard, index) => {
        const playerIndex = players.findIndex(
          (p) => p.id === dealingCard.targetPlayerId
        );
        const cardIndex = Math.floor(index / players.length);

        return (
          <AnimatedCard
            key={dealingCard.id}
            card={dealingCard.card}
            animateEntry={true}
            entryDelay={index * staggerDelay}
            fromPosition={getDeckPosition()}
            toPosition={getPlayerPosition(playerIndex, cardIndex)}
            isVisible={true}
            style={styles.dealingCard}
          />
        );
      })}

      {/* Trump Card */}
      {showTrump && trumpCard && (
        <Animated.View
          style={[
            styles.trumpCard,
            {
              transform: [
                { translateX: getTrumpPosition().x },
                { translateY: getTrumpPosition().y },
                { scale: trumpScaleValue },
                { rotateY: trumpFlipInterpolation.front },
                { rotate: `${getTrumpPosition().rotation}deg` },
              ],
            },
          ]}
        >
          {/* Trump glow effect */}
          <Animated.View
            style={[
              styles.trumpGlow,
              {
                opacity: trumpGlowOpacity,
              },
            ]}
          />

          <AnimatedCard
            card={trumpCard}
            shouldGlow={true}
            glowColor="#FFD700"
            style={styles.trumpCardInner}
          />
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: "none",
  },
  deck: {
    position: "absolute",
    width: 70,
    height: 100,
    left: screenWidth / 2 - 35,
    top: screenHeight / 2 - 50,
  },
  deckCard: {
    position: "absolute",
    width: 70,
    height: 100,
    backgroundColor: "#1a1a2e",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#16213e",
  },
  deckCardOffset: {
    top: -2,
    left: -2,
  },
  deckCardOffset2: {
    top: -4,
    left: -4,
  },
  dealingCard: {
    position: "absolute",
    zIndex: 1000,
  },
  trumpCard: {
    position: "absolute",
    zIndex: 1001,
  },
  trumpGlow: {
    position: "absolute",
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    backgroundColor: "#FFD700",
    borderRadius: 20,
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 10,
  },
  trumpCardInner: {
    position: "relative",
    zIndex: 1,
  },
});
