import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useGame, useSettings } from "@/contexts";
import { AIDifficulty } from "@/types";
import { colors } from "@/constants";
import {
  CardDemoScreen,
  BiddingDemoScreen,
  TrickAreaDemoScreen,
  PlayerHandDemoScreen,
  GameScreen,
} from "@/screens";

export default function HomeScreen() {
  const [showDemo, setShowDemo] = useState<string | false>(false);

  if (showDemo === "cards") {
    return <CardDemoScreen />;
  }

  if (showDemo === "bidding") {
    return <BiddingDemoScreen />;
  }

  if (showDemo === "trick") {
    return <TrickAreaDemoScreen />;
  }

  if (showDemo === "hand") {
    return <PlayerHandDemoScreen />;
  }

  if (showDemo === "game") {
    return <GameScreen onExitGame={() => setShowDemo(false)} />;
  }
  const { gameState, startNewGame, isGameActive, error } = useGame();
  const { soundEnabled } = useSettings();

  const handleStartGame = () => {
    // Create sample players for testing Wizard game
    const samplePlayers = [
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
        name: "AI Player 1",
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
        name: "AI Player 2",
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
        name: "AI Player 3",
        isAI: true,
        aiDifficulty: AIDifficulty.MEDIUM,
        hand: [],
        tricksWon: 0,
        roundScore: 0,
        totalScore: 0,
        scoreHistory: [],
      },
    ];
    startNewGame(samplePlayers);
  };

  return (
    <LinearGradient
      colors={[
        colors.primary.dark,
        colors.primary.medium,
        colors.primary.light,
      ]}
      style={styles.container}
    >
      <Animated.View
        entering={FadeInDown.duration(1000)}
        style={styles.content}
      >
        <Text style={styles.title}>🧙‍♂️ Wizard Card Game</Text>
        <Text style={styles.subtitle}>Welcome to the magical world</Text>

        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>
            Sound: {soundEnabled ? "On" : "Off"}
          </Text>
          <Text style={styles.statusText}>
            Game Status: {isGameActive ? "Active" : "Not started"}
          </Text>

          {gameState && (
            <>
              <Text style={styles.statusText}>Round: {gameState.round}</Text>
              <Text style={styles.statusText}>Phase: {gameState.phase}</Text>
              <Text style={styles.statusText}>
                Current Player:{" "}
                {gameState.players[gameState.currentPlayerIndex]?.name}
              </Text>
              <Text style={styles.statusText}>
                Players: {gameState.players.length}
              </Text>
            </>
          )}
        </View>

        <TouchableOpacity style={styles.button} onPress={handleStartGame}>
          <Text style={styles.buttonText}>
            {isGameActive ? "New Game" : "Start Game"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.demoButton]}
          onPress={() => setShowDemo("cards")}
        >
          <Text style={styles.buttonText}>View Card Demo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.demoButton]}
          onPress={() => setShowDemo("bidding")}
        >
          <Text style={styles.buttonText}>View Bidding Demo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.demoButton]}
          onPress={() => setShowDemo("trick")}
        >
          <Text style={styles.buttonText}>View Trick Area Demo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.demoButton]}
          onPress={() => setShowDemo("hand")}
        >
          <Text style={styles.buttonText}>View Player Hand Demo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.gameButton]}
          onPress={() => setShowDemo("game")}
        >
          <Text style={styles.buttonText}>Play Full Game</Text>
        </TouchableOpacity>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: colors.ui.text,
    textAlign: "center",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: colors.ui.textSecondary,
    textAlign: "center",
    marginBottom: 30,
  },
  statusContainer: {
    marginBottom: 30,
    alignItems: "center",
  },
  statusText: {
    fontSize: 14,
    color: colors.ui.textSecondary,
    marginBottom: 5,
  },
  gameStatsContainer: {
    marginTop: 10,
    alignItems: "center",
  },
  statsTitle: {
    fontSize: 16,
    color: colors.ui.text,
    fontWeight: "bold",
    marginBottom: 5,
  },
  button: {
    backgroundColor: colors.ui.accent,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    elevation: 3,
    shadowColor: colors.ui.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    marginBottom: 10,
  },
  demoButton: {
    backgroundColor: colors.primary.medium,
  },
  gameButton: {
    backgroundColor: colors.ui.accent,
    shadowColor: colors.ui.accent,
    shadowOpacity: 0.4,
  },
  buttonText: {
    color: colors.ui.text,
    fontSize: 18,
    fontWeight: "bold",
  },
});
