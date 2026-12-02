import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Button, Card, EmptyState, Input, ProductImage, QtyStepper, ScreenHeader, StatusBadge, Txt } from '../components/ui';
import { orderSteps } from '../data';
import { colors, fmtDate, fonts, inr, payLabel, radius, shadow, space } from '../theme';
import { useStore } from '../store';

const Row = ({ label, value, bold }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
    <Txt style={{ color: bold ? colors.navy : colors.muted, fontFamily: bold ? fonts.bold : fonts.regular }}>{label}</Txt>
    <Txt style={{ fontFamily: bold ? fonts.extrabold : fonts.semibold, fontSize: bold ? 17 : 14 }}>{value}</Txt>
  </View>
);

export function CartScreen({ navigation }) {
  const { lines, setQty, unitPrice, subtotal, shipping, total, isApprovedDealer } = useStore();
  const bulkWarn = isApprovedDealer && lines.some((l) => l.qty < (l.product.minBulkQty || 1));
  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="Your cart" />
      {lines.length === 0 ? (
        <EmptyState icon="shopping-bag" title="Your cart is empty" text="Add a purifier or spare filters to get started." action="Browse products" onAction={() => navigation.navigate('Explore')} />
      ) : (
        <>
          <FlatList data={lines} keyExtractor={(l) => l.product.id} contentContainerStyle={{ padding: space.lg, paddingBottom: 260, gap: space.md }}
            renderItem={({ item: { product: p, qty } }) => (
              <Card style={{ flexDirection: 'row', padding: space.md }}>
                <View style={{ width: 84, borderRadius: radius.md, overflow: 'hidden' }}><ProductImage product={p} /></View>
                <View style={{ flex: 1, marginLeft: space.md, justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row' }}>
                    <Txt v="h3" numberOfLines={2} style={{ flex: 1, fontSize: 14, lineHeight: 19 }}>{p.name}</Txt>
                    <Pressable onPress={() => setQty(p.id, 0)} hitSlop={8}><Feather name="trash-2" size={18} color={colors.faint} /></Pressable>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Txt v="h3" style={{ fontFamily: fonts.extrabold }}>{inr(unitPrice(p) * qty)}</Txt>
                    <QtyStepper qty={qty} onChange={(n) => setQty(p.id, n)} />
                  </View>
                  {isApprovedDealer && qty < (p.minBulkQty || 1) && <Txt v="small" style={{ color: colors.warn, marginTop: 4 }}>Bulk minimum is {p.minBulkQty} units</Txt>}
                </View>
              </Card>
            )}
          />
          <View style={s.summary}>
            <Row label="Subtotal" value={inr(subtotal)} />
            <Row label="Delivery" value={shipping === 0 ? 'Free' : inr(shipping)} />
            <Row label="Total" value={inr(total)} bold />
            <Button title="Proceed to checkout" onPress={() => navigation.navigate('Checkout')} style={{ marginTop: 4 }} />
            {bulkWarn && <Txt v="small" style={{ color: colors.warn, textAlign: 'center', marginTop: 8 }}>Some items are below the dealer bulk minimum.</Txt>}
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const PAYMENTS = [
  { id: 'cod', title: 'Cash on delivery', text: 'Pay when your order arrives.', icon: 'truck', enabled: true },
  { id: 'online', title: 'Online payment (demo)', text: 'UPI, card or netbanking on a practice gateway. No real money.', icon: 'credit-card', enabled: true },
];

export function CheckoutScreen({ navigation }) {
  const { user, lines, subtotal, shipping, total, placeOrder, unitPrice } = useStore();
  const saved = user?.address || {};
  const [a, setA] = useState({ name: user?.name || '', phone: user?.phone || '', line: saved.line || '', city: saved.city || '', pin: saved.pin || '' });
  const [err, setErr] = useState({});
  const [pay, setPay] = useState('cod');
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setA((x) => ({ ...x, [k]: v }));

  const submit = async () => {
    const e = {};
    if (a.name.trim().length < 2) e.name = 'Enter the receiver name.';
    if (!/^\d{10}$/.test(a.phone)) e.phone = 'Enter a 10-digit mobile number.';
    if (a.line.trim().length < 5) e.line = 'Enter house number and street.';
    if (a.city.trim().length < 2) e.city = 'Enter your city.';
    if (!/^\d{6}$/.test(a.pin)) e.pin = 'Enter a 6-digit PIN code.';
    setErr(e);
    if (Object.keys(e).length) return;
    if (pay === 'online') { navigation.navigate('MockPayment', { address: a }); return; }
    setLoading(true);
    try {
      const id = await placeOrder(a);
      navigation.replace('OrderConfirmation', { id });
    } catch (x) {
      setErr({ form: x?.code === 'permission-denied' ? 'This order was not accepted. Please sign in again and retry.' : x?.message || 'Could not place the order. Check your connection and try again.' });
      setLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="Checkout" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <Txt v="h3" style={{ marginBottom: space.md }}>Delivery address</Txt>
        <Input label="Receiver name" icon="user" value={a.name} onChangeText={set('name')} error={err.name} />
        <Input label="Mobile number" icon="phone" value={a.phone} onChangeText={set('phone')} keyboardType="number-pad" maxLength={10} error={err.phone} />
        <Input label="House number and street" icon="home" placeholder="Flat or house no., street" value={a.line} onChangeText={set('line')} error={err.line} />
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}><Input label="City" placeholder="City" value={a.city} onChangeText={set('city')} error={err.city} /></View>
          <View style={{ flex: 1 }}><Input label="PIN code" placeholder="6 digits" value={a.pin} onChangeText={set('pin')} keyboardType="number-pad" maxLength={6} error={err.pin} /></View>
        </View>

        <Txt v="h3" style={{ marginVertical: space.md }}>Payment method</Txt>
        {PAYMENTS.map((m) => (
          <Pressable key={m.id} disabled={!m.enabled} onPress={() => setPay(m.id)}
            style={[s.pay, pay === m.id && { borderColor: colors.teal, backgroundColor: colors.tealSoft }, !m.enabled && { opacity: 0.55 }]}>
            <View style={s.payIcon}><Feather name={m.icon} size={20} color={colors.navy} /></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Txt v="h3" style={{ fontSize: 15 }}>{m.title}</Txt>
              <Txt v="small">{m.text}</Txt>
            </View>
            {m.enabled ? <Feather name={pay === m.id ? 'check-circle' : 'circle'} size={22} color={pay === m.id ? colors.teal : colors.faint} />
              : <View style={s.soon}><Txt v="small" style={{ color: colors.muted }}>Soon</Txt></View>}
          </Pressable>
        ))}

        <Txt v="h3" style={{ marginVertical: space.md }}>Order summary</Txt>
        <Card>
          {lines.map((l) => <Row key={l.product.id} label={`${l.product.name} × ${l.qty}`} value={inr(l.qty * unitPrice(l.product))} />)}
          <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 8 }} />
          <Row label="Subtotal" value={inr(subtotal)} />
          <Row label="Delivery" value={shipping === 0 ? 'Free' : inr(shipping)} />
          <Row label="Total" value={inr(total)} bold />
        </Card>
      </ScrollView>
      <View style={s.bar}>
        {err.form && <Txt v="small" style={{ color: colors.danger, marginBottom: 8, textAlign: 'center' }}>{err.form}</Txt>}
        <Button title={pay === 'online' ? `Continue to payment · ${inr(total)}` : `Place order · ${inr(total)}`} onPress={submit} loading={loading} disabled={lines.length === 0} />
      </View>
    </SafeAreaView>
  );
}

export function OrderConfirmationScreen({ navigation, route }) {
  const { orders } = useStore();
  const o = orders.find((x) => x.id === route.params.id);
  return (
    <SafeAreaView style={[s.screen, { padding: space.xl, justifyContent: 'center' }]}>
      <View style={{ alignItems: 'center' }}>
        <View style={s.tick}><Feather name="check" size={44} color={colors.white} /></View>
        <Txt v="h1" style={{ marginTop: space.xl }}>Order placed</Txt>
        <Txt style={{ color: colors.muted, textAlign: 'center', marginTop: 6 }}>Thank you. We have received your order and will confirm it shortly.</Txt>
        <Card style={{ alignSelf: 'stretch', marginTop: space.xl }}>
          <Row label="Order number" value={o?.orderNumber || '…'} />
          <Row label="Payment" value={o ? payLabel(o) : '…'} />
          <Row label="Total" value={inr(o?.total || 0)} bold />
        </Card>
      </View>
      <View style={{ marginTop: space.xxl }}>
        <Button title="Track this order" disabled={!o} onPress={() => navigation.replace('OrderDetails', { id: o.id })} />
        <Button title="Continue shopping" variant="outline" onPress={() => navigation.popToTop()} style={{ marginTop: space.md }} />
      </View>
    </SafeAreaView>
  );
}

export function OrdersScreen({ navigation }) {
  const { orders } = useStore();
  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="My orders" />
      <FlatList data={orders} keyExtractor={(o) => o.id} contentContainerStyle={{ padding: space.lg, paddingBottom: 120, gap: space.md }}
        ListEmptyComponent={<EmptyState icon="package" title="No orders yet" text="Your orders will show up here once you place one." action="Start shopping" onAction={() => navigation.navigate('Explore')} />}
        renderItem={({ item: o }) => (
          <Pressable onPress={() => navigation.navigate('OrderDetails', { id: o.id })}>
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Txt v="h3">{o.orderNumber}</Txt><StatusBadge status={o.status} />
              </View>
              <Txt v="small" style={{ marginTop: 4 }}>{fmtDate(o.createdAt)} · {o.items.reduce((n, i) => n + i.qty, 0)} items</Txt>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.md }}>
                <Txt v="h3" style={{ fontFamily: fonts.extrabold }}>{inr(o.total)}</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}><Txt style={{ color: colors.teal, fontFamily: fonts.bold }}>Track</Txt><Feather name="chevron-right" size={18} color={colors.teal} /></View>
              </View>
            </Card>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

export function OrderDetailsScreen({ navigation, route }) {
  const { orders, byId } = useStore();
  const o = orders.find((x) => x.id === route.params.id);
  if (!o) return <SafeAreaView edges={['top']} style={s.screen}><ScreenHeader title="Order" onBack={() => navigation.goBack()} /><EmptyState icon="package" title="Loading order…" text="If this does not load, go back and open it from My orders." /></SafeAreaView>;
  const step = orderSteps.indexOf(o.status);
  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title={o.orderNumber} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 60 }}>
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.lg }}>
            <Txt v="h3">Order status</Txt><StatusBadge status={o.status} />
          </View>
          {o.status === 'cancelled' && <Txt style={{ color: colors.danger, marginBottom: space.md }}>This order was cancelled.</Txt>}
          {o.status !== 'cancelled' && orderSteps.map((st, i) => (
            <View key={st} style={{ flexDirection: 'row' }}>
              <View style={{ alignItems: 'center', width: 28 }}>
                <View style={[s.dot, i <= step && { backgroundColor: colors.teal, borderColor: colors.teal }]}>{i <= step && <Feather name="check" size={13} color={colors.white} />}</View>
                {i < orderSteps.length - 1 && <View style={[s.line, i < step && { backgroundColor: colors.teal }]} />}
              </View>
              <View style={{ marginLeft: 12, paddingBottom: 18 }}>
                <Txt v="h3" style={{ fontSize: 15, textTransform: 'capitalize', color: i <= step ? colors.navy : colors.faint }}>{st}</Txt>
              </View>
            </View>
          ))}
          <Txt v="small" style={{ marginTop: 4 }}>The admin team updates this status as your order moves along.</Txt>
        </Card>

        <Txt v="h3" style={{ marginTop: space.xl, marginBottom: space.md }}>Items</Txt>
        <Card>
          {o.items.map((it) => {
            const p = byId[it.productId];
            return (
              <View key={it.productId} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.md }}>
                <View style={{ width: 56, height: 56, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.bg }}>{p && <ProductImage product={p} />}</View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt v="h3" numberOfLines={1} style={{ fontSize: 14 }}>{it.name}</Txt>
                  <Txt v="small">Qty {it.qty} · {inr(it.unitPrice)} each</Txt>
                </View>
              </View>
            );
          })}
          <View style={{ height: 1, backgroundColor: colors.line, marginBottom: 12 }} />
          <Row label="Payment" value={payLabel(o)} />
          <Row label="Total" value={inr(o.total)} bold />
        </Card>
        {o.address && (
          <Card style={{ marginTop: space.md }}>
            <Txt v="h3">Delivering to</Txt>
            <Txt style={{ color: colors.muted, marginTop: 6 }}>{o.address.name}, {o.address.line}, {o.address.city} {o.address.pin}</Txt>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  summary: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.white, padding: space.lg, paddingBottom: space.xl, borderTopLeftRadius: 24, borderTopRightRadius: 24, ...shadow.lift },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.white, padding: space.lg, paddingBottom: space.xl, ...shadow.lift },
  pay: { flexDirection: 'row', alignItems: 'center', padding: space.lg, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white, marginBottom: space.md },
  payIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  soon: { backgroundColor: colors.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  tick: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center', ...shadow.lift },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, flex: 1, backgroundColor: colors.line, marginVertical: 2 },
});
