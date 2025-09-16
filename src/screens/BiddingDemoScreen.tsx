import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { BiddingPanel } from "@/components/BiddingPanel";
import { WizardDeck } from "@/game";
import { WizardPlayer, PlayerBid, AIDifficulty, Suit } from "@/types";

export const BiddingDemoScreen: React.FC = () => {
  const [currentScenario, setCurrentScenario] = useState(0);
  const [lastBid, setLastBid] = useState<number | null>(null);

  // Create sample players
  const createSamplePlayer = (
    id: string,
    name: string,
    handSize: number
  ): WizardPlayer => ({
    id,
    name,
    isAI: id !== "player1",
    aiDifficulty: id !== "player1" ? AIDifficulty.MEDIUM : undefined,
    hand: Array.from({ length: handSize }, (_, i) =>
      WizardDeck.createRegularCard(Suit.HEARTS, i + 2)
    ),
    tricksWon: 0,
    roundScore: 0,
    totalScore: 0,
    scoreHistory: [],
  });

  // Different scenarios to demonstrate
  const scenarios = [
    {
      title: "Round 1 - First Player",
      description: "You are the first player to bid in round 1",
      currentPlayer: createSamplePlayer("player1", "You", 1),
      maxBid: 1,
      otherBids: [] as PlayerBid[],
      isDealer: false,
      dealerRestriction: false,
    },
    {
      title: "Round 3 - Middle Player",
      description: "You are bidding after some players in round 3",
      currentPlayer: createSamplePlayer("player1", "You", 3),
      maxBid: 3,
      otherBids: [
        { playerId: "player2", playerName: "Alice", amount: 1, isValid: true },
        { playerId: "player3", playerName: "Bob", amount: 2, isValid: true },
      ] as PlayerBid[],
      isDealer: false,
      dealerRestriction: false,
    },
    {
      title: "Round 4 - Dealer (No Restriction)",
      description: "You are the dealer, but dealer restriction is off",
      currentPlayer: createSamplePlayer("player1", "You (Dealer)", 4),
      maxBid: 4,
      otherBids: [
        { playerId: "player2", playerName: "Alice", amount: 2, isValid: true },
        { playerId: "player3", playerName: "Bob", amount: 1, isValid: true },
        {
          playerId: "player4",
          playerName: "Charlie",
          amount: 0,
          isValid: true,
        },
      ] as PlayerBid[],
      isDealer: true,
      dealerRestriction: false,
    },
    {
      title: "Round 5 - Dealer (With Restriction)",
      description: "You are the dealer with dealer restriction active",
      currentPlayer: createSamplePlayer("player1", "You (Dealer)", 5),
      maxBid: 5,
      otherBids: [
        { playerId: "player2", playerName: "Alice", amount: 2, isValid: true },
        { playerId: "player3", playerName: "Bob", amount: 1, isValid: true },
        {
          playerId: "player4",
          playerName: "Charlie",
          amount: 1,
          isValid: true,
        },
      ] as PlayerBid[],
      isDealer: true,
      dealerRestriction: true, // Cannot bid 1 (total would be 5)
    },
    {
      title: "Round 6 - Large Hand",
      description: "Later round with more cards and complex bidding",
      currentPlayer: createSamplePlayer("player1", "You", 6),
      maxBid: 6,
      otherBids: [
        { playerId: "player2", playerName: "Alice", amount: 3, isValid: true },
        { playerId: "player3", playerName: "Bob", amount: 0, isValid: true },
      ] as PlayerBid[],
      isDealer: false,
      dealerRestriction: false,
    },
  ];

  const currentScenarioData = scenarios[currentScenario];

  const handleBidSubmit = (amount: number) => {
    setLastBid(amount);
    Alert.alert(
      "Bid Submitted!",
      `You bid ${amount} trick${amount !== 1 ? "s" : ""}`,
      [
        {
          text: "OK",
          onPress: () => {
            // In a real game, this would advance to the next player or phase
          },
        },
      ]
    );
  };

  const handleBidCancel = () => {
    Alert.alert("Bid Cancelled", "You can select a different bid");
  };

  const nextScenario = () => {
    setCurrentScenario((prev) => (prev + 1) % scenarios.length);
    setLastBid(null);
  };

  const prevScenario = () => {
    setCurrentScenario(
      (prev) => (prev - 1 + scenarios.length) % scenarios.length
    );
    setLastBid(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Bidding Panel Demo</Text>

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

        {/* Last Bid Display */}
        {lastBid !== null && (
          <View style={styles.lastBidContainer}>
            <Text style={styles.lastBidText}>
              Last bid submitted: {lastBid} trick{lastBid !== 1 ? "s" : ""}
            </Text>
          </View>
        )}

        {/* Bidding Panel */}
        <BiddingPanel
          currentPlayer={currentScenarioData.currentPlayer}
          maxBid={currentScenarioData.maxBid}
          otherBids={currentScenarioData.otherBids}
          isDealer={currentScenarioData.isDealer}
          dealerRestriction={currentScenarioData.dealerRestriction}
          onBidSubmit={handleBidSubmit}
          onBidCancel={handleBidCancel}
        />

        {/* Scenario Details */}
        <View style={styles.detailsContainer}>
          <Text style={styles.detailsTitle}>Scenario Details:</Text>
          <Text style={styles.detailsText}>
            • Hand size: {currentScenarioData.currentPlayer.hand.length} cards
          </Text>
          <Text style={styles.detailsText}>
            • Max bid: {currentScenarioData.maxBid}
          </Text>
          <Text style={styles.detailsText}>
            • Other bids: {currentScenarioData.otherBids.length}
          </Text>
          <Text style={styles.detailsText}>
            • Is dealer: {currentScenarioData.isDealer ? "Yes" : "No"}
          </Text>
          <Text style={styles.detailsText}>
            • Dealer restriction:{" "}
            {currentScenarioData.dealerRestriction ? "Active" : "Inactive"}
          </Text>
          {currentScenarioData.dealerRestriction &&
            currentScenarioData.isDealer && (
              <Text style={styles.restrictionText}>
                ⚠️ Cannot bid{" "}
                {currentScenarioData.maxBid -
                  currentScenarioData.otherBids.reduce(
                    (sum, bid) => sum + bid.amount,
                    0
                  )}
                (would make total equal to available tricks)
              </Text>
            )}
        </View>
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
  lastBidContainer: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: "center",
  },
  lastBidText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  detailsContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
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
  restrictionText: {
    fontSize: 12,
    color: "#FF9800",
    fontWeight: "500",
    marginTop: 8,
    fontStyle: "italic",
  },
});
