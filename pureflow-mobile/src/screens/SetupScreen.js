import React from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, EmptyState, Txt } from '../components/ui';
import { colors, space } from '../theme';

export default function SetupScreen() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: space.xl }}>
        <EmptyState icon="settings" title="Connect Firebase" text="PureFlow needs your Firebase project details before it can sign people in." />
        <Card>
          <Txt v="h3">What to do</Txt>
          <Txt style={{ marginTop: 8 }}>1. Open src/firebaseConfig.js in the project.{'\n'}2. Replace each YOUR_... value with the values from your Firebase web app.{'\n'}3. Save the file. The app reloads by itself.</Txt>
          <Txt v="small" style={{ marginTop: 12 }}>The full steps are in SETUP.md.</Txt>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
