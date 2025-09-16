import React, { useRef, useEffect } from "react";
import { Animated, StyleSheet, ViewStyle } from "react-native";
import { WizardCard as WizardCardComponent } from "./WizardCard";
import { WizardCard } from "@/types";
import { WizardAnimations, CardPosition } from "@/utils/animations";

interface AnimatedCardProps {
  card: WizardCard;
  isVisible?: boolean;
  isSelected?: boolean;
  onPress?: () => void;
  style?: ViewStyle;

  // Animation props
  animateEntry?: boolean;
  entryDelay?: number;
  fromPosition?: CardPosition;
  toPosition?: CardPosition;

  // Flip animation
  isFlipped?: boolean;
  flipDuration?: number;

  // Glow effect
  shouldGlow?: boolean;
  glowColor?: string;

  // Scale animation
  shouldPulse?: boolean;
  pulseScale?: number;

  // Rotation
  rotation?: number;

  // Callbacks
  onAnimationComplete?: () => void;
}

export const AnimatedCard: React.FC<AnimatedCardProps> = ({
  card,
  isVisible = true,
  isSelected = false,
  onPress,
  style,
  animateEntry = false,
  entryDelay = 0,
  fromPosition,
  toPosition,
  isFlipped = false,
  flipDuration = 600,
  shouldGlow = false,
  glowColor = "#FFD700",
  shouldPulse = false,
  pulseScale = 1.1,
  rotation = 0,
  onAnimationComplete,
}) => {
  // Animation values
  const positionValue = useRef(new Animated.ValueXY()).current;
  const scaleValue = useRef(new Animated.Value(1)).current;
  const rotationValue = useRef(new Animated.Value(rotation)).current;
  const flipValue = useRef(new Animated.Value(isFlipped ? 1 : 0)).current;
  const glowValue = useRef(new Animated.Value(0)).current;
  const opacityValue = useRef(new Animated.Value(isVisible ? 1 : 0)).current;

  // Entry animation effect
  useEffect(() => {
    if (animateEntry && fromPosition && toPosition) {
      const animation = WizardAnimations.createCardPlayAnimation(
        positionValue,
        rotationValue,
        fromPosition,
        toPosition,
        { delay: entryDelay }
      );

      animation.start(onAnimationComplete);
    }
  }, [animateEntry, fromPosition, toPosition, entryDelay]);

  // Flip animation effect
  useEffect(() => {
    const animation = Animated.timing(flipValue, {
      toValue: isFlipped ? 1 : 0,
      duration: flipDuration,
      useNativeDriver: true,
    });

    animation.start();
  }, [isFlipped, flipDuration]);

  // Glow animation effect
  useEffect(() => {
    if (shouldGlow) {
      const glowAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(glowValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(glowValue, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );

      glowAnimation.start();
      return () => glowAnimation.stop();
    } else {
      glowValue.setValue(0);
    }
  }, [shouldGlow]);

  // Pulse animation effect
  useEffect(() => {
    if (shouldPulse) {
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(scaleValue, {
            toValue: pulseScale,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(scaleValue, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );

      pulseAnimation.start();
      return () => pulseAnimation.stop();
    } else {
      scaleValue.setValue(1);
    }
  }, [shouldPulse, pulseScale]);

  // Visibility animation effect
  useEffect(() => {
    const animation = Animated.timing(opacityValue, {
      toValue: isVisible ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    });

    animation.start();
  }, [isVisible]);

  // Rotation effect
  useEffect(() => {
    const animation = Animated.timing(rotationValue, {
      toValue: rotation,
      duration: 300,
      useNativeDriver: true,
    });

    animation.start();
  }, [rotation]);

  // Interpolated values
  const flipInterpolation = WizardAnimations.interpolateFlip(flipValue);
  const rotationInterpolation =
    WizardAnimations.interpolateRotation(rotationValue);

  const glowOpacity = glowValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.8],
  });

  const glowScale = glowValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.05],
  });

  // Animation styles
  const animatedStyle = {
    transform: [
      { translateX: positionValue.x },
      { translateY: positionValue.y },
      { scale: scaleValue },
      { rotateY: flipInterpolation.front },
      { rotate: rotationInterpolation },
    ],
    opacity: opacityValue,
  };

  const glowStyle = {
    position: "absolute" as const,
    top: -5,
    left: -5,
    right: -5,
    bottom: -5,
    backgroundColor: glowColor,
    borderRadius: 15,
    opacity: glowOpacity,
    transform: [{ scale: glowScale }],
  };

  return (
    <Animated.View style={[styles.container, animatedStyle, style]}>
      {/* Glow effect */}
      {shouldGlow && <Animated.View style={glowStyle} />}

      {/* Card component */}
      <WizardCardComponent
        card={card}
        isSelected={isSelected}
        onPress={onPress}
        style={styles.card}
      />
    </Animated.View>
  );
};

