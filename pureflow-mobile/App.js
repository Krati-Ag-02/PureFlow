import React from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import {
  useFonts, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { StoreProvider, useStore } from './src/store';
import { colors, fonts } from './src/theme';
import { WelcomeScreen, LoginScreen, RegisterScreen } from './src/screens/AuthScreens';
import { HomeScreen, ExploreScreen, ProductScreen } from './src/screens/ShopScreens';
import { CartScreen, CheckoutScreen, OrderConfirmationScreen, OrdersScreen, OrderDetailsScreen } from './src/screens/OrderScreens';
import { BookServiceScreen, ServiceHistoryScreen, ProfileScreen, EditProfileScreen, DealerDashboardScreen } from './src/screens/AccountScreens';
import SetupScreen from './src/screens/SetupScreen';
import PaymentScreen from './src/screens/PaymentScreen';
import { isConfigured } from './src/api';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bg, primary: colors.teal } };

function Tabs() {
  const { cartCount } = useStore();
  const insets = useSafeAreaInsets();
  const icons = { Home: 'home', Explore: 'grid', Cart: 'shopping-bag', Orders: 'package', Profile: 'user' };
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: { height: 62 + insets.bottom, paddingTop: 8, paddingBottom: insets.bottom + 6, borderTopWidth: 0, backgroundColor: colors.white, elevation: 16 },
        tabBarIcon: ({ color }) => <Feather name={icons[route.name]} size={22} color={color} />,
        tabBarBadge: route.name === 'Cart' && cartCount > 0 ? cartCount : undefined,
        tabBarBadgeStyle: { backgroundColor: colors.navy, color: colors.white, fontFamily: fonts.bold },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} options={{ tabBarLabel: 'Shop' }} />
      <Tab.Screen name="Cart" component={CartScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function Root() {
  const { user, authReady } = useStore();
  if (!authReady) return <View style={{ flex: 1, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#5EEAD4" /></View>;
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      {!user ? (
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Main" component={Tabs} />
          <Stack.Screen name="Product" component={ProductScreen} />
          <Stack.Screen name="Checkout" component={CheckoutScreen} />
          <Stack.Screen name="MockPayment" component={PaymentScreen} />
          <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} options={{ gestureEnabled: false }} />
          <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} />
          <Stack.Screen name="BookService" component={BookServiceScreen} />
          <Stack.Screen name="ServiceHistory" component={ServiceHistoryScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="DealerDashboard" component={DealerDashboardScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  const [loaded] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  if (!loaded) {
    return <View style={{ flex: 1, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#5EEAD4" /></View>;
  }
  if (!isConfigured()) return <SafeAreaProvider><SetupScreen /></SafeAreaProvider>;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="dark" />
          <Root />
        </NavigationContainer>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
