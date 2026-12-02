// Razorpay Checkout (TEST MODE). Runs Razorpay's own checkout page inside a WebView, so it works in
// Expo Go with no native module. Test card: 4111 1111 1111 1111, any future expiry, any CVV; or UPI success@razorpay.
// An order is saved only after Razorpay reports a payment id.
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Feather } from '@expo/vector-icons';
import { Button, Card, ScreenHeader, Txt } from '../components/ui';
import { config } from '../config';
import { colors, inr, space, themedStyles } from '../theme';
import { useStore } from '../store';

const page = (options) => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{margin:0;background:#0B2545;font-family:sans-serif;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh}</style>
</head><body><div>Opening secure checkout…</div>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
<script>
function post(o){ window.ReactNativeWebView.postMessage(JSON.stringify(o)); }
try {
  var options = ${JSON.stringify(options)};
  options.handler = function(r){ post({type:'success', paymentId: r.razorpay_payment_id}); };
  options.modal = { ondismiss: function(){ post({type:'dismiss'}); } };
  var rzp = new Razorpay(options);
  rzp.on('payment.failed', function(r){ post({type:'failed', reason: (r.error && r.error.description) || 'Payment failed'}); });
  rzp.open();
} catch (e) { post({type:'failed', reason: 'Could not open Razorpay. Check your internet connection.'}); }
</script></body></html>`;

export default function RazorpayScreen({ navigation, route }) {
  const { total, placeOrder, user } = useStore();
  const { address } = route.params;
  const [phase, setPhase] = useState('ready'); // ready | checkout | saving
  const [failure, setFailure] = useState('');

  const source = useMemo(() => ({
    html: page({
      key: config.razorpayKey, amount: Math.round(total * 100), currency: 'INR', name: 'PureFlow', description: 'Water purifier order',
      prefill: { name: user?.name || '', email: user?.email || '', contact: address.phone || '' }, theme: { color: '#0EA5A4' },
    }),
    baseUrl: 'https://checkout.razorpay.com/',
  }), [phase === 'checkout']); // eslint-disable-line react-hooks/exhaustive-deps

  const onMessage = async (e) => {
    let m; try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.type === 'success') {
      setPhase('saving');
      try {
        const id = await placeOrder(address, { method: 'razorpay', status: 'paid', reference: m.paymentId });
        navigation.replace('OrderConfirmation', { id });
      } catch (x) {
        setPhase('ready');
        setFailure(`Payment ${m.paymentId} went through but the order could not be saved: ${x?.message || 'try again'}`);
      }
    } else if (m.type === 'failed') { setPhase('ready'); setFailure(m.reason); }
    else { setPhase('ready'); }
  };

  if (phase === 'saving') {
    return (
      <SafeAreaView style={[s.screen, { alignItems: 'center', justifyContent: 'center' }]}>
        <View style={s.ring}><Feather name="check" size={30} color={colors.teal} /></View>
        <Txt v="h2" style={{ marginTop: space.xl }}>Payment received</Txt>
        <Txt style={{ color: colors.muted, marginTop: 6 }}>Saving your order…</Txt>
      </SafeAreaView>
    );
  }

  if (phase === 'checkout') {
    return (
      <SafeAreaView edges={['top']} style={s.screen}>
        <ScreenHeader title="Razorpay checkout" onBack={() => setPhase('ready')} />
        <WebView source={source} originWhitelist={['*']} javaScriptEnabled domStorageEnabled setSupportMultipleWindows={false}
          onMessage={onMessage} style={{ flex: 1, backgroundColor: colors.navy }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="Secure payment" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg }}>
        <View style={s.badge}>
          <Feather name="info" size={16} color={colors.warn} />
          <Txt v="small" style={{ flex: 1, marginLeft: 8, color: colors.warn }}>Razorpay TEST MODE. No real money moves. Use card 4111 1111 1111 1111 (any future date, any CVV) or UPI success@razorpay.</Txt>
        </View>
        <Card style={{ alignItems: 'center', marginVertical: space.lg }}>
          <Txt v="small">Amount to pay</Txt>
          <Txt v="h1" style={{ fontSize: 34 }}>{inr(total)}</Txt>
        </Card>
        {failure ? <Txt v="small" style={{ color: colors.danger, marginBottom: space.md }}>{failure}</Txt> : null}
        <Button title={`Pay ${inr(total)} with Razorpay`} icon="lock" onPress={() => { setFailure(''); setPhase('checkout'); }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = themedStyles(() => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  badge: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.warnSoft, borderRadius: 14, padding: space.md },
  ring: { width: 84, height: 84, borderRadius: 42, borderWidth: 3, borderColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
}));
