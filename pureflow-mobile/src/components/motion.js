// Small reusable animations (React Native's built-in Animated, no extra libraries).
import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

// Fades in while sliding up a little. `delay` lets lists appear one after another.
export function FadeIn({ delay = 0, children, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 380, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

// Springs in from small to full size. Used for the order-placed tick.
export function PopIn({ children, style }) {
  const v = useRef(new Animated.Value(0.2)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }).start(); }, [v]);
  return <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>;
}
