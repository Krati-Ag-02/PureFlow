import React, { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, inr, radius, shadow, space, type } from '../theme';
import { images } from '../data';

export const Txt = ({ style, v = 'body', ...p }) => <Text style={[type[v], style]} {...p} />;

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, style, small }) {
  const dark = variant === 'primary' || variant === 'navy';
  const bg = variant === 'primary' ? colors.teal : variant === 'navy' ? colors.navy : variant === 'soft' ? colors.tealSoft : 'transparent';
  const fg = dark ? colors.white : variant === 'soft' ? colors.tealDark : colors.navy;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn, small && { height: 42, paddingHorizontal: space.lg },
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.88 : 1 },
        variant === 'outline' && { borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white },
        variant === 'primary' && shadow.card, style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Feather name={icon} size={18} color={fg} style={{ marginRight: 8 }} />}
          <Text style={[s.btnText, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Input({ label, error, icon, style, ...p }) {
  return (
    <View style={{ marginBottom: space.lg }}>
      {label && <Txt v="small" style={{ marginBottom: 6, color: colors.navy }}>{label}</Txt>}
      <View style={[s.input, error && { borderColor: colors.danger }]}>
        {icon && <Feather name={icon} size={18} color={colors.faint} style={{ marginRight: 10 }} />}
        <TextInput placeholderTextColor={colors.faint} style={[s.inputText, style]} {...p} />
      </View>
      {error && <Txt v="small" style={{ color: colors.danger, marginTop: 4 }}>{error}</Txt>}
    </View>
  );
}

export const Card = ({ style, ...p }) => <View style={[s.card, style]} {...p} />;

export function Chip({ label, active, onPress, icon }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.navy, borderColor: colors.navy }]}>
      {icon && <Feather name={icon} size={14} color={active ? colors.white : colors.muted} style={{ marginRight: 6 }} />}
      <Text style={[s.chipText, active && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

const STATUS = {
  placed: [colors.infoSoft, colors.info], confirmed: [colors.tealSoft, colors.tealDark], packed: [colors.warnSoft, colors.warn],
  shipped: [colors.infoSoft, colors.info], delivered: [colors.successSoft, colors.success], cancelled: [colors.dangerSoft, colors.danger],
  requested: [colors.infoSoft, colors.info], scheduled: [colors.warnSoft, colors.warn], completed: [colors.successSoft, colors.success],
  pending: [colors.warnSoft, colors.warn], approved: [colors.successSoft, colors.success], rejected: [colors.dangerSoft, colors.danger],
};
export function StatusBadge({ status }) {
  const [bg, fg] = STATUS[status] || [colors.bg, colors.muted];
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill }}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: fg, textTransform: 'capitalize' }}>{status}</Text>
    </View>
  );
}

export function ScreenHeader({ title, onBack, right }) {
  return (
    <View style={s.header}>
      {onBack ? (
        <Pressable onPress={onBack} style={s.iconBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel="Go back"><Feather name="arrow-left" size={20} color={colors.navy} /></Pressable>
      ) : <View style={{ width: 40 }} />}
      <Txt v="h3" style={{ flex: 1, textAlign: 'center' }} numberOfLines={1}>{title}</Txt>
      <View style={{ width: 40, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export function EmptyState({ icon = 'inbox', title, text, action, onAction }) {
  return (
    <View style={{ alignItems: 'center', padding: space.xxl }}>
      <View style={s.emptyIcon}><Feather name={icon} size={30} color={colors.teal} /></View>
      <Txt v="h3" style={{ marginTop: space.lg }}>{title}</Txt>
      <Txt style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>{text}</Txt>
      {action && <Button title={action} onPress={onAction} style={{ marginTop: space.xl, alignSelf: 'stretch' }} />}
    </View>
  );
}

// Measures its own width and makes the image a perfect square of that size.
// (Percent widths + aspectRatio on <Image> rendered full-size on Android, so we size it explicitly.)
export function ProductImage({ product, style }) {
  const [w, setW] = useState(0);
  const source = product.imageUrl ? { uri: product.imageUrl } : images[product.imageKey];
  return (
    <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={[{ alignSelf: 'stretch', height: w, overflow: 'hidden', backgroundColor: colors.bg }, style]}>
      {w > 0 && source && <Image source={source} style={{ width: w, height: w }} resizeMode="cover" />}
    </View>
  );
}

export function Rating({ value }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Feather name="star" size={13} color={colors.warn} />
      <Txt v="small" style={{ marginLeft: 4, color: colors.navy }}>{value.toFixed(1)}</Txt>
    </View>
  );
}

export function ProductCard({ product, price, onPress, onAdd, width }) {
  return (
    <Pressable onPress={onPress} style={[s.pcard, { width }]}>
      <View style={s.pimg}><ProductImage product={product} /></View>
      <View style={{ padding: space.md }}>
        <Txt v="small" style={{ color: colors.tealDark }}>{product.capacity ? product.capacity + ' · ' : ''}{product.category === 'accessories' ? 'Accessory' : String(product.category || '').toUpperCase()}</Txt>
        <Txt v="h3" numberOfLines={2} style={{ fontSize: 14, lineHeight: 19, marginTop: 2, minHeight: 38 }}>{product.name}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <View>
            <Txt v="h3" style={{ fontFamily: fonts.extrabold }}>{inr(price)}</Txt>
            <Rating value={product.rating || 4} />
          </View>
          <Pressable onPress={onAdd} style={s.addBtn} hitSlop={6}><Feather name="plus" size={20} color={colors.white} /></Pressable>
        </View>
      </View>
    </Pressable>
  );
}

export function QtyStepper({ qty, onChange }) {
  return (
    <View style={s.stepper}>
      <Pressable onPress={() => onChange(qty - 1)} style={s.stepBtn} hitSlop={6}><Feather name="minus" size={16} color={colors.navy} /></Pressable>
      <Text style={s.stepNum}>{qty}</Text>
      <Pressable onPress={() => onChange(qty + 1)} style={s.stepBtn} hitSlop={6}><Feather name="plus" size={16} color={colors.navy} /></Pressable>
    </View>
  );
}

export function Toast({ message }) {
  if (!message) return null;
  return (
    <View style={s.toast} pointerEvents="none">
      <Feather name="check-circle" size={18} color="#5EEAD4" />
      <Text style={{ color: colors.white, fontFamily: fonts.medium, marginLeft: 10, flex: 1 }}>{message}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  btn: { height: 52, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  btnText: { fontFamily: fonts.bold, fontSize: 15 },
  input: { flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white, paddingHorizontal: space.lg },
  inputText: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.navy, height: '100%' },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: space.lg, ...shadow.card },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 38, borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, marginRight: space.sm },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.navy },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.md },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow.card },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.tealSoft, alignItems: 'center', justifyContent: 'center' },
  pcard: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', ...shadow.card },
  pimg: { backgroundColor: colors.bg },
  addBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg, borderRadius: radius.pill, padding: 4 },
  stepBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  stepNum: { fontFamily: fonts.bold, fontSize: 14, color: colors.navy, minWidth: 30, textAlign: 'center' },
  toast: { position: 'absolute', left: space.lg, right: space.lg, bottom: 96, backgroundColor: colors.navy, borderRadius: radius.md, padding: space.lg, flexDirection: 'row', alignItems: 'center', ...shadow.lift },
});
