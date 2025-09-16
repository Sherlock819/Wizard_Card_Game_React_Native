import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { WizardCard, Suit } from "@/types";
import { colors } from "@/constants";

interface CardProps {
  card: WizardCard;
  onPress?: () => void;
  onLongPress?: () => void;
  isSelected?: boolean;
  isPlayable?: boolean;
  showBack?: boolean;
  size?: "small" | "medium" | "large";
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const Card: React.FC<CardProps> = ({
  card,
  onPress,
  onLongPress,
  isSelected = false,
  isPlayable = true,
  showBack = false,
  size = "medium",
}) => {
  const scale = useSharedValue(1);
  const elevation = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    elevation: elevation.value,
    shadowOpacity: elevation.value * 0.3,
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95);
    elevation.value = withTiming(8);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
    elevation.value = withTiming(isSelected ? 4 : 0);
  };

  const getSuitSymbol = (suit: Suit): string => {
    switch (suit) {
      case Suit.HEARTS:
        return "♥️";
      case Suit.DIAMONDS:
        return "♦️";
      case Suit.CLUBS:
        return "♣️";
      case Suit.SPADES:
        return "♠️";
      default:
        return "";
    }
  };

  const getSuitColor = (suit: Suit): string => {
    return suit === Suit.HEARTS || suit === Suit.DIAMONDS
      ? "#dc2626"
      : "#000000";
  };

  const getValueDisplay = (rank: number): string => {
    switch (rank) {
      case 11:
        return "J";
      case 12:
        return "Q";
      case 13:
        return "K";
      case 14:
        return "A";
      default:
        return rank.toString();
    }
  };

  const getCardColors = (): [string, string] => {
    if (card.type === "wizard") {
      return ["#7c3aed", "#4c1d95"];
    }
    if (card.type === "jester") {
      return ["#f59e0b", "#d97706"];
    }
    return ["#ffffff", "#f3f4f6"];
  };

  const cardOpacity = isPlayable ? 1 : 0.6;
  const containerSize = size === "small" ? 60 : size === "large" ? 140 : 100;
  const containerHeight = containerSize * 1.4;

  if (showBack) {
    return (
      <AnimatedPressable
        style={[
          styles.container,
          animatedStyle,
          {
            opacity: cardOpacity,
            width: containerSize,
            height: containerHeight,
          },
        ]}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        onLongPress={onLongPress}
      >
        <LinearGradient
          colors={["#1e40af", "#3730a3"]}
          style={[styles.card, isSelected && styles.selectedCard]}
        >
          <Text style={styles.backText}>🧙‍♂️</Text>
        </LinearGradient>
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable
      style={[
        styles.container,
        animatedStyle,
        { opacity: cardOpacity, width: containerSize, height: containerHeight },
      ]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      onLongPress={onLongPress}
    >
      <LinearGradient
        colors={getCardColors()}
        style={[styles.card, isSelected && styles.selectedCard]}
      >
        {card.type === "wizard" && (
          <View style={styles.specialCard}>
            <Text style={styles.specialIcon}>🧙‍♂️</Text>
            <Text style={styles.specialName}>WIZARD</Text>
          </View>
        )}

        {card.type === "jester" && (
          <View style={styles.specialCard}>
            <Text style={styles.specialIcon}>🃏</Text>
            <Text style={styles.specialName}>JESTER</Text>
          </View>
        )}

        {card.type === "regular" && card.suit && card.rank && (
          <View style={styles.regularCard}>
            <View style={styles.corner}>
              <Text style={[styles.value, { color: getSuitColor(card.suit) }]}>
                {getValueDisplay(card.rank)}
              </Text>
              <Text style={[styles.suit, { color: getSuitColor(card.suit) }]}>
                {getSuitSymbol(card.suit)}
              </Text>
            </View>

            <View style={styles.center}>
              <Text
                style={[styles.centerSuit, { color: getSuitColor(card.suit) }]}
              >
                {getSuitSymbol(card.suit)}
              </Text>
            </View>

            <View style={[styles.corner, styles.cornerBottom]}>
              <Text
                style={[
                  styles.value,
                  styles.rotated,
                  { color: getSuitColor(card.suit) },
                ]}
              >
                {getValueDisplay(card.rank)}
              </Text>
              <Text
                style={[
                  styles.suit,
                  styles.rotated,
                  { color: getSuitColor(card.suit) },
                ]}
              >
                {getSuitSymbol(card.suit)}
              </Text>
            </View>
          </View>
        )}
      </LinearGradient>
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 4,
  },
  card: {
    flex: 1,
    borderRadius: 8,
    padding: 6,
    borderWidth: 1,
    borderColor: "#000000",
    position: "relative",
  },
  selectedCard: {
    borderColor: colors.ui.accent,
    borderWidth: 3,
  },
  backText: {
    fontSize: 40,
    textAlign: "center",
    flex: 1,
    textAlignVertical: "center",
  },
  specialCard: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  specialIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  specialName: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "bold",
    textAlign: "center",
  },
  regularCard: {
    flex: 1,
    position: "relative",
  },
  corner: {
    position: "absolute",
    top: 4,
    left: 4,
    alignItems: "center",
  },
  cornerBottom: {
    top: undefined,
    bottom: 4,
    right: 4,
    left: undefined,
  },
  value: {
    fontSize: 14,
    fontWeight: "bold",
    lineHeight: 16,
  },
  suit: {
    fontSize: 12,
    lineHeight: 14,
  },
  rotated: {
    transform: [{ rotate: "180deg" }],
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  centerSuit: {
    fontSize: 24,
  },
});
