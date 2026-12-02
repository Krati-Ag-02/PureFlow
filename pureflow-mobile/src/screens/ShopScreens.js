import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { Button, Card, Chip, EmptyState, ProductCard, ProductImage, QtyStepper, Rating, ScreenHeader, Toast, Txt } from '../components/ui';
import { categories, images } from '../data';
import { colors, fonts, inr, radius, shadow, space } from '../theme';
import { useStore } from '../store';

function useToast() {
  const [msg, setMsg] = useState('');
  const show = (m) => { setMsg(m); setTimeout(() => setMsg(''), 1800); };
  return [msg, show];
}

function SectionTitle({ title, action, onAction }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.xl, marginBottom: space.md, paddingHorizontal: space.lg }}>
      <Txt v="h2">{title}</Txt>
      {action && <Pressable onPress={onAction}><Txt style={{ color: colors.teal, fontFamily: fonts.bold }}>{action}</Txt></Pressable>}
    </View>
  );
}

function Loading({ products, productsReady, loadError }) {
  if (!productsReady) return <View style={{ padding: space.xxl, alignItems: 'center' }}><ActivityIndicator color={colors.teal} /><Txt v="small" style={{ marginTop: 8 }}>{loadError || 'Loading products…'}</Txt></View>;
  if (products.length === 0) return <EmptyState icon="package" title="No products yet" text="The catalogue is empty. The store admin can load the sample catalogue from the dashboard Settings page." />;
  return null;
}

