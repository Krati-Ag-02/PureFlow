// Pinch to zoom, drag to move, double-tap to zoom in/out. Built on PanResponder so it needs no native module.
import React, { useRef } from 'react';
import { Animated, Image, PanResponder, View } from 'react-native';

const MAX = 5;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export default function ZoomableImage({ source, size }) {
  const scale = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const g = useRef({ s: 1, x: 0, y: 0, startS: 1, startX: 0, startY: 0, dist: 0, touches: 0, ox: 0, oy: 0, lastTap: 0 }).current;

  const limit = () => { const m = (size * g.s - size) / 2; g.x = clamp(g.x, -m, m); g.y = clamp(g.y, -m, m); };
  const paint = () => { scale.setValue(g.s); tx.setValue(g.x); ty.setValue(g.y); };
  const animateTo = (s) => {
    g.s = s; if (s === 1) { g.x = 0; g.y = 0; }
    Animated.parallel([
      Animated.timing(scale, { toValue: g.s, duration: 200, useNativeDriver: true }),
      Animated.timing(tx, { toValue: g.x, duration: 200, useNativeDriver: true }),
      Animated.timing(ty, { toValue: g.y, duration: 200, useNativeDriver: true }),
    ]).start();
  };

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      g.startX = g.x; g.startY = g.y; g.startS = g.s; g.dist = 0; g.touches = e.nativeEvent.touches.length; g.ox = 0; g.oy = 0;
      const now = Date.now();
      if (g.touches === 1 && now - g.lastTap < 280) animateTo(g.s > 1.05 ? 1 : 2.5);
      g.lastTap = now;
    },
    onPanResponderMove: (e, gs) => {
      const t = e.nativeEvent.touches;
      if (t.length !== g.touches) { g.touches = t.length; g.startX = g.x; g.startY = g.y; g.ox = gs.dx; g.oy = gs.dy; g.dist = 0; g.startS = g.s; }
      if (t.length >= 2) {
        const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
        if (!g.dist) { g.dist = d; g.startS = g.s; }
        g.s = clamp(g.startS * (d / g.dist), 1, MAX);
        limit(); paint();
      } else if (g.s > 1) {
        g.x = g.startX + gs.dx - g.ox; g.y = g.startY + gs.dy - g.oy;
        limit(); paint();
      }
    },
    onPanResponderRelease: () => { g.dist = 0; if (g.s < 1.03) animateTo(1); },
    onPanResponderTerminate: () => { g.dist = 0; },
  })).current;

  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }} {...pan.panHandlers}>
      <Animated.View style={{ width: size, height: size, transform: [{ translateX: tx }, { translateY: ty }, { scale }] }}>
        <Image source={source} resizeMode="contain" style={{ width: size, height: size }} />
      </Animated.View>
    </View>
  );
}
