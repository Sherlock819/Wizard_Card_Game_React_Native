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
import { PlayerHand } from "@/components/PlayerHand";
import { WizardDeck } from "@/game";
import { WizardCard, CardSize, Suit } from "@/types";

export const PlayerHandDemoScreen: React.FC = () => {
  const [currentScenario, setCurrentScenario] = useState(0);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [lastPlayedCard, setLastPlayedCard] = useState<WizardCard | null>(null);

  // Create different hand scenarios
  const createHandScenario = (
    title: string,
    description: string,
    cardCount: number,
    includeSpecials: boolean = true,
    legalCardIds: string[] = [],
    fanStyle: boolean = true,
    cardSize: CardSize = CardSize.MEDIUM
  ) => {
    const cards: WizardCard[] = [];

    // Add regular cards
    const suits = [Suit.HEARTS, Suit.DIAMONDS, Suit.CLUBS, Suit.SPADES];
    let cardIndex = 0;

    for (
      let i = 0;
      i < cardCount - (includeSpecials ? 2 : 0) && cardIndex < cardCount;
      i++
    ) {
      const suit = suits[i % suits.length];
      const rank = 2 + (i % 13); // Ranks 2-14
      cards.push(WizardDeck.createRegularCard(suit, rank));
      cardIndex++;
    }

    // Add special cards if requested
    if (includeSpecials && cardIndex < cardCount) {
      cards.push(WizardDeck.createWizardCard(1));
      cardIndex++;
      if (cardIndex < cardCount) {
        cards.push(WizardDeck.createJesterCard(1));
        cardIndex++;
      }
    }

    // Fill remaining slots if needed
    while (cardIndex < cardCount) {
      const suit = suits[cardIndex % suits.length];
      const rank = 2 + (cardIndex % 13);
      cards.push(WizardDeck.createRegularCard(suit, rank));
      cardIndex++;
    }

    return {
      title,
      description,
      cards,
      legalCardIds:
        legalCardIds.length > 0 ? legalCardIds : cards.map((c) => c.id),
      fanStyle,
      cardSize,
    };
  };

  const scenarios = [
    createHandScenario(
      "Small Hand (3 cards)",
      "Early round with few cards - fan layout",
      3,
      true,
      [],
      true,
      CardSize.MEDIUM
    ),
    createHandScenario(
      "Medium Hand (7 cards)",
      "Mid-game hand with good spread",
      7,
      true,
      [],
      true,
      CardSize.MEDIUM
    ),
    createHandScenario(
      "Large Hand (12 cards)",
      "Late round with many cards - fan layout",
      12,
      true,
      [],
      true,
      CardSize.SMALL
    ),
    createHandScenario(
      "Linear Layout",
      "Same hand in scrollable linear layout",
      10,
      true,
      [],
      false,
      CardSize.MEDIUM
    ),
    createHandScenario(
      "Limited Legal Cards",
      "Only hearts and special cards are playable",
      8,
      true,
      [], // Will be set dynamically
      true,
      CardSize.MEDIUM
    ),
    createHandScenario(
      "Single Legal Card",
      "Only one card can be played (must follow suit)",
      6,
      false,
      [], // Will be set dynamically
      true,
      CardSize.MEDIUM
    ),
  ];

  // Set up legal cards for restricted scenarios
  const currentScenarioData = scenarios[currentScenario];
  if (currentScenario === 4) {
    // Only hearts and special cards are legal
    currentScenarioData.legalCardIds = currentScenarioData.cards
      .filter(
        (card) =>
          card.suit === Suit.HEARTS ||
          card.type === "wizard" ||
          card.type === "jester"
      )
      .map((card) => card.id);
  } else if (currentScenario === 5) {
    // Only first spades card is legal
    const spadesCard = currentScenarioData.cards.find(
      (card) => card.suit === Suit.SPADES
    );
    currentScenarioData.legalCardIds = spadesCard ? [spadesCard.id] : [];
  }

  const handleCardPress = (card: WizardCard) => {
    const isLegal = currentScenarioData.legalCardIds.includes(card.id);

    if (!isLegal) {
      Alert.alert("Illegal Play", "This card cannot be played right now.", [
        { text: "OK" },
      ]);
      return;
    }

    if (selectedCardId === card.id) {
      // Play the card
      setLastPlayedCard(card);
      setSelectedCardId(null);
      Alert.alert(
        "Card Played!",
        `You played: ${
          card.type === "regular"
            ? `${card.rank} of ${card.suit}`
            : card.type === "wizard"
            ? "Wizard"
            : "Jester"
        }`,
        [{ text: "OK" }]
      );
    } else {
      // Select the card
      setSelectedCardId(card.id);
    }
  };

  const nextScenario = () => {
    setCurrentScenario((prev) => (prev + 1) % scenarios.length);
    setSelectedCardId(null);
    setLastPlayedCard(null);
  };

  const prevScenario = () => {
    setCurrentScenario(
      (prev) => (prev - 1 + scenarios.length) % scenarios.length
    );
    setSelectedCardId(null);
    setLastPlayedCard(null);
  };

  const clearSelection = () => {
    setSelectedCardId(null);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Player Hand Demo</Text>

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

        {/* Last Played Card */}
        {lastPlayedCard && (
          <View style={styles.lastPlayedContainer}>
            <Text style={styles.lastPlayedText}>
              Last played:{" "}
              {lastPlayedCard.type === "regular"
                ? `${lastPlayedCard.rank} of ${lastPlayedCard.suit}`
                : lastPlayedCard.type === "wizard"
                ? "Wizard"
                : "Jester"}
            </Text>
          </View>
        )}

        {/* Player Hand */}
        <View style={styles.handContainer}>
          <PlayerHand
            cards={currentScenarioData.cards}
            onCardPress={handleCardPress}
            selectedCardId={selectedCardId || undefined}
            legalCardIds={currentScenarioData.legalCardIds}
            fanStyle={currentScenarioData.fanStyle}
            cardSize={currentScenarioData.cardSize}
            showCardCount={true}
          />
        </View>

        {/* Controls */}
        <View style={styles.controlsContainer}>
          <TouchableOpacity
            style={[
              styles.controlButton,
              !selectedCardId && styles.controlButtonDisabled,
            ]}
            onPress={clearSelection}
            disabled={!selectedCardId}
          >
            <Text
              style={[
                styles.controlButtonText,
                !selectedCardId && styles.controlButtonTextDisabled,
              ]}
            >
              Clear Selection
            </Text>
          </TouchableOpacity>
        </View>

        {/* Scenario Details */}
        <View style={styles.detailsContainer}>
          <Text style={styles.detailsTitle}>Scenario Details:</Text>
          <Text style={styles.detailsText}>
            • Total cards: {currentScenarioData.cards.length}
          </Text>
          <Text style={styles.detailsText}>
            • Legal cards: {currentScenarioData.legalCardIds.length}
          </Text>
          <Text style={styles.detailsText}>
            • Layout: {currentScenarioData.fanStyle ? "Fan" : "Linear"}
          </Text>
          <Text style={styles.detailsText}>
            • Card size: {currentScenarioData.cardSize}
          </Text>
          <Text style={styles.detailsText}>
            • Selected: {selectedCardId ? "Yes" : "None"}
          </Text>
        </View>

        {/* Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>Instructions:</Text>
          <Text style={styles.instructionsText}>
            • Tap a card to select it (highlighted cards are legal)
          </Text>
          <Text style={styles.instructionsText}>
            • Tap selected card again to "play" it
          </Text>
          <Text style={styles.instructionsText}>
            • Illegal cards will show an alert when tapped
          </Text>
          <Text style={styles.instructionsText}>
            • Fan layout automatically adjusts for hand size
          </Text>
          <Text style={styles.instructionsText}>
            • Linear layout scrolls horizontally for large hands
          </Text>
        </View>

        {/* Card Breakdown */}
        <View style={styles.cardBreakdownContainer}>
          <Text style={styles.cardBreakdownTitle}>Cards in Hand:</Text>
          <View style={styles.cardBreakdown}>
            {currentScenarioData.cards.map((card, index) => {
              const isLegal = currentScenarioData.legalCardIds.includes(
                card.id
              );
              const isSelected = selectedCardId === card.id;

              return (
                <View key={card.id} style={styles.cardBreakdownItem}>
                  <Text
                    style={[
                      styles.cardBreakdownText,
                      !isLegal && styles.cardBreakdownTextIllegal,
                      isSelected && styles.cardBreakdownTextSelected,
                    ]}
                  >
                    {card.type === "regular"
                      ? `${card.rank} of ${card.suit}`
                      : card.type === "wizard"
                      ? "Wizard"
                      : "Jester"}
                    {!isLegal && " (illegal)"}
                    {isSelected && " (selected)"}
                  </Text>
                </View>
              );
            })}
          </View>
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
  lastPlayedContainer: {
    backgroundColor: "#4CAF50",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: "center",
  },
  lastPlayedText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  handContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    minHeight: 180,
  },
  controlsContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  controlButton: {
    backgroundColor: "#FF9800",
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
  instructionsContainer: {
    backgroundColor: "#E3F2FD",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1976D2",
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 12,
    color: "#1976D2",
    marginBottom: 4,
  },
  cardBreakdownContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardBreakdownTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  cardBreakdown: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  cardBreakdownItem: {
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  cardBreakdownText: {
    fontSize: 12,
    color: "#333",
  },
  cardBreakdownTextIllegal: {
    color: "#f44336",
    textDecorationLine: "line-through",
  },
  cardBreakdownTextSelected: {
    color: "#2196F3",
    fontWeight: "bold",
  },
});
