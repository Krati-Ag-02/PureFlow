import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Button, Card, Chip, EmptyState, Input, ScreenHeader, StatusBadge, Toast, Txt } from '../components/ui';
import { serviceTypes } from '../data';
import { colors, fonts, radius, shadow, space } from '../theme';
import { friendlyAuthError } from '../api';
import { useStore } from '../store';

export function BookServiceScreen({ navigation }) {
  const { bookService, orders } = useStore();
  const [type, setType] = useState('Installation');
  const [product, setProduct] = useState('');
  const [date, setDate] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState({});
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const e = {};
    if (product.trim().length < 3) e.product = 'Enter the purifier model.';
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(date)) e.date = 'Use the format DD/MM/YYYY.';
    if (address.trim().length < 8) e.address = 'Enter the full service address.';
    setErr(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await bookService({ type, productName: product.trim(), preferredDate: date, address: address.trim(), notes: notes.trim() });
      navigation.replace('ServiceHistory', { justBooked: true });
    } catch (x) { setErr({ form: friendlyAuthError(x) }); setLoading(false); }
  };

  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="Book a service" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Txt v="h3" style={{ marginBottom: space.md }}>What do you need?</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: space.lg }}>
          {serviceTypes.map((t) => <View key={t} style={{ marginBottom: 8 }}><Chip label={t} active={type === t} onPress={() => setType(t)} /></View>)}
        </View>
        <Input label="Purifier model" icon="box" value={product} onChangeText={setProduct} placeholder="e.g. PureFlow Aqua Lite 7L RO" error={err.product} />
        <Input label="Preferred date" icon="calendar" value={date} onChangeText={setDate} placeholder="DD/MM/YYYY" keyboardType="number-pad" maxLength={10} error={err.date} />
        <Input label="Service address" icon="map-pin" value={address} onChangeText={setAddress} placeholder="House number, street, city" error={err.address} />
        <Input label="Notes (optional)" icon="edit-3" value={notes} onChangeText={setNotes} placeholder="Anything the technician should know" />
        {err.form && <Txt v="small" style={{ color: colors.danger, marginBottom: space.md }}>{err.form}</Txt>}
        <Button title="Book service" onPress={submit} loading={loading} />
      </ScrollView>
    </SafeAreaView>
  );
}

export function ServiceHistoryScreen({ navigation, route }) {
  const { services } = useStore();
  const back = () => (route.params?.justBooked ? navigation.popToTop() : navigation.goBack());
  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="My services" onBack={back} />
      {route.params?.justBooked && (
        <Card style={{ marginHorizontal: space.lg, backgroundColor: colors.successSoft, flexDirection: 'row', alignItems: 'center', shadowOpacity: 0 }}>
          <Feather name="check-circle" size={20} color={colors.success} />
          <Txt style={{ flex: 1, marginLeft: 10, color: colors.success, fontFamily: fonts.semibold }}>Service booked. We will confirm the time shortly.</Txt>
        </Card>
      )}
      <FlatList data={services} keyExtractor={(x) => x.id} contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 120 }}
        ListEmptyComponent={<EmptyState icon="tool" title="No service requests" text="Book an installation, repair or filter change." action="Book a service" onAction={() => navigation.navigate('BookService')} />}
        renderItem={({ item: x }) => (
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt v="h3">{x.type}</Txt><StatusBadge status={x.status} />
            </View>
            <Txt style={{ color: colors.muted, marginTop: 4 }}>{x.productName}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.md }}>
              <Feather name="calendar" size={14} color={colors.faint} /><Txt v="small" style={{ marginLeft: 6 }}>{x.preferredDate}</Txt>
            </View>
          </Card>
        )}
      />
      <View style={s.bar}><Button title="Book a new service" icon="plus" onPress={() => navigation.navigate('BookService')} /></View>
    </SafeAreaView>
  );
}

