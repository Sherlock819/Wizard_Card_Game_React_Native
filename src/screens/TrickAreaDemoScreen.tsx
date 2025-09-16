import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { TrickArea } from "@/components/TrickArea";
import { WizardDeck } from "@/game";
import { WizardPlayer, PlayedCard, AIDifficulty, Suit } from "@/types";

export const TrickAreaDemoScreen: React.FC = () => {
  const [currentScenario, setCurrentScenario] = useState(0);
  const [animationStep, setAnimationStep] = useState(0);
  const [showCollection, setShowCollection] = useState(false);

  // Create sample players
  const createSamplePlayers = (): WizardPlayer[] => [
    {
      id: "player1",
      name: "You",
      isAI: false,
      hand: [],
      tricksWon: 0,
      roundScore: 0,
      totalScore: 0,
      scoreHistory: [],
    },
    {
      id: "player2",
      name: "Alice",
      isAI: true,
      aiDifficulty: AIDifficulty.MEDIUM,
      hand: [],
      tricksWon: 0,
      roundScore: 0,
      totalScore: 0,
      scoreHistory: [],
    },
    {
      id: "player3",
      name: "Bob",
      isAI: true,
      aiDifficulty: AIDifficulty.MEDIUM,
      hand: [],
      tricksWon: 0,
      roundScore: 0,
      totalScore: 0,
      scoreHistory: [],
    },
    {
      id: "player4",
      name: "Charlie",
      isAI: true,
      aiDifficulty: AIDifficulty.MEDIUM,
      hand: [],
      tricksWon: 0,
      roundScore: 0,
      totalScore: 0,
      scoreHistory: [],
    },
  ];

  const players = createSamplePlayers();

  // Different scenarios to demonstrate
  const scenarios = [
    {
      title: "Empty Trick Area",
      description: "No cards played yet, showing trump suit",
      playedCards: [] as PlayedCard[],
      trumpSuit: Suit.HEARTS,
      leadSuit: undefined,
      winningCard: undefined,
      currentPlayerIndex: 0,
    },
    {
      title: "First Card Played",
      description: "Alice played the first card (lead suit established)",
      playedCards: [
        {
          card: WizardDeck.createRegularCard(Suit.SPADES, 10),
          playerId: "player2",
          playerName: "Alice",
          playOrder: 0,
        },
      ] as PlayedCard[],
      trumpSuit: Suit.HEARTS,
      leadSuit: Suit.SPADES,
      winningCard: {
        card: WizardDeck.createRegularCard(Suit.SPADES, 10),
        playerId: "player2",
        playerName: "Alice",
        playOrder: 0,
      } as PlayedCard,
      currentPlayerIndex: 2, // Bob's turn
    },
    {
      title: "Two Cards Played",
      description: "Alice and Bob have played, You are winning with trump",
      playedCards: [
        {
          card: WizardDeck.createRegularCard(Suit.SPADES, 10),
          playerId: "player2",
          playerName: "Alice",
          playOrder: 0,
        },
        {
          card: WizardDeck.createRegularCard(Suit.HEARTS, 7), // Trump card
          playerId: "player1",
          playerName: "You",
          playOrder: 1,
        },
      ] as PlayedCard[],
      trumpSuit: Suit.HEARTS,
      leadSuit: Suit.SPADES,
      winningCard: {
        card: WizardDeck.createRegularCard(Suit.HEARTS, 7),
        playerId: "player1",
        playerName: "You",
        playOrder: 1,
      } as PlayedCard,
      currentPlayerIndex: 2, // Bob's turn
    },
    {
      title: "Three Cards Played",
      description: "Bob played a higher trump, now winning",
      playedCards: [
        {
          card: WizardDeck.createRegularCard(Suit.SPADES, 10),
          playerId: "player2",
          playerName: "Alice",
          playOrder: 0,
        },
        {
          card: WizardDeck.createRegularCard(Suit.HEARTS, 7),
          playerId: "player1",
          playerName: "You",
          playOrder: 1,
        },
        {
          card: WizardDeck.createRegularCard(Suit.HEARTS, 12), // Higher trump
          playerId: "player3",
          playerName: "Bob",
          playOrder: 2,
        },
      ] as PlayedCard[],
      trumpSuit: Suit.HEARTS,
      leadSuit: Suit.SPADES,
      winningCard: {
        card: WizardDeck.createRegularCard(Suit.HEARTS, 12),
        playerId: "player3",
        playerName: "Bob",
        playOrder: 2,
      } as PlayedCard,
      currentPlayerIndex: 3, // Charlie's turn
    },
    {
      title: "Complete Trick",
      description: "All four cards played, Charlie wins with Wizard",
      playedCards: [
        {
          card: WizardDeck.createRegularCard(Suit.SPADES, 10),
          playerId: "player2",
          playerName: "Alice",
          playOrder: 0,
        },
        {
          card: WizardDeck.createRegularCard(Suit.HEARTS, 7),
          playerId: "player1",
          playerName: "You",
          playOrder: 1,
        },
        {
          card: WizardDeck.createRegularCard(Suit.HEARTS, 12),
          playerId: "player3",
          playerName: "Bob",
          playOrder: 2,
        },
        {
          card: WizardDeck.createWizardCard(1),
          playerId: "player4",
          playerName: "Charlie",
          playOrder: 3,
        },
      ] as PlayedCard[],
      trumpSuit: Suit.HEARTS,
      leadSuit: Suit.SPADES,
      winningCard: {
        card: WizardDeck.createWizardCard(1),
        playerId: "player4",
        playerName: "Charlie",
        playOrder: 3,
      } as PlayedCard,
      currentPlayerIndex: 0, // Back to You
    },
    {
      title: "Jester Lead",
      description: "Trick with Jester leading (no lead suit)",
      playedCards: [
        {
          card: WizardDeck.createJesterCard(1),
          playerId: "player1",
          playerName: "You",
          playOrder: 0,
        },
        {
          card: WizardDeck.createRegularCard(Suit.DIAMONDS, 14), // Ace
          playerId: "player2",
          playerName: "Alice",
          playOrder: 1,
        },
        {
          card: WizardDeck.createRegularCard(Suit.CLUBS, 5),
          playerId: "player3",
          playerName: "Bob",
          playOrder: 2,
        },
      ] as PlayedCard[],
      trumpSuit: Suit.HEARTS,
      leadSuit: undefined, // Jester doesn't establish lead suit
      winningCard: {
        card: WizardDeck.createRegularCard(Suit.DIAMONDS, 14),
        playerId: "player2",
        playerName: "Alice",
        playOrder: 1,
      } as PlayedCard,
      currentPlayerIndex: 3, // Charlie's turn
    },
  ];

  const currentScenarioData = scenarios[currentScenario];

  const nextScenario = () => {
    setCurrentScenario((prev) => (prev + 1) % scenarios.length);
    setShowCollection(false);
  };

  const prevScenario = () => {
    setCurrentScenario(
      (prev) => (prev - 1 + scenarios.length) % scenarios.length
    );
    setShowCollection(false);
  };

  const simulateCollection = () => {
    if (currentScenarioData.playedCards.length === players.length) {
      setShowCollection(true);
      setTimeout(() => {
        setShowCollection(false);
        Alert.alert(
          "Trick Collected!",
          `${currentScenarioData.winningCard?.playerName} wins the trick!`
        );
      }, 1000);
    } else {
      Alert.alert(
        "Incomplete Trick",
        "All players must play before collecting"
      );
    }
  };

  const handleTrickComplete = () => {
    Alert.alert("Collection Complete", "Cards have been collected!");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Trick Area Demo</Text>

        {/* Scenario Navigation */}
        <View style={styles.scenarioNav}>
          <TouchableOpacity style={styles.navButton} onPress={prevScenario}>
            <Text style={styles.navButtonText}>← Previous</Text>
          </TouchableOpacity>

          <View style={styles.scenarioInfo}>
            <Text style={styles.scenarioTitle}>
              {currentScenarioData.title}
            </Text>
            <Text style={styles.scenarioDescription}>
              {currentScenarioData.description}
            </Text>
            <Text style={styles.scenarioCounter}>
              {currentScenario + 1} of {scenarios.length}
            </Text>
          </View>

          <TouchableOpacity style={styles.navButton} onPress={nextScenario}>
            <Text style={styles.navButtonText}>Next →</Text>
          </TouchableOpacity>
        </View>

        {/* Trick Area */}
        <View style={styles.trickAreaContainer}>
          <TrickArea
            playedCards={currentScenarioData.playedCards}
            players={players}
            trumpSuit={currentScenarioData.trumpSuit}
            leadSuit={currentScenarioData.leadSuit}
            winningCard={currentScenarioData.winningCard}
            currentPlayerIndex={currentScenarioData.currentPlayerIndex}
            onTrickComplete={handleTrickComplete}
            showCollectionAnimation={showCollection}
          />
        </View>

        {/* Controls */}
        <View style={styles.controlsContainer}>
          <TouchableOpacity
            style={[
              styles.controlButton,
              currentScenarioData.playedCards.length !== players.length &&
                styles.controlButtonDisabled,
            ]}
            onPress={simulateCollection}
            disabled={currentScenarioData.playedCards.length !== players.length}
          >
            <Text
              style={[
                styles.controlButtonText,
                currentScenarioData.playedCards.length !== players.length &&
                  styles.controlButtonTextDisabled,
              ]}
            >
              Simulate Collection
            </Text>
          </TouchableOpacity>
        </View>

        {/* Scenario Details */}
        <View style={styles.detailsContainer}>
          <Text style={styles.detailsTitle}>Scenario Details:</Text>
          <Text style={styles.detailsText}>
            • Cards played: {currentScenarioData.playedCards.length}/
            {players.length}
          </Text>
          <Text style={styles.detailsText}>
            • Trump suit:{" "}
            {currentScenarioData.trumpSuit
              ? `${currentScenarioData.trumpSuit} ♥♠♦♣`[
                  ["hearts", "spades", "diamonds", "clubs"].indexOf(
                    currentScenarioData.trumpSuit
                  )
                ]
              : "None"}
          </Text>
          <Text style={styles.detailsText}>
            • Lead suit:{" "}
            {currentScenarioData.leadSuit
              ? `${currentScenarioData.leadSuit} ♥♠♦♣`[
                  ["hearts", "spades", "diamonds", "clubs"].indexOf(
                    currentScenarioData.leadSuit
                  )
                ]
              : "None"}
          </Text>
          <Text style={styles.detailsText}>
            • Current winner:{" "}
            {currentScenarioData.winningCard?.playerName || "None"}
          </Text>
          <Text style={styles.detailsText}>
            • Next to play:{" "}
            {players[currentScenarioData.currentPlayerIndex]?.name}
          </Text>
        </View>

        {/* Card Details */}
        {currentScenarioData.playedCards.length > 0 && (
          <View style={styles.cardDetailsContainer}>
            <Text style={styles.cardDetailsTitle}>Cards Played:</Text>
            {currentScenarioData.playedCards.map((playedCard, index) => (
              <View key={index} style={styles.cardDetail}>
                <Text style={styles.cardDetailText}>
                  {playedCard.playerName}:{" "}
                  {playedCard.card.type === "regular"
                    ? `${playedCard.card.rank} of ${playedCard.card.suit}`
                    : playedCard.card.type === "wizard"
                    ? "Wizard"
                    : "Jester"}
                  {currentScenarioData.winningCard?.card.id ===
                    playedCard.card.id && " 🏆"}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  scrollContent: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 24,
    color: "#333",
  },
  scenarioNav: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  navButton: {
    backgroundColor: "#2196F3",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  navButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  scenarioInfo: {
    flex: 1,
    alignItems: "center",
    marginHorizontal: 16,
  },
  scenarioTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
    marginBottom: 4,
  },
  scenarioDescription: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
    marginBottom: 4,
  },
  scenarioCounter: {
    fontSize: 10,
    color: "#999",
  },
  trickAreaContainer: {
    alignItems: "center",
    marginVertical: 20,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  controlsContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  controlButton: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  controlButtonDisabled: {
    backgroundColor: "#ccc",
  },
  controlButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  controlButtonTextDisabled: {
    color: "#999",
  },
  detailsContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  detailsText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  cardDetailsContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardDetailsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  cardDetail: {
    paddingVertical: 4,
  },
  cardDetailText: {
    fontSize: 14,
    color: "#666",
  },
});
