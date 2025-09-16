import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from "react-native";
import { WizardCard } from "@/components";
import { WizardDeck } from "@/game";
import { CardSize, Suit } from "@/types";

export const CardDemoScreen: React.FC = () => {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  // Create sample cards for demonstration
  const sampleCards = [
    WizardDeck.createRegularCard(Suit.HEARTS, 14), // Ace of Hearts
    WizardDeck.createRegularCard(Suit.SPADES, 13), // King of Spades
    WizardDeck.createRegularCard(Suit.DIAMONDS, 12), // Queen of Diamonds
    WizardDeck.createRegularCard(Suit.CLUBS, 11), // Jack of Clubs
    WizardDeck.createWizardCard(1),
    WizardDeck.createJesterCard(1),
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Wizard Card Component Demo</Text>

        {/* Size Variants */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Size Variants</Text>
          <View style={styles.row}>
            <View style={styles.cardDemo}>
              <WizardCard card={sampleCards[0]} size={CardSize.SMALL} />
              <Text style={styles.label}>Small</Text>
            </View>
            <View style={styles.cardDemo}>
              <WizardCard card={sampleCards[0]} size={CardSize.MEDIUM} />
              <Text style={styles.label}>Medium</Text>
            </View>
            <View style={styles.cardDemo}>
              <WizardCard card={sampleCards[0]} size={CardSize.LARGE} />
              <Text style={styles.label}>Large</Text>
            </View>
          </View>
        </View>

        {/* Card Types */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Card Types</Text>
          <View style={styles.row}>
            <View style={styles.cardDemo}>
              <WizardCard
                card={sampleCards[0]}
                onPress={() => setSelectedCardId(sampleCards[0].id)}
                isSelected={selectedCardId === sampleCards[0].id}
              />
              <Text style={styles.label}>Regular</Text>
            </View>
            <View style={styles.cardDemo}>
              <WizardCard
                card={sampleCards[4]}
                onPress={() => setSelectedCardId(sampleCards[4].id)}
                isSelected={selectedCardId === sampleCards[4].id}
              />
              <Text style={styles.label}>Wizard</Text>
            </View>
            <View style={styles.cardDemo}>
              <WizardCard
                card={sampleCards[5]}
                onPress={() => setSelectedCardId(sampleCards[5].id)}
                isSelected={selectedCardId === sampleCards[5].id}
              />
              <Text style={styles.label}>Jester</Text>
            </View>
          </View>
        </View>

        {/* All Suits */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>All Suits</Text>
          <View style={styles.row}>
            {sampleCards.slice(0, 4).map((card, index) => (
              <View key={card.id} style={styles.cardDemo}>
                <WizardCard
                  card={card}
                  onPress={() => setSelectedCardId(card.id)}
                  isSelected={selectedCardId === card.id}
                />
                <Text style={styles.label}>{card.suit}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Card States */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Card States</Text>
          <View style={styles.row}>
            <View style={styles.cardDemo}>
              <WizardCard card={sampleCards[1]} isSelected={true} />
              <Text style={styles.label}>Selected</Text>
            </View>
            <View style={styles.cardDemo}>
              <WizardCard card={sampleCards[2]} isWinning={true} />
              <Text style={styles.label}>Winning</Text>
            </View>
            <View style={styles.cardDemo}>
              <WizardCard card={sampleCards[3]} isPlayable={false} />
              <Text style={styles.label}>Unplayable</Text>
            </View>
            <View style={styles.cardDemo}>
              <WizardCard card={sampleCards[0]} showBack={true} />
              <Text style={styles.label}>Card Back</Text>
            </View>
          </View>
        </View>

        {/* Interactive Demo */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interactive Demo</Text>
          <Text style={styles.subtitle}>
            Tap cards to select them - feel the animations!
          </Text>
          <View style={styles.grid}>
            {sampleCards.map((card) => (
              <View key={card.id} style={styles.cardDemo}>
                <WizardCard
                  card={card}
                  onPress={() =>
                    setSelectedCardId(
                      selectedCardId === card.id ? null : card.id
                    )
                  }
                  isSelected={selectedCardId === card.id}
                />
              </View>
            ))}
          </View>
        </View>

        {/* Animation Demo */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Animation States Demo</Text>
          <View style={styles.row}>
            <View style={styles.cardDemo}>
              <WizardCard
                card={sampleCards[0]}
                isSelected={true}
                onPress={() => {}}
              />
              <Text style={styles.label}>Selected + Interactive</Text>
            </View>
            <View style={styles.cardDemo}>
              <WizardCard
                card={sampleCards[4]}
                isWinning={true}
                onPress={() => {}}
              />
              <Text style={styles.label}>Winning + Glow</Text>
            </View>
            <View style={styles.cardDemo}>
              <WizardCard
                card={sampleCards[5]}
                isPlayable={false}
                onPress={() => {}}
              />
              <Text style={styles.label}>Disabled</Text>
            </View>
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
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    flexWrap: "wrap",
  },
  grid: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
  },
  cardDemo: {
    alignItems: "center",
    marginBottom: 16,
  },
  label: {
    marginTop: 8,
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
});
