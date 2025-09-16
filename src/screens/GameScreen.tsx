import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Alert,
  Dimensions,
  StatusBar,
  TouchableOpacity,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from "react-native-reanimated";
import {
  useGame,
  useGameState,
  useCurrentPlayer,
  useGamePhase,
  usePlayerActions,
  useGameStats,
  useTrickInfo,
} from "@/contexts/GameContext";
import { WizardCard, BiddingPanel, TrickArea, PlayerHand } from "@/components";
import { GamePhase, WizardPlayer, CardSize } from "@/types";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

interface GameScreenProps {
  onExitGame?: () => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({ onExitGame }) => {
  const {
    gameState,
    error,
    loading,
    startNextRound,
    chooseTrumpSuit,
    clearError,
    resetGame,
  } = useGame();

  const currentPlayer = useCurrentPlayer();
  const currentPhase = useGamePhase();
  const gameStats = useGameStats();
  const trickInfo = useTrickInfo();

  // Get human player (assuming first player is human)
  const humanPlayer = gameState?.players.find((p) => !p.isAI);
  const humanPlayerActions = usePlayerActions(humanPlayer?.id || "");

  // Animation values
  const phaseTransition = useSharedValue(0);
  const errorOpacity = useSharedValue(0);

  // Local state
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [showTrumpSelection, setShowTrumpSelection] = useState(false);

  // Handle phase transitions
  useEffect(() => {
    phaseTransition.value = withSpring(1, { damping: 15, stiffness: 150 });
  }, [currentPhase]);

  // Handle errors
  useEffect(() => {
    if (error) {
      errorOpacity.value = withTiming(1, { duration: 300 });
      Alert.alert("Game Error", error, [{ text: "OK", onPress: clearError }]);
    } else {
      errorOpacity.value = withTiming(0, { duration: 300 });
    }
  }, [error]);

  // Handle trump suit selection
  useEffect(() => {
    if (
      currentPhase === GamePhase.TRUMP_REVEAL &&
      gameState?.trumpCard?.type === "wizard" &&
      currentPlayer?.id === humanPlayer?.id
    ) {
      setShowTrumpSelection(true);
    } else {
      setShowTrumpSelection(false);
    }
  }, [currentPhase, gameState?.trumpCard, currentPlayer, humanPlayer]);

  // Handle card selection
  const handleCardPress = async (card: any) => {
    if (!humanPlayer || currentPlayer?.id !== humanPlayer.id) return;

    if (currentPhase === GamePhase.PLAYING) {
      if (selectedCardId === card.id) {
        // Play the selected card
        try {
          await humanPlayerActions.playCard(card.id);
          setSelectedCardId(null);
        } catch (err) {
          // Error handled by context
        }
      } else {
        // Select the card
        if (humanPlayerActions.canPlayCard(card.id)) {
          setSelectedCardId(card.id);
        }
      }
    }
  };

  // Handle bid submission
  const handleBidSubmit = async (amount: number) => {
    if (!humanPlayer) return;

    try {
      await humanPlayerActions.makeBid(amount);
    } catch (err) {
      // Error handled by context
    }
  };

  // Handle trump suit selection
  const handleTrumpSuitChoice = async (suit: any) => {
    try {
      await chooseTrumpSuit(suit);
      setShowTrumpSelection(false);
    } catch (err) {
      // Error handled by context
    }
  };

  // Handle round completion
  const handleRoundComplete = async () => {
    if (gameStats?.round && gameStats.round < gameStats.maxRounds) {
      Alert.alert(
        "Round Complete",
        `Round ${gameStats.round} is finished. Ready for the next round?`,
        [
          { text: "Continue", onPress: startNextRound },
          { text: "Exit Game", onPress: onExitGame },
        ]
      );
    } else {
      // Game complete
      const winner = gameState?.players.reduce((prev, current) =>
        prev.totalScore > current.totalScore ? prev : current
      );

      Alert.alert(
        "Game Complete!",
        `${winner?.name} wins with ${winner?.totalScore} points!`,
        [
          { text: "New Game", onPress: resetGame },
          { text: "Exit", onPress: onExitGame },
        ]
      );
    }
  };

  // Animated styles
  const phaseAnimatedStyle = useAnimatedStyle(() => ({
    opacity: phaseTransition.value,
    transform: [{ scale: phaseTransition.value }],
  }));

  const errorAnimatedStyle = useAnimatedStyle(() => ({
    opacity: errorOpacity.value,
  }));

  // Render loading state
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={["#667eea", "#764ba2"]}
          style={styles.loadingContainer}
        >
          <Text style={styles.loadingText}>Loading...</Text>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  // Render error state
  if (!gameState) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={["#f44336", "#d32f2f"]}
          style={styles.errorContainer}
        >
          <Text style={styles.errorText}>No game state available</Text>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  // Render trump selection overlay
  const renderTrumpSelection = () => {
    if (!showTrumpSelection) return null;

    return (
      <View style={styles.trumpSelectionOverlay}>
        <LinearGradient
          colors={["rgba(0,0,0,0.8)", "rgba(0,0,0,0.9)"]}
          style={styles.trumpSelectionBackground}
        >
          <View style={styles.trumpSelectionContainer}>
            <Text style={styles.trumpSelectionTitle}>Choose Trump Suit</Text>
            <Text style={styles.trumpSelectionSubtitle}>
              A Wizard was revealed. As dealer, choose the trump suit.
            </Text>
            <View style={styles.trumpSuitOptions}>
              {["hearts", "diamonds", "clubs", "spades"].map((suit) => (
                <TouchableOpacity
                  key={suit}
                  style={styles.trumpSuitOption}
                  onPress={() => handleTrumpSuitChoice(suit)}
                >
                  <Text style={styles.trumpSuitText}>
                    {suit === "hearts"
                      ? "♥️"
                      : suit === "diamonds"
                      ? "♦️"
                      : suit === "clubs"
                      ? "♣️"
                      : "♠️"}
                  </Text>
                  <Text style={styles.trumpSuitLabel}>
                    {suit.charAt(0).toUpperCase() + suit.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </LinearGradient>
      </View>
    );
  };

  // Render game info header
  const renderGameInfo = () => (
    <View style={styles.gameInfoContainer}>
      <View style={styles.gameInfoLeft}>
        <Text style={styles.gameInfoText}>
          Round {gameStats?.round}/{gameStats?.maxRounds}
        </Text>
        <Text style={styles.gameInfoSubtext}>
          {currentPhase === GamePhase.BIDDING
            ? "Bidding Phase"
            : currentPhase === GamePhase.PLAYING
            ? "Playing Phase"
            : currentPhase === GamePhase.TRUMP_REVEAL
            ? "Trump Selection"
            : currentPhase === GamePhase.ROUND_END
            ? "Round Complete"
            : "Game Phase"}
        </Text>
      </View>
      <View style={styles.gameInfoRight}>
        <Text style={styles.gameInfoText}>{currentPlayer?.name}'s Turn</Text>
        {gameStats?.leadingPlayer && (
          <Text style={styles.gameInfoSubtext}>
            Leading: {gameStats.leadingPlayer.name}
          </Text>
        )}
      </View>
    </View>
  );

  // Render bidding phase
  const renderBiddingPhase = () => {
    if (currentPhase !== GamePhase.BIDDING || !humanPlayer) return null;

    const otherBids = gameState.bids.filter(
      (bid) => bid.playerId !== humanPlayer.id
    );
    const isDealer =
      gameState.dealerIndex ===
      gameState.players.findIndex((p) => p.id === humanPlayer.id);

    return (
      <Animated.View style={[styles.biddingContainer, phaseAnimatedStyle]}>
        <BiddingPanel
          currentPlayer={humanPlayer}
          maxBid={gameState.round}
          otherBids={otherBids}
          isDealer={isDealer}
          dealerRestriction={true} // This could be a game setting
          onBidSubmit={handleBidSubmit}
          disabled={currentPlayer?.id !== humanPlayer.id}
        />
      </Animated.View>
    );
  };

  // Render playing phase
  const renderPlayingPhase = () => {
    if (currentPhase !== GamePhase.PLAYING || !humanPlayer) return null;

    const legalCards = humanPlayerActions.getLegalCards();
    const legalCardIds = legalCards.map((card) => card.id);

    return (
      <Animated.View style={[styles.playingContainer, phaseAnimatedStyle]}>
        {/* Trick Area */}
        <View style={styles.trickAreaContainer}>
          <TrickArea
            playedCards={gameState.currentTrick.cards}
            players={gameState.players}
            trumpSuit={gameState.trumpSuit}
            leadSuit={trickInfo?.currentTrick.leadSuit}
            winningCard={
              trickInfo?.trickWinner
                ? gameState.currentTrick.cards.find(
                    (pc) => pc.playerId === trickInfo.trickWinner?.id
                  )
                : undefined
            }
            currentPlayerIndex={gameState.currentPlayerIndex}
            showCollectionAnimation={gameState.currentTrick.isComplete}
          />
        </View>

        {/* Player Hand */}
        <View style={styles.playerHandContainer}>
          <PlayerHand
            cards={humanPlayer.hand}
            onCardPress={handleCardPress}
            selectedCardId={selectedCardId || undefined}
            legalCardIds={legalCardIds}
            disabled={currentPlayer?.id !== humanPlayer.id}
            fanStyle={true}
            cardSize={
              humanPlayer.hand.length > 8 ? CardSize.SMALL : CardSize.MEDIUM
            }
            showCardCount={true}
          />
        </View>
      </Animated.View>
    );
  };

  // Render round end phase
  const renderRoundEndPhase = () => {
    if (currentPhase !== GamePhase.ROUND_END) return null;

    return (
      <Animated.View style={[styles.roundEndContainer, phaseAnimatedStyle]}>
        <View style={styles.roundEndContent}>
          <Text style={styles.roundEndTitle}>
            Round {gameStats?.round} Complete!
          </Text>

          {/* Show round results */}
          <View style={styles.roundResultsContainer}>
            {gameState.players.map((player, index) => (
              <View key={player.id} style={styles.playerResult}>
                <Text style={styles.playerResultName}>{player.name}</Text>
                <Text style={styles.playerResultScore}>
                  Bid:{" "}
                  {gameState.bids.find((b) => b.playerId === player.id)
                    ?.amount || 0}{" "}
                  | Won: {player.tricksWon} | Score: +{player.roundScore}
                </Text>
                <Text style={styles.playerResultTotal}>
                  Total: {player.totalScore}
                </Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={styles.continueButton}
            onPress={handleRoundComplete}
          >
            <Text style={styles.continueButtonText}>
              {gameStats?.round && gameStats.round < gameStats.maxRounds
                ? "Continue to Next Round"
                : "View Final Results"}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={["#667eea", "#764ba2", "#f093fb"]}
        style={styles.background}
      >
        {/* Game Info Header */}
        {renderGameInfo()}

        {/* Phase-specific content */}
        <View style={styles.gameContent}>
          {renderBiddingPhase()}
          {renderPlayingPhase()}
          {renderRoundEndPhase()}
        </View>

        {/* Trump Selection Overlay */}
        {renderTrumpSelection()}

        {/* Error Overlay */}
        {error && (
          <Animated.View style={[styles.errorOverlay, errorAnimatedStyle]}>
            <Text style={styles.errorOverlayText}>{error}</Text>
          </Animated.View>
        )}
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 24,
    color: "#fff",
    fontWeight: "bold",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 18,
    color: "#fff",
    textAlign: "center",
    margin: 20,
  },
  gameInfoContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  gameInfoLeft: {
    flex: 1,
  },
  gameInfoRight: {
    flex: 1,
    alignItems: "flex-end",
  },
  gameInfoText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
  },
  gameInfoSubtext: {
    fontSize: 12,
    color: "#e8eaf6",
    marginTop: 2,
  },
  gameContent: {
    flex: 1,
  },
  biddingContainer: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  playingContainer: {
    flex: 1,
  },
  trickAreaContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
  },
  playerHandContainer: {
    paddingBottom: 20,
  },
  roundEndContainer: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  roundEndContent: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
  },
  roundEndTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  roundResultsContainer: {
    width: "100%",
    marginBottom: 24,
  },
  playerResult: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  playerResultName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  playerResultScore: {
    fontSize: 14,
    color: "#666",
    flex: 2,
    textAlign: "center",
  },
  playerResultTotal: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2196F3",
    flex: 1,
    textAlign: "right",
  },
  continueButton: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 8,
  },
  continueButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  trumpSelectionOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  trumpSelectionBackground: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  trumpSelectionContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    margin: 20,
    alignItems: "center",
  },
  trumpSelectionTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  trumpSelectionSubtitle: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
  },
  trumpSuitOptions: {
    flexDirection: "row",
    gap: 16,
  },
  trumpSuitOption: {
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#f5f5f5",
    minWidth: 80,
  },
  trumpSuitText: {
    fontSize: 32,
    marginBottom: 8,
  },
  trumpSuitLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  errorOverlay: {
    position: "absolute",
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: "rgba(244, 67, 54, 0.9)",
    borderRadius: 8,
    padding: 16,
    zIndex: 999,
  },
  errorOverlayText: {
    color: "#fff",
    fontSize: 14,
    textAlign: "center",
  },
});
