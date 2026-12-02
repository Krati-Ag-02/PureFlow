import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { Button, Input, ScreenHeader, Txt } from '../components/ui';
import { colors, fonts, radius, space } from '../theme';
import { useStore } from '../store';
import { friendlyAuthError } from '../api';

export function Logo({ light }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={[s.logoMark, light && { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
        <Feather name="droplet" size={20} color={light ? '#5EEAD4' : colors.teal} />
      </View>
      <Txt style={{ fontFamily: fonts.extrabold, fontSize: 22, marginLeft: 10, color: light ? colors.white : colors.navy }}>PureFlow</Txt>
    </View>
  );
}

export function WelcomeScreen({ navigation }) {
  return (
    <LinearGradient colors={[colors.navy, '#0F3A5F', '#0B6E75']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, padding: space.xl, justifyContent: 'space-between' }}>
        <Logo light />
        <View>
          <View style={s.ring1} /><View style={s.ring2} />
          <Txt v="h1" style={{ color: colors.white, fontSize: 38, lineHeight: 44 }}>Water you can{'\n'}trust at every tap.</Txt>
          <Txt style={{ color: 'rgba(255,255,255,0.78)', marginTop: space.md, fontSize: 16, lineHeight: 24 }}>
            Shop purifiers, spare filters and book a technician, all in one place.
          </Txt>
        </View>
        <View>
          <Button title="Create an account" onPress={() => navigation.navigate('Register')} />
          <Button title="I already have an account" variant="outline" onPress={() => navigation.navigate('Login')}
            style={{ marginTop: space.md, backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.35)' }} />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const valid = (e) => /^\S+@\S+\.\S+$/.test(e);

export function LoginScreen({ navigation }) {
  const { signIn } = useStore();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState({});
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const e = {};
    if (!valid(email)) e.email = 'Enter a valid email address.';
    if (pw.length < 6) e.pw = 'Password must be at least 6 characters.';
    setErr(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try { await signIn(email.trim(), pw); } // the app switches screens automatically once signed in
    catch (x) { setErr({ form: friendlyAuthError(x) }); setLoading(false); }
  };

  return (
    <SafeAreaView style={s.screen}>
      <ScreenHeader title="" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: space.xl }} keyboardShouldPersistTaps="handled">
          <Txt v="h1">Welcome back</Txt>
          <Txt style={{ color: colors.muted, marginTop: 6, marginBottom: space.xl }}>Sign in to track orders and book services.</Txt>
          <Input label="Email" icon="mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" error={err.email} />
          <Input label="Password" icon="lock" value={pw} onChangeText={setPw} secureTextEntry placeholder="At least 6 characters" error={err.pw} />
          {err.form && <Txt v="small" style={{ color: colors.danger, marginBottom: space.md }}>{err.form}</Txt>}
          <Button title="Sign in" onPress={submit} loading={loading} />
          <Pressable onPress={() => navigation.replace('Register')} style={{ alignSelf: 'center', marginTop: space.xl }}>
            <Txt style={{ color: colors.muted }}>New to PureFlow? <Txt style={{ fontFamily: fonts.bold, color: colors.teal }}>Create an account</Txt></Txt>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function RegisterScreen({ navigation }) {
  const { register } = useStore();
  const [role, setRole] = useState('customer');
  const [f, setF] = useState({ name: '', email: '', phone: '', pw: '', business: '', gst: '' });
  const [err, setErr] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  const submit = async () => {
    const e = {};
    if (f.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!valid(f.email)) e.email = 'Enter a valid email address.';
    if (!/^\d{10}$/.test(f.phone)) e.phone = 'Enter a 10-digit mobile number.';
    if (f.pw.length < 6) e.pw = 'Password must be at least 6 characters.';
    if (role === 'dealer' && f.business.trim().length < 2) e.business = 'Enter your business name.';
    setErr(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await register({ name: f.name.trim(), email: f.email.trim(), phone: f.phone, pw: f.pw, role, businessName: f.business.trim(), gstin: f.gst.trim() });
    } catch (x) { setErr({ form: friendlyAuthError(x) }); setLoading(false); }
  };

  return (
    <SafeAreaView style={s.screen}>
      <ScreenHeader title="" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          <Txt v="h1">Create your account</Txt>
          <Txt style={{ color: colors.muted, marginTop: 6, marginBottom: space.xl }}>Choose how you will use PureFlow.</Txt>

          <View style={s.seg}>
            {[['customer', 'Customer', 'user'], ['dealer', 'Dealer', 'briefcase']].map(([k, label, icon]) => (
              <Pressable key={k} onPress={() => setRole(k)} style={[s.segItem, role === k && s.segActive]}>
                <Feather name={icon} size={16} color={role === k ? colors.white : colors.muted} />
                <Txt style={{ marginLeft: 8, fontFamily: fonts.bold, color: role === k ? colors.white : colors.muted }}>{label}</Txt>
              </Pressable>
            ))}
          </View>

          <Input label="Full name" icon="user" value={f.name} onChangeText={set('name')} placeholder="Aarav Sharma" error={err.name} />
          <Input label="Email" icon="mail" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" error={err.email} />
          <Input label="Mobile number" icon="phone" value={f.phone} onChangeText={set('phone')} keyboardType="number-pad" maxLength={10} placeholder="10-digit number" error={err.phone} />
          <Input label="Password" icon="lock" value={f.pw} onChangeText={set('pw')} secureTextEntry placeholder="At least 6 characters" error={err.pw} />

          {role === 'dealer' && (
            <>
              <Input label="Business name" icon="briefcase" value={f.business} onChangeText={set('business')} placeholder="Sharma Water Solutions" error={err.business} />
              <Input label="GSTIN (optional)" icon="file-text" value={f.gst} onChangeText={set('gst')} autoCapitalize="characters" placeholder="22AAAAA0000A1Z5" />
              <View style={[s.note, { marginTop: 0, marginBottom: space.lg, backgroundColor: colors.warnSoft }]}>
                <Feather name="shield" size={16} color={colors.warn} />
                <Txt v="small" style={{ flex: 1, marginLeft: 8, color: colors.warn }}>Dealer accounts are reviewed by PureFlow. You will see retail prices until your application is approved.</Txt>
              </View>
            </>
          )}
          {err.form && <Txt v="small" style={{ color: colors.danger, marginBottom: space.md }}>{err.form}</Txt>}
          <Button title={role === 'dealer' ? 'Submit dealer application' : 'Create account'} onPress={submit} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  logoMark: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.tealSoft, alignItems: 'center', justifyContent: 'center' },
  ring1: { position: 'absolute', right: -60, top: -190, width: 260, height: 260, borderRadius: 130, borderWidth: 1.5, borderColor: 'rgba(94,234,212,0.28)' },
  ring2: { position: 'absolute', right: -20, top: -150, width: 180, height: 180, borderRadius: 90, borderWidth: 1.5, borderColor: 'rgba(94,234,212,0.18)' },
  note: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.tealSoft, borderRadius: radius.md, padding: space.md, marginTop: space.lg },
  seg: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.md, padding: 4, marginBottom: space.xl, borderWidth: 1, borderColor: colors.line },
  segItem: { flex: 1, height: 46, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: colors.navy },
});