export function ProfileScreen({ navigation }) {
  const { user, signOut, isApprovedDealer } = useStore();
  const items = [
    ['edit-3', 'Edit profile', () => navigation.navigate('EditProfile')],
    ...(isApprovedDealer ? [['briefcase', 'Dealer dashboard', () => navigation.navigate('DealerDashboard')]] : []),
    ['package', 'My orders', () => navigation.navigate('Orders')],
    ['tool', 'Service history', () => navigation.navigate('ServiceHistory')],
    ['tool', 'Book a service', () => navigation.navigate('BookService')],
  ];
  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="Profile" />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 120 }}>
        <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
          <View style={s.avatar}><Txt v="h1" style={{ color: colors.white }}>{(user?.name || 'U')[0].toUpperCase()}</Txt></View>
          <Txt v="h2" style={{ marginTop: space.md, textTransform: 'capitalize' }}>{user?.name}</Txt>
          <Txt style={{ color: colors.muted }}>{user?.email}</Txt>
          <View style={{ flexDirection: 'row', marginTop: space.md, gap: 8 }}>
            <View style={s.pill}><Txt v="small" style={{ color: colors.tealDark, textTransform: 'capitalize' }}>{user?.role}</Txt></View>
            {user?.role === 'dealer' && <StatusBadge status={user.dealerStatus} />}
          </View>
        </Card>

        <Card style={{ marginTop: space.lg, padding: 0 }}>
          {items.map(([icon, label, onPress], i) => (
            <Pressable key={label} onPress={onPress} style={[s.item, i > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}>
              <View style={s.itemIcon}><Feather name={icon} size={18} color={colors.teal} /></View>
              <Txt v="h3" style={{ flex: 1, marginLeft: 12, fontSize: 15 }}>{label}</Txt>
              <Feather name="chevron-right" size={20} color={colors.faint} />
            </Pressable>
          ))}
        </Card>

        <Button title="Sign out" variant="outline" icon="log-out" onPress={signOut} style={{ marginTop: space.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  pill: { backgroundColor: colors.tealSoft, paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill },
  item: { flexDirection: 'row', alignItems: 'center', padding: space.lg },
  itemIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.tealSoft, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.white, padding: space.lg, paddingBottom: space.xl, ...shadow.lift },
});

export function EditProfileScreen({ navigation }) {
  const { user, updateProfile } = useStore();
  const ad = user?.address || {};
  const [f, setF] = useState({ name: user?.name || '', phone: user?.phone || '', line: ad.line || '', city: ad.city || '', pin: ad.pin || '' });
  const [err, setErr] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const submit = async () => {
    const e = {};
    if (f.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!/^\d{10}$/.test(f.phone)) e.phone = 'Enter a 10-digit mobile number.';
    if (f.pin && !/^\d{6}$/.test(f.pin)) e.pin = 'Enter a 6-digit PIN code.';
    setErr(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await updateProfile({ name: f.name.trim(), phone: f.phone, address: { line: f.line.trim(), city: f.city.trim(), pin: f.pin } });
      navigation.goBack();
    } catch (x) { setErr({ form: friendlyAuthError(x) }); setLoading(false); }
  };
  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="Edit profile" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Input label="Full name" icon="user" value={f.name} onChangeText={set('name')} error={err.name} />
        <Input label="Mobile number" icon="phone" value={f.phone} onChangeText={set('phone')} keyboardType="number-pad" maxLength={10} error={err.phone} />
        <Txt v="h3" style={{ marginVertical: space.md }}>Default delivery address</Txt>
        <Input label="House number and street" icon="home" value={f.line} onChangeText={set('line')} placeholder="Flat or house no., street" />
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}><Input label="City" value={f.city} onChangeText={set('city')} placeholder="City" /></View>
          <View style={{ flex: 1 }}><Input label="PIN code" value={f.pin} onChangeText={set('pin')} keyboardType="number-pad" maxLength={6} placeholder="6 digits" error={err.pin} /></View>
        </View>
        {err.form && <Txt v="small" style={{ color: colors.danger, marginBottom: space.md }}>{err.form}</Txt>}
        <Button title="Save changes" onPress={submit} loading={loading} />
      </ScrollView>
    </SafeAreaView>
  );
}

export function DealerDashboardScreen({ navigation }) {
  const { user, orders, products } = useStore();
  const spent = orders.filter((o) => o.status !== 'cancelled').reduce((n, o) => n + (o.total || 0), 0);
  const open = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;
  const stats = [['Orders placed', orders.length, 'package'], ['Open orders', open, 'clock'], ['Total purchased', '₹' + spent.toLocaleString('en-IN'), 'trending-up'], ['Products available', products.length, 'grid']];
  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="Dealer dashboard" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 60 }}>
        <Card style={{ backgroundColor: colors.navy }}>
          <Txt v="small" style={{ color: '#99F6E4' }}>Approved dealer</Txt>
          <Txt v="h2" style={{ color: colors.white, marginTop: 4 }}>{user?.businessName || user?.name}</Txt>
          <Txt v="small" style={{ color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>Wholesale prices apply across the shop. Each product has a minimum bulk quantity.</Txt>
        </Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.lg }}>
          {stats.map(([k, v, icon]) => (
            <Card key={k} style={{ width: '47.8%' }}>
              <Feather name={icon} size={20} color={colors.teal} />
              <Txt v="h2" style={{ marginTop: space.sm }}>{v}</Txt>
              <Txt v="small">{k}</Txt>
            </Card>
          ))}
        </View>
        <Button title="Place a bulk order" icon="shopping-bag" onPress={() => navigation.navigate('Explore')} style={{ marginTop: space.xl }} />
        <Button title="Dealer order history" variant="outline" onPress={() => navigation.navigate('Orders')} style={{ marginTop: space.md }} />
      </ScrollView>
    </SafeAreaView>
  );
}
