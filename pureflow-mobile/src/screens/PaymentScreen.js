import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Button, Card, Input, ScreenHeader, Txt } from '../components/ui';
import { BANKS, startPayment, validatePayment } from '../payments';
import { colors, fonts, inr, radius, space } from '../theme';
import { useStore } from '../store';

const METHODS = [['upi', 'UPI', 'smartphone'], ['card', 'Card', 'credit-card'], ['netbanking', 'Netbanking', 'globe']];

export default function PaymentScreen({ navigation, route }) {
  const { total, placeOrder } = useStore();
  const { address } = route.params;
  const [method, setMethod] = useState('upi');
  const [d, setD] = useState({ upi: '', card: '', expiry: '', cvv: '', holder: '', bank: '' });
  const [err, setErr] = useState({});
  const [phase, setPhase] = useState('form'); // form | processing
  const [failure, setFailure] = useState('');
  const set = (k) => (v) => setD((x) => ({ ...x, [k]: v }));
  const fmtCard = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  const fmtExp = (v) => { const x = v.replace(/\D/g, '').slice(0, 4); return x.length > 2 ? x.slice(0, 2) + '/' + x.slice(2) : x; };

  const pay = async () => {
    const e = validatePayment(method, d);
    setErr(e); setFailure('');
    if (Object.keys(e).length) return;
    setPhase('processing');
    const res = await startPayment({ amount: total, method, details: d });
    if (!res.ok) { setPhase('form'); setFailure(res.reason); return; }
    try {
      const id = await placeOrder(address, { method: 'online_demo', status: 'paid_demo', reference: res.reference });
      navigation.replace('OrderConfirmation', { id });
    } catch (x) {
      setPhase('form'); setFailure(x?.message || 'Payment went through but the order could not be saved. Please try again.');
    }
  };

  if (phase === 'processing') {
    return (
      <SafeAreaView style={[s.screen, { alignItems: 'center', justifyContent: 'center' }]}>
        <View style={s.spinnerRing}><Feather name="lock" size={30} color={colors.teal} /></View>
        <Txt v="h2" style={{ marginTop: space.xl }}>Processing payment…</Txt>
        <Txt style={{ color: colors.muted, marginTop: 6 }}>Please do not close the app.</Txt>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="Secure payment" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <View style={s.demo}>
          <Feather name="info" size={16} color={colors.warn} />
          <Txt v="small" style={{ flex: 1, marginLeft: 8, color: colors.warn }}>Demo payment. This is a practice screen: no real money moves and no bank is contacted.</Txt>
        </View>
        <Card style={{ alignItems: 'center', marginVertical: space.lg }}>
          <Txt v="small">Amount to pay</Txt>
          <Txt v="h1" style={{ fontSize: 34 }}>{inr(total)}</Txt>
        </Card>

        <View style={s.tabs}>
          {METHODS.map(([k, label, icon]) => (
            <Pressable key={k} onPress={() => { setMethod(k); setErr({}); setFailure(''); }} style={[s.tab, method === k && s.tabOn]}>
              <Feather name={icon} size={16} color={method === k ? colors.white : colors.muted} />
              <Txt style={{ marginLeft: 6, fontFamily: fonts.bold, fontSize: 13, color: method === k ? colors.white : colors.muted }}>{label}</Txt>
            </Pressable>
          ))}
        </View>

        {method === 'upi' && (
          <>
            <Input label="UPI ID" icon="at-sign" value={d.upi} onChangeText={set('upi')} autoCapitalize="none" placeholder="name@upi" error={err.upi} />
            <Txt v="small">Practice tip: any valid-looking ID succeeds. Use fail@upi to see a failed payment.</Txt>
          </>
        )}
        {method === 'card' && (
          <>
            <Input label="Card number" icon="credit-card" value={d.card} onChangeText={(v) => set('card')(fmtCard(v))} keyboardType="number-pad" placeholder="4111 1111 1111 1111" error={err.card} />
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ flex: 1 }}><Input label="Expiry" value={d.expiry} onChangeText={(v) => set('expiry')(fmtExp(v))} keyboardType="number-pad" placeholder="MM/YY" error={err.expiry} /></View>
              <View style={{ flex: 1 }}><Input label="CVV" value={d.cvv} onChangeText={(v) => set('cvv')(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" secureTextEntry placeholder="123" error={err.cvv} /></View>
            </View>
            <Input label="Name on card" icon="user" value={d.holder} onChangeText={set('holder')} placeholder="Aarav Sharma" error={err.holder} />
            <Txt v="small">Practice tip: 4111 1111 1111 1111 succeeds. A card ending 0002 is declined.</Txt>
          </>
        )}
        {method === 'netbanking' && (
          <>
            <Txt v="small" style={{ marginBottom: 8, color: colors.navy }}>Choose your bank</Txt>
            {BANKS.map((b) => (
              <Pressable key={b} onPress={() => set('bank')(b)} style={[s.bank, d.bank === b && { borderColor: colors.teal, backgroundColor: colors.tealSoft }]}>
                <Feather name="home" size={18} color={colors.navy} />
                <Txt style={{ flex: 1, marginLeft: 12, fontFamily: fonts.semibold }}>{b}</Txt>
                <Feather name={d.bank === b ? 'check-circle' : 'circle'} size={20} color={d.bank === b ? colors.teal : colors.faint} />
              </Pressable>
            ))}
            {err.bank && <Txt v="small" style={{ color: colors.danger }}>{err.bank}</Txt>}
          </>
        )}

        {failure !== '' && (
          <View style={[s.demo, { backgroundColor: colors.dangerSoft, marginTop: space.lg }]}>
            <Feather name="x-circle" size={16} color={colors.danger} />
            <Txt v="small" style={{ flex: 1, marginLeft: 8, color: colors.danger }}>{failure}</Txt>
          </View>
        )}
      </ScrollView>
      <View style={s.bar}><Button title={`Pay ${inr(total)}`} icon="lock" onPress={pay} /></View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  demo: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.warnSoft, padding: space.md, borderRadius: radius.md },
  tabs: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.md, padding: 4, marginBottom: space.lg, borderWidth: 1, borderColor: colors.line },
  tab: { flex: 1, height: 42, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.navy },
  bank: { flexDirection: 'row', alignItems: 'center', padding: space.lg, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white, marginBottom: space.sm },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.white, padding: space.lg, paddingBottom: space.xl, shadowColor: '#0B2545', shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: -6 }, elevation: 8 },
  spinnerRing: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, borderColor: colors.tealSoft, borderTopColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
});