export function HomeScreen({ navigation }) {
  const { user, unitPrice, addToCart, isApprovedDealer, products, productsReady, loadError } = useStore();
  const [toast, showToast] = useToast();
  const { width } = useWindowDimensions();
  const cardW = (width - space.lg * 2 - space.md) / 2;
  const sorted = useMemo(() => [...products].sort((a, b) => a.id.localeCompare(b.id)), [products]);
  const featured = useMemo(() => sorted.filter((p) => (p.rating || 0) >= 4.7).slice(0, 6), [sorted]);
  const popular = useMemo(() => sorted.slice(0, 8), [sorted]);
  const add = (p) => { addToCart(p.id); showToast(`${p.name} added to cart`); };

  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Txt v="small">Hello,</Txt>
            <Txt v="h2" style={{ textTransform: 'capitalize' }}>{user?.name || 'there'}</Txt>
          </View>
          <Pressable onPress={() => navigation.navigate('Explore')} style={s.bell}><Feather name="search" size={20} color={colors.navy} /></Pressable>
        </View>

        {user?.role === 'dealer' && user.dealerStatus === 'rejected' && (
          <Card style={{ marginHorizontal: space.lg, marginBottom: space.md, backgroundColor: colors.dangerSoft, flexDirection: 'row', alignItems: 'center', shadowOpacity: 0 }}>
            <Feather name="x-circle" size={20} color={colors.danger} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Txt v="h3" style={{ color: colors.danger, fontSize: 14 }}>Dealer application rejected</Txt>
              <Txt v="small" style={{ color: colors.danger }}>You can keep shopping at retail prices. Contact PureFlow for details.</Txt>
            </View>
          </Card>
        )}
        {user?.role === 'dealer' && user.dealerStatus === 'pending' && (
          <Card style={{ marginHorizontal: space.lg, marginBottom: space.md, backgroundColor: colors.warnSoft, flexDirection: 'row', alignItems: 'center', shadowOpacity: 0 }}>
            <Feather name="clock" size={20} color={colors.warn} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Txt v="h3" style={{ color: colors.warn, fontSize: 14 }}>Dealer application pending</Txt>
              <Txt v="small" style={{ color: colors.warn }}>Wholesale pricing unlocks after approval.</Txt>
            </View>
          </Card>
        )}
        {isApprovedDealer && (
          <Pressable onPress={() => navigation.navigate('DealerDashboard')}>
          <Card style={{ marginHorizontal: space.lg, marginBottom: space.md, backgroundColor: colors.successSoft, flexDirection: 'row', alignItems: 'center', shadowOpacity: 0 }}>
            <Feather name="check-circle" size={20} color={colors.success} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Txt v="h3" style={{ color: colors.success, fontSize: 14 }}>Approved dealer</Txt>
              <Txt v="small" style={{ color: colors.success }}>You are seeing wholesale prices. Open your dealer dashboard.</Txt>
            </View>
            <Feather name="chevron-right" size={20} color={colors.success} />
          </Card>
          </Pressable>
        )}

        <Pressable onPress={() => navigation.navigate('Explore')} style={{ marginHorizontal: space.lg }}>
          <LinearGradient colors={[colors.navy, '#0E5A70', colors.teal]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
            <View style={{ flex: 1.2 }}>
              <Txt v="small" style={{ color: '#99F6E4' }}>Free installation</Txt>
              <Txt v="h2" style={{ color: colors.white, fontSize: 22, lineHeight: 28, marginTop: 4 }}>Up to 20% off RO + UV purifiers</Txt>
              <View style={s.heroBtn}><Txt style={{ fontFamily: fonts.bold, color: colors.navy }}>Shop purifiers</Txt></View>
            </View>
            {sorted[0] && <View style={s.heroImg}><ProductImage product={sorted[0]} style={{ borderRadius: 18 }} /></View>}
          </LinearGradient>
        </Pressable>

        <SectionTitle title="Categories" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg }}>
          {categories.map((c) => (
            <Pressable key={c.id} onPress={() => navigation.navigate('Explore', { category: c.id })} style={s.cat}>
              <View style={s.catIcon}><Feather name={c.icon} size={22} color={colors.teal} /></View>
              <Txt v="small" style={{ color: colors.navy, marginTop: 8 }}>{c.name}</Txt>
            </Pressable>
          ))}
        </ScrollView>

        <Loading products={products} productsReady={productsReady} loadError={loadError} />
        <SectionTitle title="Top rated" action="See all" onAction={() => navigation.navigate('Explore')} />
        <FlatList horizontal data={featured} keyExtractor={(p) => p.id} showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 8 }} ItemSeparatorComponent={() => <View style={{ width: space.md }} />}
          renderItem={({ item }) => <ProductCard width={cardW} product={item} price={unitPrice(item)} onPress={() => navigation.navigate('Product', { id: item.id })} onAdd={() => add(item)} />} />

        <Card style={s.service}>
          <View style={{ flex: 1 }}>
            <Txt v="h3">Need a technician?</Txt>
            <Txt v="small" style={{ marginTop: 4 }}>Installation, repair, filter change and AMC plans.</Txt>
            <Button title="Book a service" small variant="navy" onPress={() => navigation.navigate('BookService')} style={{ marginTop: space.md, alignSelf: 'flex-start' }} />
          </View>
          <View style={s.serviceIcon}><Feather name="tool" size={30} color={colors.teal} /></View>
        </Card>

        <SectionTitle title="Popular picks" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space.lg, gap: space.md }}>
          {popular.map((p) => (
            <ProductCard key={p.id} width={cardW} product={p} price={unitPrice(p)} onPress={() => navigation.navigate('Product', { id: p.id })} onAdd={() => add(p)} />
          ))}
        </View>
      </ScrollView>
      <Toast message={toast} />
    </SafeAreaView>
  );
}

const SORTS = [['pop', 'Top rated'], ['low', 'Price: low'], ['high', 'Price: high']];

