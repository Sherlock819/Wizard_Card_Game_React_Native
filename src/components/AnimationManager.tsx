import React, { useRef, useEffect, useState, useCallback } from "react";
import { View, StyleSheet } from "react-native";
import {
  GameplayAnimations,
  CardPlayAnimation,
  TrickCollectionAnimation,
  ScoreUpdateAnimation,
  WinnerCelebration,
} from "./GameplayAnimations";
import { CardDealingAnimation } from "./CardDealingAnimation";
import { WizardCard, WizardPlayer, GamePhase } from "@/types";
import { CardPosition } from "@/utils/animations";

export interface AnimationEvent {
  type:
    | "cardPlay"
    | "trickCollection"
    | "scoreUpdate"
    | "phaseTransition"
    | "winnerCelebration"
    | "dealing";
  data: any;
  id: string;
}

interface AnimationManagerProps {
  children: React.ReactNode;
  currentPhase: GamePhase;
  players: WizardPlayer[];
  onAnimationComplete?: (eventId: string) => void;
}

export const AnimationManager: React.FC<AnimationManagerProps> = ({
  children,
  currentPhase,
  players,
  onAnimationComplete,
}) => {
  const [activeAnimations, setActiveAnimations] = useState<AnimationEvent[]>(
    []
  );
  const [completedAnimations, setCompletedAnimations] = useState<Set<string>>(
    new Set()
  );
  const animationQueue = useRef<AnimationEvent[]>([]);

  // Add animation to queue
  const queueAnimation = useCallback((event: AnimationEvent) => {
    animationQueue.current.push(event);
    setActiveAnimations((prev) => [...prev, event]);
  }, []);

  // Complete animation
  const completeAnimation = useCallback(
    (eventId: string) => {
      setCompletedAnimations((prev) => new Set([...prev, eventId]));
      setActiveAnimations((prev) => prev.filter((anim) => anim.id !== eventId));
      onAnimationComplete?.(eventId);
    },
    [onAnimationComplete]
  );

  // Card play animation
  const playCardAnimation = useCallback(
    (
      card: WizardCard,
      fromPosition: CardPosition,
      toPosition: CardPosition,
      eventId?: string
    ) => {
      const id = eventId || `card-play-${Date.now()}`;
      queueAnimation({
        type: "cardPlay",
        data: { card, fromPosition, toPosition },
        id,
      });
      return id;
    },
    [queueAnimation]
  );

  // Trick collection animation
  const collectTrickAnimation = useCallback(
    (
      cards: Array<{ card: WizardCard; currentPosition: CardPosition }>,
      winnerPosition: CardPosition,
      eventId?: string
    ) => {
      const id = eventId || `trick-collection-${Date.now()}`;
      queueAnimation({
        type: "trickCollection",
        data: { cards, winnerPosition },
        id,
      });
      return id;
    },
    [queueAnimation]
  );

  // Score update animation
  const updateScoreAnimation = useCallback(
    (
      player: WizardPlayer,
      scoreChange: number,
      position: { x: number; y: number },
      eventId?: string
    ) => {
      const id = eventId || `score-update-${Date.now()}`;
      queueAnimation({
        type: "scoreUpdate",
        data: { player, scoreChange, position },
        id,
      });
      return id;
    },
    [queueAnimation]
  );

  // Winner celebration animation
  const celebrateWinnerAnimation = useCallback(
    (winner: WizardPlayer, eventId?: string) => {
      const id = eventId || `winner-celebration-${Date.now()}`;
      queueAnimation({
        type: "winnerCelebration",
        data: { winner },
        id,
      });
      return id;
    },
    [queueAnimation]
  );

  // Dealing animation
  const dealCardsAnimation = useCallback(
    (cardsPerPlayer: number, trumpCard?: WizardCard, eventId?: string) => {
      const id = eventId || `dealing-${Date.now()}`;
      queueAnimation({
        type: "dealing",
        data: { cardsPerPlayer, trumpCard },
        id,
      });
      return id;
    },
    [queueAnimation]
  );

  // Render active animations
  const renderAnimations = () => {
    return activeAnimations.map((animation) => {
      if (completedAnimations.has(animation.id)) {
        return null;
      }

      switch (animation.type) {
        case "cardPlay":
          return (
            <CardPlayAnimation
              key={animation.id}
              card={animation.data.card}
              fromPosition={animation.data.fromPosition}
              toPosition={animation.data.toPosition}
              onAnimationComplete={() => completeAnimation(animation.id)}
            />
          );

        case "trickCollection":
          return (
            <TrickCollectionAnimation
              key={animation.id}
              cards={animation.data.cards}
              winnerPosition={animation.data.winnerPosition}
              onCollectionComplete={() => completeAnimation(animation.id)}
            />
          );

        case "scoreUpdate":
          return (
            <ScoreUpdateAnimation
              key={animation.id}
              score={animation.data.player.totalScore}
              previousScore={
                animation.data.player.totalScore - animation.data.scoreChange
              }
              playerName={animation.data.player.name}
              position={animation.data.position}
              onAnimationComplete={() => completeAnimation(animation.id)}
            />
          );

        case "winnerCelebration":
          return (
            <WinnerCelebration
              key={animation.id}
              winner={animation.data.winner}
              onCelebrationComplete={() => completeAnimation(animation.id)}
            />
          );

        case "dealing":
          return (
            <CardDealingAnimation
              key={animation.id}
              players={players}
              cardsPerPlayer={animation.data.cardsPerPlayer}
              trumpCard={animation.data.trumpCard}
              onDealingComplete={() => completeAnimation(animation.id)}
              dealingSpeed="normal"
              showDeck={true}
            />
          );

        default:
          return null;
      }
    });
  };

  // Expose animation controls through ref
  React.useImperativeHandle(React.createRef(), () => ({
    playCardAnimation,
    collectTrickAnimation,
    updateScoreAnimation,
    celebrateWinnerAnimation,
    dealCardsAnimation,
    clearAllAnimations: () => {
      setActiveAnimations([]);
      setCompletedAnimations(new Set());
      animationQueue.current = [];
    },
  }));

  return (
    <View style={styles.container}>
      <GameplayAnimations
        currentPhase={currentPhase}
        onPhaseTransitionComplete={() => {
          // Handle phase transition completion
        }}
      >
        {children}
      </GameplayAnimations>

      {/* Render all active animations */}
      <View style={styles.animationLayer}>{renderAnimations()}</View>
    </View>
  );
};

