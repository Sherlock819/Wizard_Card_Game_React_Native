import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolateColor,
} from "react-native-reanimated";
import { WizardPlayer, PlayerBid } from "@/types";

interface BiddingPanelProps {
  currentPlayer: WizardPlayer;
  maxBid: number;
  otherBids: PlayerBid[];
  isDealer: boolean;
  dealerRestriction: boolean;
  onBidSubmit: (amount: number) => void;
  onBidCancel?: () => void;
  disabled?: boolean;
}

export const BiddingPanel: React.FC<BiddingPanelProps> = ({
  currentPlayer,
  maxBid,
  otherBids,
  isDealer,
  dealerRestriction,
  onBidSubmit,
  onBidCancel,
  disabled = false,
}) => {
  const [selectedBid, setSelectedBid] = useState<number | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Animation values
  const panelOpacity = useSharedValue(0);
  const panelScale = useSharedValue(0.8);
  const confirmButtonScale = useSharedValue(1);

  useEffect(() => {
    // Animate panel entrance
    panelOpacity.value = withTiming(1, { duration: 300 });
    panelScale.value = withSpring(1, { damping: 15, stiffness: 150 });
  }, []);

  // Calculate forbidden bid (dealer restriction)
  const totalOtherBids = otherBids.reduce((sum, bid) => sum + bid.amount, 0);
  const forbiddenBid =
    isDealer && dealerRestriction ? maxBid - totalOtherBids : -1;

  // Generate bid options
  const bidOptions = Array.from({ length: maxBid + 1 }, (_, i) => i);

  const isBidValid = (bid: number): boolean => {
    return bid !== forbiddenBid;
  };

  const getBidValidationMessage = (bid: number): string | null => {
    if (bid === forbiddenBid) {
      return `Dealer cannot bid ${bid} (total would equal ${maxBid} tricks)`;
    }
    return null;
  };

  const handleBidSelect = (bid: number) => {
    if (disabled) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!isBidValid(bid)) {
      const message = getBidValidationMessage(bid);
      if (message) {
        Alert.alert("Invalid Bid", message);
      }
      return;
    }

    setSelectedBid(bid);
    setShowConfirmation(true);
  };

  const handleConfirmBid = () => {
    if (selectedBid !== null && isBidValid(selectedBid)) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      confirmButtonScale.value = withSpring(
        0.9,
        { damping: 10, stiffness: 300 },
        () => {
          confirmButtonScale.value = withSpring(1, {
            damping: 15,
            stiffness: 200,
          });
        }
      );
      onBidSubmit(selectedBid);
    }
  };

  const handleCancelBid = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedBid(null);
    setShowConfirmation(false);
    onBidCancel?.();
  };

  // Animated styles
  const panelAnimatedStyle = useAnimatedStyle(() => ({
    opacity: panelOpacity.value,
    transform: [{ scale: panelScale.value }],
  }));

  const confirmButtonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: confirmButtonScale.value }],
  }));

  const renderBidOption = (bid: number) => {
    const isSelected = selectedBid === bid;
    const isValid = isBidValid(bid);
    const isHighlighted = isSelected || !isValid;

    return (
      <TouchableOpacity
        key={bid}
        style={[
          styles.bidOption,
          isSelected && styles.selectedBidOption,
          !isValid && styles.invalidBidOption,
        ]}
        onPress={() => handleBidSelect(bid)}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <LinearGradient
          colors={
            isSelected
              ? ["#4CAF50", "#45a049"]
              : !isValid
              ? ["#f44336", "#d32f2f"]
              : ["#2196F3", "#1976D2"]
          }
          style={styles.bidOptionGradient}
        >
          <Text
            style={[styles.bidOptionText, !isValid && styles.invalidBidText]}
          >
            {bid}
          </Text>
        </LinearGradient>
        {!isValid && (
          <View style={styles.invalidIndicator}>
            <Text style={styles.invalidIndicatorText}>✕</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderOtherPlayerBids = () => (
    <View style={styles.otherBidsContainer}>
      <Text style={styles.otherBidsTitle}>Other Players' Bids:</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {otherBids.map((bid, index) => (
          <View key={`${bid.playerId}-${index}`} style={styles.otherBidItem}>
            <Text style={styles.otherBidPlayerName}>{bid.playerName}</Text>
            <View style={styles.otherBidValue}>
              <Text style={styles.otherBidValueText}>{bid.amount}</Text>
            </View>
          </View>
        ))}
        {otherBids.length === 0 && (
          <Text style={styles.noBidsText}>No bids yet</Text>
        )}
      </ScrollView>
    </View>
  );

  const renderBidSummary = () => {
    const totalBids = totalOtherBids + (selectedBid || 0);
    const tricksAvailable = maxBid;

    return (
      <View style={styles.bidSummary}>
        <Text style={styles.bidSummaryTitle}>Bid Summary</Text>
        <View style={styles.bidSummaryRow}>
          <Text style={styles.bidSummaryLabel}>Total Bids:</Text>
          <Text style={styles.bidSummaryValue}>{totalBids}</Text>
        </View>
        <View style={styles.bidSummaryRow}>
          <Text style={styles.bidSummaryLabel}>Tricks Available:</Text>
          <Text style={styles.bidSummaryValue}>{tricksAvailable}</Text>
        </View>
        {isDealer && dealerRestriction && (
          <View style={styles.dealerWarning}>
            <Text style={styles.dealerWarningText}>
              ⚠️ As dealer, you cannot bid {forbiddenBid} (total would equal
              available tricks)
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <Animated.View style={[styles.container, panelAnimatedStyle]}>
      <LinearGradient colors={["#667eea", "#764ba2"]} style={styles.background}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>
              {currentPlayer.name}, place your bid!
            </Text>
            <Text style={styles.subtitle}>
              You have {currentPlayer.hand.length} cards
              {isDealer && " (You are the dealer)"}
            </Text>
          </View>

          {/* Other players' bids */}
          {renderOtherPlayerBids()}

          {/* Bid summary */}
          {renderBidSummary()}

          {/* Bid options */}
          <View style={styles.bidOptionsContainer}>
            <Text style={styles.bidOptionsTitle}>Select your bid:</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.bidOptionsScroll}
            >
              {bidOptions.map(renderBidOption)}
            </ScrollView>
          </View>

          {/* Confirmation */}
          {showConfirmation && selectedBid !== null && (
            <View style={styles.confirmationContainer}>
              <Text style={styles.confirmationText}>
                Confirm bid of {selectedBid} trick{selectedBid !== 1 ? "s" : ""}
                ?
              </Text>
              <View style={styles.confirmationButtons}>
                <TouchableOpacity
                  style={[styles.button, styles.cancelButton]}
                  onPress={handleCancelBid}
                  disabled={disabled}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <Animated.View style={confirmButtonAnimatedStyle}>
                  <TouchableOpacity
                    style={[styles.button, styles.confirmButton]}
                    onPress={handleConfirmBid}
                    disabled={disabled}
                  >
                    <LinearGradient
                      colors={["#4CAF50", "#45a049"]}
                      style={styles.confirmButtonGradient}
                    >
                      <Text style={styles.confirmButtonText}>Confirm Bid</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </View>
          )}
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 16,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  background: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  header: {
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "#e8eaf6",
    textAlign: "center",
  },
  otherBidsContainer: {
    marginBottom: 16,
  },
  otherBidsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  otherBidItem: {
    alignItems: "center",
    marginRight: 16,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 8,
    padding: 8,
    minWidth: 60,
  },
  otherBidPlayerName: {
    fontSize: 12,
    color: "#e8eaf6",
    marginBottom: 4,
  },
  otherBidValue: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  otherBidValueText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#fff",
  },
  noBidsText: {
    fontSize: 14,
    color: "#e8eaf6",
    fontStyle: "italic",
  },
  bidSummary: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  bidSummaryTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  bidSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  bidSummaryLabel: {
    fontSize: 14,
    color: "#e8eaf6",
  },
  bidSummaryValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#fff",
  },
  dealerWarning: {
    marginTop: 8,
    padding: 8,
    backgroundColor: "rgba(255, 193, 7, 0.2)",
    borderRadius: 4,
    borderLeftWidth: 3,
    borderLeftColor: "#FFC107",
  },
  dealerWarningText: {
    fontSize: 12,
    color: "#fff",
    fontWeight: "500",
  },
  bidOptionsContainer: {
    marginBottom: 16,
  },
  bidOptionsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 12,
  },
  bidOptionsScroll: {
    paddingHorizontal: 4,
  },
  bidOption: {
    marginHorizontal: 4,
    borderRadius: 8,
    overflow: "hidden",
    position: "relative",
  },
  bidOptionGradient: {
    width: 50,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
  },
  selectedBidOption: {
    transform: [{ scale: 1.1 }],
  },
  invalidBidOption: {
    opacity: 0.7,
  },
  bidOptionText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
  invalidBidText: {
    textDecorationLine: "line-through",
  },
  invalidIndicator: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#f44336",
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  invalidIndicatorText: {
    fontSize: 12,
    color: "#fff",
    fontWeight: "bold",
  },
  confirmationContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  confirmationText: {
    fontSize: 16,
    color: "#fff",
    marginBottom: 16,
    textAlign: "center",
  },
  confirmationButtons: {
    flexDirection: "row",
    gap: 12,
  },
  button: {
    borderRadius: 8,
    overflow: "hidden",
  },
  cancelButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  cancelButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  confirmButton: {
    overflow: "hidden",
  },
  confirmButtonGradient: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  confirmButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