export function ExploreScreen({ navigation, route }) {
  const { unitPrice, addToCart, products, productsReady, loadError } = useStore();
  const [toast, showToast] = useToast();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(route.params?.category || 'all');
  const [sort, setSort] = useState('pop');
  const { width } = useWindowDimensions();
  const cardW = (width - space.lg * 2 - space.md) / 2;

  React.useEffect(() => { if (route.params?.category) setCat(route.params.category); }, [route.params?.category]);

  const list = useMemo(() => {
    let l = products.filter((p) => (cat === 'all' || p.category === cat) && (p.name + (p.tech || '')).toLowerCase().includes(q.trim().toLowerCase()));
    if (sort === 'low') l = [...l].sort((a, b) => unitPrice(a) - unitPrice(b));
    else if (sort === 'high') l = [...l].sort((a, b) => unitPrice(b) - unitPrice(a));
    else l = [...l].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return l;
  }, [q, cat, sort, unitPrice, products]);

  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <View style={{ padding: space.lg, paddingBottom: space.sm }}>
        <Txt v="h1" style={{ fontSize: 24, marginBottom: space.md }}>Shop</Txt>
        <View style={s.search}>
          <Feather name="search" size={18} color={colors.faint} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search purifiers, filters, UV lamps" placeholderTextColor={colors.faint} style={s.searchInput} />
          {q.length > 0 && <Pressable onPress={() => setQ('')} hitSlop={8}><Feather name="x-circle" size={18} color={colors.faint} /></Pressable>}
        </View>
      </View>
      <View style={{ height: 46 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg }}>
          <Chip label="All" active={cat === 'all'} onPress={() => setCat('all')} />
          {categories.map((c) => <Chip key={c.id} label={c.name} active={cat === c.id} onPress={() => setCat(c.id)} />)}
        </ScrollView>
      </View>
      <View style={{ height: 46 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg, alignItems: 'center' }}>
          {SORTS.map(([k, label]) => <Chip key={k} icon="sliders" label={label} active={sort === k} onPress={() => setSort(k)} />)}
        </ScrollView>
      </View>
      <Txt v="small" style={{ paddingHorizontal: space.lg, marginBottom: space.sm }}>{list.length} {list.length === 1 ? 'product' : 'products'}</Txt>
      <FlatList
        data={list} numColumns={2} keyExtractor={(p) => p.id}
        columnWrapperStyle={{ gap: space.md, paddingHorizontal: space.lg }} contentContainerStyle={{ gap: space.md, paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={!productsReady ? <Loading products={products} productsReady={productsReady} loadError={loadError} /> : products.length === 0 ? <Loading products={products} productsReady loadError="" /> : <EmptyState icon="search" title="No products found" text="Try a different search or clear the filters." action="Clear filters" onAction={() => { setQ(''); setCat('all'); }} />}
        renderItem={({ item }) => (
          <ProductCard width={cardW} product={item} price={unitPrice(item)} onPress={() => navigation.navigate('Product', { id: item.id })}
            onAdd={() => { addToCart(item.id); showToast('Added to cart'); }} />
        )}
      />
      <Toast message={toast} />
    </SafeAreaView>
  );
}

export function ProductScreen({ navigation, route }) {
  const { byId, unitPrice, addToCart, isApprovedDealer, user } = useStore();
  const [qty, setQty] = useState(1);
  const [toast, showToast] = useToast();
  const [lightbox, setLightbox] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const { width: screenW } = useWindowDimensions();
  const p = byId[route.params.id];
  if (!p) return <SafeAreaView edges={['top']} style={s.screen}><ScreenHeader title="Product" onBack={() => navigation.goBack()} /><EmptyState icon="alert-circle" title="Product not available" text="This product was removed or is no longer sold." action="Back to shop" onAction={() => navigation.goBack()} /></SafeAreaView>;
  const retail = p.retailPrice;
  const price = unitPrice(p);
  const bulk = isApprovedDealer && qty >= (p.minBulkQty || 1);

  return (
    <SafeAreaView edges={['top']} style={s.screen}>
      <ScreenHeader title="Product details" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => { setZoomed(false); setLightbox(true); }} style={s.detailImg} accessibilityLabel="Zoom product image">
          <ProductImage product={p} style={{ borderRadius: radius.lg }} />
          <View style={s.zoomHint}><Feather name="maximize-2" size={14} color={colors.white} /><Txt v="small" style={{ color: colors.white, marginLeft: 6 }}>Tap to zoom</Txt></View>
        </Pressable>
        <View style={{ padding: space.lg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={s.tag}><Txt v="small" style={{ color: colors.tealDark }}>{p.tech || p.category}</Txt></View>
            <Rating value={p.rating || 4} />
          </View>
          <Txt v="h1" style={{ fontSize: 24, lineHeight: 30, marginTop: space.md }}>{p.name}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: space.md }}>
            <Txt v="h1" style={{ fontSize: 30 }}>{inr(price)}</Txt>
            {isApprovedDealer && <Txt style={{ marginLeft: 10, marginBottom: 4, color: colors.faint, textDecorationLine: 'line-through' }}>{inr(retail)}</Txt>}
          </View>
          {isApprovedDealer && <Txt v="small" style={{ color: colors.success, marginTop: 4 }}>Wholesale price · minimum bulk order {p.minBulkQty || 1} units</Txt>}
          {user?.role === 'dealer' && !isApprovedDealer && <Txt v="small" style={{ color: colors.warn, marginTop: 4 }}>Wholesale price unlocks after dealer approval</Txt>}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.sm }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.stock > 10 ? colors.success : colors.warn, marginRight: 6 }} />
            <Txt v="small">{p.stock > 10 ? 'In stock' : `Only ${p.stock} left`}</Txt>
          </View>

          <Txt v="h3" style={{ marginTop: space.xl }}>About this product</Txt>
          <Txt style={{ color: colors.muted, marginTop: 6 }}>{p.description}</Txt>

          <Card style={{ marginTop: space.lg }}>
            {[['Capacity', p.capacity || '-'], ['Technology', p.tech || '-'], ['Brand', p.brand || 'PureFlow']].map(([k, v], i) => (
              <View key={k} style={[s.specRow, i > 0 && { borderTopWidth: 1, borderTopColor: colors.line }]}>
                <Txt style={{ color: colors.muted }}>{k}</Txt><Txt style={{ fontFamily: fonts.semibold }}>{v}</Txt>
              </View>
            ))}
          </Card>
          <View style={{ marginTop: space.lg }}>
            {(p.features || []).map((f) => (
              <View key={f} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
                <Feather name="check-circle" size={18} color={colors.teal} /><Txt style={{ marginLeft: 10 }}>{f}</Txt>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={s.bar}>
        <QtyStepper qty={qty} onChange={(n) => setQty(Math.max(1, Math.min(n, p.stock)))} />
        <Button title={`Add to cart · ${inr(price * qty)}`} icon="shopping-bag" style={{ flex: 1, marginLeft: space.md }}
          onPress={() => { addToCart(p.id, qty); showToast(bulk ? 'Bulk quantity added to cart' : 'Added to cart'); }} />
      </View>
      <Modal visible={lightbox} transparent animationType="fade" onRequestClose={() => setLightbox(false)}>
        <View style={s.lightbox}>
          <Pressable onPress={() => setLightbox(false)} style={s.lightboxClose} accessibilityLabel="Close image"><Feather name="x" size={22} color={colors.white} /></Pressable>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} maximumZoomScale={3} bouncesZoom>
            <ScrollView horizontal contentContainerStyle={{ flexGrow: 1, alignItems: 'center' }} showsHorizontalScrollIndicator={false}>
              <Pressable onPress={() => setZoomed((z) => !z)}>
                <Image source={p.imageUrl ? { uri: p.imageUrl } : images[p.imageKey]} resizeMode="contain" style={{ width: zoomed ? screenW * 2.2 : screenW, height: zoomed ? screenW * 2.2 : screenW }} />
              </Pressable>
            </ScrollView>
          </ScrollView>
          <Txt v="small" style={{ color: 'rgba(255,255,255,0.7)', textAlign: 'center', paddingBottom: 40 }}>{zoomed ? 'Tap to zoom out, drag to move around' : 'Tap the image to zoom in'}</Txt>
        </View>
      </Modal>
      <Toast message={toast} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow.card },
  hero: { borderRadius: radius.lg + 4, padding: space.xl, flexDirection: 'row', alignItems: 'center', ...shadow.lift },
  heroBtn: { backgroundColor: colors.white, alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill, marginTop: space.lg },
  heroImg: { flex: 0.9, marginLeft: space.md, transform: [{ rotate: '4deg' }] },
  cat: { alignItems: 'center', marginRight: space.lg, width: 66 },
  catIcon: { width: 60, height: 60, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow.card },
  service: { flexDirection: 'row', alignItems: 'center', marginHorizontal: space.lg, marginTop: space.xl, backgroundColor: colors.tealSoft, shadowOpacity: 0 },
  serviceIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: space.lg, height: 50, ...shadow.card },
  searchInput: { flex: 1, marginLeft: 10, fontFamily: fonts.medium, fontSize: 14, color: colors.navy, height: '100%' },
  detailImg: { marginHorizontal: space.lg, ...shadow.card, backgroundColor: colors.white, borderRadius: radius.lg },
  zoomHint: { position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(11,37,69,0.75)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99 },
  lightbox: { flex: 1, backgroundColor: 'rgba(5,15,30,0.96)' },
  lightboxClose: { position: 'absolute', top: 48, right: 20, zIndex: 5, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  tag: { backgroundColor: colors.tealSoft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  specRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.white, padding: space.lg, paddingBottom: space.xl, flexDirection: 'row', alignItems: 'center', ...shadow.lift },
});