// Hook to use the animation manager
export const useAnimationManager = () => {
  const animationManagerRef = useRef<any>(null);

  const playCard = useCallback(
    (
      card: WizardCard,
      fromPosition: CardPosition,
      toPosition: CardPosition
    ) => {
      return animationManagerRef.current?.playCardAnimation(
        card,
        fromPosition,
        toPosition
      );
    },
    []
  );

  const collectTrick = useCallback(
    (
      cards: Array<{ card: WizardCard; currentPosition: CardPosition }>,
      winnerPosition: CardPosition
    ) => {
      return animationManagerRef.current?.collectTrickAnimation(
        cards,
        winnerPosition
      );
    },
    []
  );

  const updateScore = useCallback(
    (
      player: WizardPlayer,
      scoreChange: number,
      position: { x: number; y: number }
    ) => {
      return animationManagerRef.current?.updateScoreAnimation(
        player,
        scoreChange,
        position
      );
    },
    []
  );

  const celebrateWinner = useCallback((winner: WizardPlayer) => {
    return animationManagerRef.current?.celebrateWinnerAnimation(winner);
  }, []);

  const dealCards = useCallback(
    (cardsPerPlayer: number, trumpCard?: WizardCard) => {
      return animationManagerRef.current?.dealCardsAnimation(
        cardsPerPlayer,
        trumpCard
      );
    },
    []
  );

  const clearAllAnimations = useCallback(() => {
    animationManagerRef.current?.clearAllAnimations();
  }, []);

  return {
    animationManagerRef,
    animations: {
      playCard,
      collectTrick,
      updateScore,
      celebrateWinner,
      dealCards,
      clearAllAnimations,
    },
  };
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  animationLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: "none",
    zIndex: 1000,
  },
});
