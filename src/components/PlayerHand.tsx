import React, { useEffect, useMemo } from "react";
import { View, Text, StyleSheet, Dimensions, ScrollView } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  runOnJS,
} from "react-native-reanimated";
import { WizardCard } from "./WizardCard";
import { WizardCard as WizardCardType, CardSize, Suit } from "@/types";

interface PlayerHandProps {
  cards: WizardCardType[];
  onCardPress?: (card: WizardCardType) => void;
  selectedCardId?: string;
  legalCardIds?: string[];
  disabled?: boolean;
  fanStyle?: boolean;
  maxCardsVisible?: number;
  cardSize?: CardSize;
  showCardCount?: boolean;
}

const { width: screenWidth } = Dimensions.get("window");

// Card dimensions based on size
const CARD_DIMENSIONS = {
  [CardSize.SMALL]: { width: 50, height: 70 },
  [CardSize.MEDIUM]: { width: 70, height: 98 },
  [CardSize.LARGE]: { width: 90, height: 126 },
};

export const PlayerHand: React.FC<PlayerHandProps> = ({
  cards,
  onCardPress,
  selectedCardId,
  legalCardIds = [],
  disabled = false,
  fanStyle = true,
  maxCardsVisible = 10,
  cardSize = CardSize.MEDIUM,
  showCardCount = true,
}) => {
  const cardDimensions = CARD_DIMENSIONS[cardSize];

  // Animation values
  const handScale = useSharedValue(1);
  const handOpacity = useSharedValue(1);

  useEffect(() => {
    // Animate hand entrance
    handOpacity.value = withTiming(1, { duration: 300 });
    handScale.value = withSpring(1, { damping: 15, stiffness: 150 });
  }, [cards.length]);

  useEffect(() => {
    // Animate disabled state
    handOpacity.value = withTiming(disabled ? 0.6 : 1, { duration: 200 });
  }, [disabled]);

  // Calculate card positions for fan layout
  const getCardTransform = (index: number, totalCards: number) => {
    if (!fanStyle || totalCards <= 1) {
      return {
        translateX: 0,
        translateY: 0,
        rotate: 0,
        zIndex: index,
      };
    }

    const maxAngle = Math.min(60, totalCards * 8); // Max spread angle
    const angleStep = maxAngle / Math.max(1, totalCards - 1);
    const startAngle = -maxAngle / 2;
    const angle = startAngle + index * angleStep;

    // Create arc effect
    const radius = cardDimensions.height * 0.8;
    const radians = (angle * Math.PI) / 180;

    const translateX = Math.sin(radians) * radius * 0.3;
    const translateY = -Math.abs(Math.cos(radians) * radius * 0.1);

    return {
      translateX,
      translateY,
      rotate: angle,
      zIndex: index,
    };
  };

  // Calculate overlap for linear layout
  const getLinearCardSpacing = (totalCards: number) => {
    if (totalCards <= 1) return cardDimensions.width;

    const availableWidth = screenWidth - 40; // Account for padding
    const idealSpacing = cardDimensions.width + 10;
    const totalIdealWidth = totalCards * idealSpacing;

    if (totalIdealWidth <= availableWidth) {
      return idealSpacing;
    }

    // Calculate overlap needed
    const maxSpacing = availableWidth / totalCards;
    return Math.max(maxSpacing, cardDimensions.width * 0.3); // Minimum 30% visible
  };

  // Sort cards for better display (group by suit, then by rank)
  const sortedCards = useMemo(() => {
    return [...cards].sort((a, b) => {
      // Special cards first
      if (a.type === "wizard" && b.type !== "wizard") return -1;
      if (b.type === "wizard" && a.type !== "wizard") return 1;
      if (a.type === "jester" && b.type !== "jester") return -1;
      if (b.type === "jester" && a.type !== "jester") return 1;

      // Then by suit
      if (a.type === "regular" && b.type === "regular") {
        if (a.suit !== b.suit) {
          const suitOrder = ["hearts", "diamonds", "clubs", "spades"];
          return suitOrder.indexOf(a.suit!) - suitOrder.indexOf(b.suit!);
        }
        // Then by rank (ascending)
        return (a.rank || 0) - (b.rank || 0);
      }

      return 0;
    });
  }, [cards]);

  const handleCardPress = (card: WizardCardType) => {
    if (disabled || !onCardPress) return;
    onCardPress(card);
  };

  const isCardLegal = (card: WizardCardType): boolean => {
    if (legalCardIds.length === 0) return true;
    return legalCardIds.includes(card.id);
  };

  const isCardSelected = (card: WizardCardType): boolean => {
    return selectedCardId === card.id;
  };

  const renderFanHand = () => {
    const handAnimatedStyle = useAnimatedStyle(() => ({
      opacity: handOpacity.value,
      transform: [{ scale: handScale.value }],
    }));

    return (
      <Animated.View style={[styles.fanContainer, handAnimatedStyle]}>
        <View style={styles.fanHand}>
          {sortedCards.map((card, index) => {
            const transform = getCardTransform(index, sortedCards.length);
            const isLegal = isCardLegal(card);
            const isSelected = isCardSelected(card);

            return (
              <Animated.View
                key={card.id}
                style={[
                  styles.fanCardContainer,
                  {
                    transform: [
                      { translateX: transform.translateX },
                      { translateY: transform.translateY },
                      { rotate: `${transform.rotate}deg` },
                    ],
                    zIndex: isSelected ? 1000 : transform.zIndex,
                  },
                ]}
              >
                <WizardCard
                  card={card}
                  size={cardSize}
                  onPress={() => handleCardPress(card)}
                  isSelected={isSelected}
                  isPlayable={isLegal}
                  disabled={disabled}
                />
              </Animated.View>
            );
          })}
        </View>
      </Animated.View>
    );
  };

  const renderLinearHand = () => {
    const cardSpacing = getLinearCardSpacing(sortedCards.length);
    const handAnimatedStyle = useAnimatedStyle(() => ({
      opacity: handOpacity.value,
      transform: [{ scale: handScale.value }],
    }));

    return (
      <Animated.View style={[styles.linearContainer, handAnimatedStyle]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.linearScrollContent}
        >
          {sortedCards.map((card, index) => {
            const isLegal = isCardLegal(card);
            const isSelected = isCardSelected(card);

            return (
              <View
                key={card.id}
                style={[
                  styles.linearCardContainer,
                  {
                    marginRight:
                      index < sortedCards.length - 1
                        ? cardSpacing - cardDimensions.width
                        : 0,
                    zIndex: isSelected ? 1000 : sortedCards.length - index,
                  },
                ]}
              >
                <WizardCard
                  card={card}
                  size={cardSize}
                  onPress={() => handleCardPress(card)}
                  isSelected={isSelected}
                  isPlayable={isLegal}
                  disabled={disabled}
                />
              </View>
            );
          })}
        </ScrollView>
      </Animated.View>
    );
  };

  const renderCardCount = () => {
    if (!showCardCount) return null;

    return (
      <View style={styles.cardCountContainer}>
        <View style={styles.cardCountBadge}>
          <Text style={styles.cardCountText}>{cards.length}</Text>
        </View>
      </View>
    );
  };

  const renderLegalCardIndicator = () => {
    if (legalCardIds.length === 0 || legalCardIds.length === cards.length)
      return null;

    const legalCount = cards.filter((card) =>
      legalCardIds.includes(card.id)
    ).length;

    return (
      <View style={styles.legalIndicatorContainer}>
        <View style={styles.legalIndicator}>
          <Text style={styles.legalIndicatorText}>{legalCount} playable</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {renderCardCount()}
      {renderLegalCardIndicator()}

      {fanStyle ? renderFanHand() : renderLinearHand()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  fanContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
  },
  fanHand: {
    position: "relative",
    width: screenWidth * 0.8,
    height: 140,
    justifyContent: "center",
    alignItems: "center",
  },
  fanCardContainer: {
    position: "absolute",
  },
  linearContainer: {
    paddingVertical: 10,
  },
  linearScrollContent: {
    paddingHorizontal: 20,
    alignItems: "center",
  },
  linearCardContainer: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardCountContainer: {
    position: "absolute",
    top: 5,
    right: 5,
    zIndex: 1000,
  },
  cardCountBadge: {
    backgroundColor: "#2196F3",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 24,
    alignItems: "center",
  },
  cardCountText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  legalIndicatorContainer: {
    position: "absolute",
    top: 5,
    left: 5,
    zIndex: 1000,
  },
  legalIndicator: {
    backgroundColor: "#4CAF50",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  legalIndicatorText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
});
