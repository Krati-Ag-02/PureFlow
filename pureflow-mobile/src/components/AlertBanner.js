// Slide-down banner shown when the admin changes an order or service status (works in Expo Go too).
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, radius, shadow, space } from '../theme';
import { useStore } from '../store';

export default function AlertBanner() {
  const { alert, dismissAlert } = useStore();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(-160)).current;

  useEffect(() => {
    if (!alert) return undefined;
    y.setValue(-160);
    Animated.spring(y, { toValue: 0, friction: 8, useNativeDriver: true }).start();
    const t = setTimeout(() => Animated.timing(y, { toValue: -160, duration: 250, useNativeDriver: true }).start(() => dismissAlert()), 5000);
    return () => clearTimeout(t);
  }, [alert]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!alert) return null;
  return (
    <Animated.View style={{ position: 'absolute', top: insets.top + 8, left: space.lg, right: space.lg, transform: [{ translateY: y }], zIndex: 50 }}>
      <Pressable onPress={dismissAlert} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.navy, borderRadius: radius.md, padding: space.lg, ...shadow.lift }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' }}><Feather name="bell" size={18} color={colors.snow} /></View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ color: colors.snow, fontFamily: fonts.bold, fontSize: 14 }}>{alert.title}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontFamily: fonts.medium, fontSize: 13, marginTop: 2 }}>{alert.body}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
