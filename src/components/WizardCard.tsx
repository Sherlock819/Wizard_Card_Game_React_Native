import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  runOnJS,
} from "react-native-reanimated";
import {
  WizardCard as WizardCardType,
  CardSize,
  Suit,
  SUIT_SYMBOLS,
  SUIT_COLORS,
  RANK_NAMES,
} from "@/types";

interface WizardCardProps {
  card: WizardCardType;
  onPress?: () => void;
  isPlayable?: boolean;
  isSelected?: boolean;
  isWinning?: boolean;
  showBack?: boolean;
  size?: CardSize;
  disabled?: boolean;
}

const { width: screenWidth } = Dimensions.get("window");

// Card dimensions based on size
const CARD_DIMENSIONS = {
  [CardSize.SMALL]: { width: 50, height: 70 },
  [CardSize.MEDIUM]: { width: 70, height: 98 },
  [CardSize.LARGE]: { width: 90, height: 126 },
};

export const WizardCard: React.FC<WizardCardProps> = ({
  card,
  onPress,
  isPlayable = true,
  isSelected = false,
  isWinning = false,
  showBack = false,
  size = CardSize.MEDIUM,
  disabled = false,
}) => {
  const dimensions = CARD_DIMENSIONS[size];
  const isInteractive = onPress && !disabled;

  // Animation values
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);
  const rotation = useSharedValue(0);
  const opacity = useSharedValue(1);
  const glowOpacity = useSharedValue(0);

  // Update animations based on props
  useEffect(() => {
    // Selection animation
    if (isSelected) {
      translateY.value = withSpring(-10, { damping: 15, stiffness: 150 });
      scale.value = withSpring(1.05, { damping: 15, stiffness: 150 });
    } else {
      translateY.value = withSpring(0, { damping: 15, stiffness: 150 });
      scale.value = withSpring(1, { damping: 15, stiffness: 150 });
    }

    // Winning animation
    if (isWinning) {
      glowOpacity.value = withTiming(1, { duration: 300 });
      rotation.value = withSpring(0, { damping: 10, stiffness: 100 });
    } else {
      glowOpacity.value = withTiming(0, { duration: 300 });
    }

    // Playability animation
    if (!isPlayable || disabled) {
      opacity.value = withTiming(0.5, { duration: 200 });
    } else {
      opacity.value = withTiming(1, { duration: 200 });
    }
  }, [isSelected, isWinning, isPlayable, disabled]);

  // Press animation
  const handlePressIn = () => {
    if (isInteractive && isPlayable) {
      scale.value = withSpring(0.95, { damping: 15, stiffness: 200 });
    }
  };

  const handlePressOut = () => {
    if (isInteractive && isPlayable) {
      scale.value = withSpring(isSelected ? 1.05 : 1, {
        damping: 15,
        stiffness: 200,
      });
    }
  };

  const handlePress = () => {
    if (isInteractive && isPlayable && onPress) {
      // Add haptic feedback
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Add a small bounce effect on press
      scale.value = withSpring(1.1, { damping: 10, stiffness: 300 }, () => {
        scale.value = withSpring(isSelected ? 1.05 : 1, {
          damping: 15,
          stiffness: 200,
        });
      });
      onPress();
    }
  };

  // Animated styles
  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateY: translateY.value },
      { rotate: `${rotation.value}deg` },
    ],
    opacity: opacity.value,
  }));

  const animatedGlowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ scale: interpolate(glowOpacity.value, [0, 1], [1, 1.1]) }],
  }));

  const renderCardBack = () => (
    <LinearGradient
      colors={["#1a1a2e", "#16213e", "#0f3460"]}
      style={[styles.card, dimensions, styles.cardBack]}
    >
      <View style={styles.backPattern}>
        <Text style={[styles.backText, { fontSize: dimensions.width * 0.15 }]}>
          🧙‍♂️
        </Text>
        <View style={styles.backLines}>
          {[...Array(5)].map((_, i) => (
            <View key={i} style={styles.backLine} />
          ))}
        </View>
      </View>
    </LinearGradient>
  );

  const renderRegularCard = () => {
    const suit = card.suit!;
    const rank = card.rank!;
    const suitSymbol = SUIT_SYMBOLS[suit];
    const suitColor = SUIT_COLORS[suit];
    const rankName = RANK_NAMES[rank];
    const isRed = suit === Suit.HEARTS || suit === Suit.DIAMONDS;

    return (
      <View style={[styles.card, dimensions, styles.regularCard]}>
        {/* Top-left corner */}
        <View style={styles.cornerTopLeft}>
          <Text
            style={[
              styles.rankText,
              { color: suitColor, fontSize: dimensions.width * 0.15 },
            ]}
          >
            {rank === 14
              ? "A"
              : rank === 13
              ? "K"
              : rank === 12
              ? "Q"
              : rank === 11
              ? "J"
              : rank.toString()}
          </Text>
          <Text
            style={[
              styles.suitText,
              { color: suitColor, fontSize: dimensions.width * 0.12 },
            ]}
          >
            {suitSymbol}
          </Text>
        </View>

        {/* Bottom-right corner (rotated) */}
        <View style={styles.cornerBottomRight}>
          <Text
            style={[
              styles.rankText,
              styles.rotated,
              { color: suitColor, fontSize: dimensions.width * 0.15 },
            ]}
          >
            {rank === 14
              ? "A"
              : rank === 13
              ? "K"
              : rank === 12
              ? "Q"
              : rank === 11
              ? "J"
              : rank.toString()}
          </Text>
          <Text
            style={[
              styles.suitText,
              styles.rotated,
              { color: suitColor, fontSize: dimensions.width * 0.12 },
            ]}
          >
            {suitSymbol}
          </Text>
        </View>

        {/* Center suit symbol */}
        <View style={styles.centerSymbol}>
          <Text
            style={[
              styles.centerSuitText,
              { color: suitColor, fontSize: dimensions.width * 0.4 },
            ]}
          >
            {suitSymbol}
          </Text>
        </View>
      </View>
    );
  };

  const renderWizardCard = () => (
    <LinearGradient
      colors={["#667eea", "#764ba2", "#f093fb"]}
      style={[styles.card, dimensions, styles.specialCard]}
    >
      <View style={styles.specialCardContent}>
        <Text
          style={[styles.specialTitle, { fontSize: dimensions.width * 0.12 }]}
        >
          WIZARD
        </Text>
        <Text
          style={[styles.specialEmoji, { fontSize: dimensions.width * 0.5 }]}
        >
          🧙‍♂️
        </Text>
        <View style={styles.sparkles}>
          <Text style={[styles.sparkle, { fontSize: dimensions.width * 0.1 }]}>
            ✨
          </Text>
          <Text style={[styles.sparkle, { fontSize: dimensions.width * 0.08 }]}>
            ⭐
          </Text>
          <Text style={[styles.sparkle, { fontSize: dimensions.width * 0.1 }]}>
            ✨
          </Text>
        </View>
      </View>
    </LinearGradient>
  );

  const renderJesterCard = () => (
    <LinearGradient
      colors={["#ff9a9e", "#fecfef", "#fecfef"]}
      style={[styles.card, dimensions, styles.specialCard]}
    >
      <View style={styles.specialCardContent}>
        <Text
          style={[
            styles.specialTitle,
            { fontSize: dimensions.width * 0.12, color: "#8B4513" },
          ]}
        >
          JESTER
        </Text>
        <Text
          style={[styles.specialEmoji, { fontSize: dimensions.width * 0.5 }]}
        >
          🃏
        </Text>
        <View style={styles.sparkles}>
          <Text
            style={[
              styles.sparkle,
              { fontSize: dimensions.width * 0.1, color: "#FF6B6B" },
            ]}
          >
            🎭
          </Text>
          <Text
            style={[
              styles.sparkle,
              { fontSize: dimensions.width * 0.08, color: "#4ECDC4" },
            ]}
          >
            🎪
          </Text>
          <Text
            style={[
              styles.sparkle,
              { fontSize: dimensions.width * 0.1, color: "#45B7D1" },
            ]}
          >
            🎨
          </Text>
        </View>
      </View>
    </LinearGradient>
  );

  const renderCardContent = () => {
    if (showBack) return renderCardBack();

    switch (card.type) {
      case "wizard":
        return renderWizardCard();
      case "jester":
        return renderJesterCard();
      case "regular":
      default:
        return renderRegularCard();
    }
  };

  const cardStyle = [styles.cardContainer];

  if (isInteractive) {
    return (
      <TouchableOpacity
        style={cardStyle}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        disabled={disabled || !isPlayable}
      >
        {/* Glow effect for winning cards */}
        {isWinning && (
          <Animated.View
            style={[styles.glowEffect, animatedGlowStyle, dimensions]}
          />
        )}

        <Animated.View style={[animatedCardStyle]}>
          {renderCardContent()}
        </Animated.View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={cardStyle}>
      {/* Glow effect for winning cards */}
      {isWinning && (
        <Animated.View
          style={[styles.glowEffect, animatedGlowStyle, dimensions]}
        />
      )}

      <Animated.View style={[animatedCardStyle]}>
        {renderCardContent()}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  card: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    overflow: "hidden",
  },
  regularCard: {
    backgroundColor: "#fff",
    position: "relative",
  },
  specialCard: {
    position: "relative",
  },
  cardBack: {
    justifyContent: "center",
    alignItems: "center",
  },
  backPattern: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  backText: {
    color: "#fff",
    marginBottom: 8,
  },
  backLines: {
    width: "60%",
    alignItems: "center",
  },
  backLine: {
    width: "100%",
    height: 1,
    backgroundColor: "#fff",
    marginVertical: 2,
    opacity: 0.3,
  },
  cornerTopLeft: {
    position: "absolute",
    top: 4,
    left: 4,
    alignItems: "center",
  },
  cornerBottomRight: {
    position: "absolute",
    bottom: 4,
    right: 4,
    alignItems: "center",
  },
  rankText: {
    fontWeight: "bold",
    lineHeight: undefined,
  },
  suitText: {
    lineHeight: undefined,
  },
  rotated: {
    transform: [{ rotate: "180deg" }],
  },
  centerSymbol: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  centerSuitText: {
    opacity: 0.8,
  },
  specialCardContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 4,
  },
  specialTitle: {
    color: "#fff",
    fontWeight: "bold",
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.5)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  specialEmoji: {
    marginVertical: 4,
  },
  sparkles: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "80%",
    marginTop: 4,
  },
  sparkle: {
    opacity: 0.8,
  },
  glowEffect: {
    position: "absolute",
    borderRadius: 8,
    backgroundColor: "#FFD700",
    shadowColor: "#FFD700",
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 15,
    zIndex: -1,
  },
});
