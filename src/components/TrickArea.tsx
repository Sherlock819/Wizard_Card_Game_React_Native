import React, { useEffect } from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withSequence,
  interpolate,
  runOnJS,
} from "react-native-reanimated";
import { WizardCard } from "./WizardCard";
import {
  PlayedCard,
  WizardPlayer,
  Suit,
  CardSize,
  SUIT_SYMBOLS,
  SUIT_COLORS,
} from "@/types";

interface TrickAreaProps {
  playedCards: PlayedCard[];
  players: WizardPlayer[];
  trumpSuit?: Suit;
  leadSuit?: Suit;
  winningCard?: PlayedCard;
  currentPlayerIndex: number;
  onTrickComplete?: () => void;
  showCollectionAnimation?: boolean;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");
const TRICK_AREA_SIZE = Math.min(screenWidth, screenHeight) * 0.6;
const CARD_POSITIONS_RADIUS = TRICK_AREA_SIZE * 0.3;

export const TrickArea: React.FC<TrickAreaProps> = ({
  playedCards,
  players,
  trumpSuit,
  leadSuit,
  winningCard,
  currentPlayerIndex,
  onTrickComplete,
  showCollectionAnimation = false,
}) => {
  // Animation values
  const containerScale = useSharedValue(1);
  const collectionScale = useSharedValue(1);
  const trumpIndicatorOpacity = useSharedValue(trumpSuit ? 1 : 0);
  const leadSuitOpacity = useSharedValue(0);

  useEffect(() => {
    // Animate lead suit indicator
    if (leadSuit && playedCards.length > 0) {
      leadSuitOpacity.value = withTiming(1, { duration: 300 });
    } else {
      leadSuitOpacity.value = withTiming(0, { duration: 300 });
    }
  }, [leadSuit, playedCards.length]);

  useEffect(() => {
    // Animate trump suit indicator
    trumpIndicatorOpacity.value = withTiming(trumpSuit ? 1 : 0, {
      duration: 300,
    });
  }, [trumpSuit]);

  useEffect(() => {
    // Collection animation when trick is complete
    if (showCollectionAnimation && playedCards.length === players.length) {
      collectionScale.value = withSequence(
        withTiming(1.1, { duration: 200 }),
        withTiming(0.8, { duration: 300 }),
        withTiming(0, { duration: 400 }, () => {
          runOnJS(onTrickComplete || (() => {}))();
        })
      );
    } else {
      collectionScale.value = withSpring(1, { damping: 15, stiffness: 150 });
    }
  }, [showCollectionAnimation, playedCards.length, players.length]);

  // Calculate card positions in a circle
  const getCardPosition = (playerIndex: number, totalPlayers: number) => {
    // Adjust so current player is at bottom
    const adjustedIndex =
      (playerIndex - currentPlayerIndex + totalPlayers) % totalPlayers;
    const angle = (adjustedIndex * 2 * Math.PI) / totalPlayers - Math.PI / 2; // Start from top

    const x = CARD_POSITIONS_RADIUS * Math.cos(angle);
    const y = CARD_POSITIONS_RADIUS * Math.sin(angle);

    return { x, y, angle: angle + Math.PI / 2 };
  };

  // Get player name position (outside the card circle)
  const getPlayerNamePosition = (playerIndex: number, totalPlayers: number) => {
    const adjustedIndex =
      (playerIndex - currentPlayerIndex + totalPlayers) % totalPlayers;
    const angle = (adjustedIndex * 2 * Math.PI) / totalPlayers - Math.PI / 2;

    const nameRadius = CARD_POSITIONS_RADIUS + 60;
    const x = nameRadius * Math.cos(angle);
    const y = nameRadius * Math.sin(angle);

    return { x, y };
  };

  const renderTrumpIndicator = () => {
    if (!trumpSuit) return null;

    const trumpAnimatedStyle = useAnimatedStyle(() => ({
      opacity: trumpIndicatorOpacity.value,
      transform: [{ scale: trumpIndicatorOpacity.value }],
    }));

    return (
      <Animated.View style={[styles.trumpIndicator, trumpAnimatedStyle]}>
        <LinearGradient
          colors={["#FFD700", "#FFA000"]}
          style={styles.trumpIndicatorGradient}
        >
          <Text style={styles.trumpLabel}>Trump</Text>
          <Text style={[styles.trumpSuit, { color: SUIT_COLORS[trumpSuit] }]}>
            {SUIT_SYMBOLS[trumpSuit]}
          </Text>
        </LinearGradient>
      </Animated.View>
    );
  };

  const renderLeadSuitIndicator = () => {
    if (!leadSuit || playedCards.length === 0) return null;

    const leadAnimatedStyle = useAnimatedStyle(() => ({
      opacity: leadSuitOpacity.value,
      transform: [{ scale: leadSuitOpacity.value }],
    }));

    return (
      <Animated.View style={[styles.leadSuitIndicator, leadAnimatedStyle]}>
        <LinearGradient
          colors={["#2196F3", "#1976D2"]}
          style={styles.leadSuitIndicatorGradient}
        >
          <Text style={styles.leadLabel}>Lead</Text>
          <Text style={[styles.leadSuit, { color: SUIT_COLORS[leadSuit] }]}>
            {SUIT_SYMBOLS[leadSuit]}
          </Text>
        </LinearGradient>
      </Animated.View>
    );
  };

  const renderPlayedCards = () => {
    const containerAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: collectionScale.value }],
    }));

    return (
      <Animated.View style={[styles.cardsContainer, containerAnimatedStyle]}>
        {playedCards.map((playedCard, index) => {
          const playerIndex = players.findIndex(
            (p) => p.id === playedCard.playerId
          );
          if (playerIndex === -1) return null;

          const position = getCardPosition(playerIndex, players.length);
          const isWinning = winningCard?.card.id === playedCard.card.id;

          return (
            <View
              key={`${playedCard.card.id}-${index}`}
              style={[
                styles.cardPosition,
                {
                  transform: [
                    { translateX: position.x },
                    { translateY: position.y },
                  ],
                },
              ]}
            >
              <WizardCard
                card={playedCard.card}
                size={CardSize.MEDIUM}
                isWinning={isWinning}
                disabled={true}
              />
            </View>
          );
        })}
      </Animated.View>
    );
  };

  const renderPlayerNames = () => {
    return (
      <View style={styles.playerNamesContainer}>
        {players.map((player, index) => {
          const position = getPlayerNamePosition(index, players.length);
          const hasPlayedCard = playedCards.some(
            (pc) => pc.playerId === player.id
          );
          const isCurrentPlayer = index === currentPlayerIndex;

          return (
            <View
              key={player.id}
              style={[
                styles.playerNamePosition,
                {
                  transform: [
                    { translateX: position.x },
                    { translateY: position.y },
                  ],
                },
              ]}
            >
              <View
                style={[
                  styles.playerNameContainer,
                  hasPlayedCard && styles.playerNamePlayed,
                  isCurrentPlayer && styles.playerNameCurrent,
                ]}
              >
                <Text
                  style={[
                    styles.playerName,
                    hasPlayedCard && styles.playerNamePlayedText,
                    isCurrentPlayer && styles.playerNameCurrentText,
                  ]}
                >
                  {player.name}
                </Text>
                {hasPlayedCard && (
                  <View style={styles.playedIndicator}>
                    <Text style={styles.playedIndicatorText}>✓</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const renderCenterInfo = () => {
    const trickNumber = playedCards.length > 0 ? 1 : 0; // This would come from game state in real implementation
    const cardsPlayed = playedCards.length;
    const cardsRemaining = players.length - cardsPlayed;

    return (
      <View style={styles.centerInfo}>
        <Text style={styles.centerInfoTitle}>Trick {trickNumber}</Text>
        <Text style={styles.centerInfoText}>
          {cardsPlayed}/{players.length} played
        </Text>
        {cardsRemaining > 0 && (
          <Text style={styles.centerInfoSubtext}>
            {cardsRemaining} remaining
          </Text>
        )}
        {winningCard && (
          <View style={styles.winningPlayerInfo}>
            <Text style={styles.winningPlayerText}>
              {winningCard.playerName} winning
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Background circle */}
      <LinearGradient
        colors={["#e8f5e8", "#f0f8f0"]}
        style={styles.backgroundCircle}
      >
        {/* Center info */}
        {renderCenterInfo()}
      </LinearGradient>

      {/* Trump suit indicator */}
      {renderTrumpIndicator()}

      {/* Lead suit indicator */}
      {renderLeadSuitIndicator()}

      {/* Player names */}
      {renderPlayerNames()}

      {/* Played cards */}
      {renderPlayedCards()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: TRICK_AREA_SIZE,
    height: TRICK_AREA_SIZE,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  backgroundCircle: {
    width: TRICK_AREA_SIZE * 0.8,
    height: TRICK_AREA_SIZE * 0.8,
    borderRadius: (TRICK_AREA_SIZE * 0.8) / 2,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#4CAF50",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  centerInfo: {
    alignItems: "center",
  },
  centerInfoTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 4,
  },
  centerInfoText: {
    fontSize: 14,
    color: "#388E3C",
    marginBottom: 2,
  },
  centerInfoSubtext: {
    fontSize: 12,
    color: "#66BB6A",
  },
  winningPlayerInfo: {
    marginTop: 8,
    backgroundColor: "rgba(255, 215, 0, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  winningPlayerText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#FF8F00",
  },
  trumpIndicator: {
    position: "absolute",
    top: 10,
    right: 10,
    borderRadius: 8,
    overflow: "hidden",
  },
  trumpIndicatorGradient: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
  },
  trumpLabel: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 2,
  },
  trumpSuit: {
    fontSize: 16,
    fontWeight: "bold",
  },
  leadSuitIndicator: {
    position: "absolute",
    top: 10,
    left: 10,
    borderRadius: 8,
    overflow: "hidden",
  },
  leadSuitIndicatorGradient: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
  },
  leadLabel: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 2,
  },
  leadSuit: {
    fontSize: 16,
    fontWeight: "bold",
  },
  cardsContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  cardPosition: {
    position: "absolute",
  },
  playerNamesContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  playerNamePosition: {
    position: "absolute",
  },
  playerNameContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
    minWidth: 60,
  },
  playerNamePlayed: {
    backgroundColor: "rgba(76, 175, 80, 0.1)",
    borderColor: "#4CAF50",
  },
  playerNameCurrent: {
    backgroundColor: "rgba(33, 150, 243, 0.1)",
    borderColor: "#2196F3",
    borderWidth: 2,
  },
  playerName: {
    fontSize: 12,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
  },
  playerNamePlayedText: {
    color: "#2E7D32",
  },
  playerNameCurrentText: {
    color: "#1976D2",
  },
  playedIndicator: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#4CAF50",
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  playedIndicatorText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "bold",
  },
});