// Method to animate multiple cards in sequence
export const animateCardSequence = (
  cards: Array<{
    ref: React.RefObject<any>;
    fromPosition: CardPosition;
    toPosition: CardPosition;
  }>,
  staggerDelay: number = 100,
  onComplete?: () => void
): void => {
  const animations = cards
    .map((cardData, index) => {
      const { ref, fromPosition, toPosition } = cardData;

      if (!ref.current) return null;

      const positionValue = new Animated.ValueXY();
      const rotationValue = new Animated.Value(fromPosition.rotation || 0);

      return WizardAnimations.createCardPlayAnimation(
        positionValue,
        rotationValue,
        fromPosition,
        toPosition,
        { delay: index * staggerDelay }
      );
    })
    .filter(Boolean);

  if (animations.length > 0) {
    Animated.parallel(animations).start(onComplete);
  }
};

// Hook for managing card animations
export const useCardAnimation = (initialPosition?: CardPosition) => {
  const positionValue = useRef(
    new Animated.ValueXY(initialPosition || { x: 0, y: 0 })
  ).current;
  const scaleValue = useRef(new Animated.Value(1)).current;
  const rotationValue = useRef(
    new Animated.Value(initialPosition?.rotation || 0)
  ).current;
  const flipValue = useRef(new Animated.Value(0)).current;
  const glowValue = useRef(new Animated.Value(0)).current;
  const opacityValue = useRef(new Animated.Value(1)).current;

  const animateToPosition = (
    toPosition: CardPosition,
    duration: number = 500,
    onComplete?: () => void
  ) => {
    const animation = WizardAnimations.createCardPlayAnimation(
      positionValue,
      rotationValue,
      {
        x: positionValue.x._value,
        y: positionValue.y._value,
        rotation: rotationValue._value,
      },
      toPosition,
      { duration }
    );

    animation.start(onComplete);
  };

  const animateFlip = (
    flipped: boolean,
    duration: number = 600,
    onComplete?: () => void
  ) => {
    const animation = Animated.timing(flipValue, {
      toValue: flipped ? 1 : 0,
      duration,
      useNativeDriver: true,
    });

    animation.start(onComplete);
  };

  const animateGlow = (shouldGlow: boolean) => {
    if (shouldGlow) {
      const glowAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(glowValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(glowValue, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      glowAnimation.start();
      return glowAnimation;
    } else {
      glowValue.setValue(0);
      return null;
    }
  };

  const animateScale = (
    scale: number,
    duration: number = 300,
    onComplete?: () => void
  ) => {
    const animation = Animated.timing(scaleValue, {
      toValue: scale,
      duration,
      useNativeDriver: true,
    });

    animation.start(onComplete);
  };

  const resetAnimation = () => {
    WizardAnimations.resetAnimatedValues([
      positionValue,
      scaleValue,
      rotationValue,
      flipValue,
      glowValue,
      opacityValue,
    ]);
  };

  return {
    values: {
      position: positionValue,
      scale: scaleValue,
      rotation: rotationValue,
      flip: flipValue,
      glow: glowValue,
      opacity: opacityValue,
    },
    animations: {
      animateToPosition,
      animateFlip,
      animateGlow,
      animateScale,
      resetAnimation,
    },
  };
};

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  card: {
    // Card-specific styles will be handled by WizardCard component
  },
});
