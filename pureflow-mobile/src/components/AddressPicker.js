// "Choose on map" sheet: search an address, use the phone's location, or move the pin.
// Returns { line, city, pin, lat, lng } through onSelect.
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { Button, Txt } from './ui';
import MapPicker from './MapPicker';
import { reverseGeocode, searchPlaces } from '../geo';
import { colors, fonts, radius, space, themedStyles } from '../theme';

const DEFAULT = { lat: 26.4499, lng: 80.3319 }; // Kanpur area, used until a location is known

export default function AddressPicker({ visible, onClose, onSelect }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [center, setCenter] = useState(DEFAULT);
  const [focus, setFocus] = useState(null);
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const timer = useRef(null);

  const lookup = async (lat, lng) => {
    setBusy(true); setMsg('');
    try { setPicked(await reverseGeocode(lat, lng)); }
    catch { setPicked(null); setMsg('Could not read an address for that spot. Move the pin a little.'); }
    setBusy(false);
  };

  const onType = (t) => {
    setQ(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try { setResults(await searchPlaces(t)); } catch { setResults([]); }
    }, 700); // keeps us well under Nominatim's 1 request per second rule
  };

  const choose = (r) => {
    setResults([]); setQ(r.label.split(',').slice(0, 2).join(','));
    setPicked(r); setCenter({ lat: r.lat, lng: r.lng }); setFocus({ lat: r.lat, lng: r.lng, t: Date.now() });
  };

  const useMyLocation = async () => {
    setMsg(''); setBusy(true);
    try {
      const Location = await import('expo-location');
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) { setMsg('Location permission was not given. You can still search or tap the map.'); setBusy(false); return; }
      const pos = await Location.getCurrentPositionAsync({});
      const { latitude: lat, longitude: lng } = pos.coords;
      setCenter({ lat, lng }); setFocus({ lat, lng, t: Date.now() });
      await lookup(lat, lng);
    } catch { setMsg('Could not get your location. Search or tap the map instead.'); setBusy(false); }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.screen}>
        <View style={s.top}>
          <Pressable onPress={onClose} hitSlop={10} style={s.close}><Feather name="x" size={20} color={colors.ink} /></Pressable>
          <Txt v="h3" style={{ marginLeft: space.md }}>Choose delivery location</Txt>
        </View>
        <View style={{ paddingHorizontal: space.lg }}>
          <View style={s.search}>
            <Feather name="search" size={18} color={colors.faint} />
            <TextInput value={q} onChangeText={onType} placeholder="Search area, street or landmark" placeholderTextColor={colors.faint} style={s.input} />
            {busy && <ActivityIndicator color={colors.teal} />}
          </View>
          {results.length > 0 && (
            <ScrollView style={s.results} keyboardShouldPersistTaps="handled">
              {results.map((r, i) => (
                <Pressable key={i} onPress={() => choose(r)} style={s.result}>
                  <Feather name="map-pin" size={16} color={colors.teal} />
                  <Txt v="small" numberOfLines={2} style={{ flex: 1, marginLeft: 10, color: colors.ink }}>{r.label}</Txt>
                </Pressable>
              ))}
            </ScrollView>
          )}
          <Pressable onPress={useMyLocation} style={s.locBtn}>
            <Feather name="crosshair" size={16} color={colors.teal} /><Txt style={{ marginLeft: 8, color: colors.teal, fontFamily: fonts.bold }}>Use my current location</Txt>
          </Pressable>
        </View>
        <View style={s.mapWrap}>
          {visible && <MapPicker lat={center.lat} lng={center.lng} focus={focus} style={{ flex: 1 }} onPick={(p) => { setPicked(null); lookup(p.lat, p.lng); }} />}
        </View>
        <View style={s.sheet}>
          {msg ? <Txt v="small" style={{ color: colors.warn, marginBottom: 8 }}>{msg}</Txt> : null}
          <Txt v="small">{picked ? 'Selected address' : 'Tap the map or drag the pin'}</Txt>
          <Txt style={{ marginTop: 2, color: colors.ink }} numberOfLines={3}>{picked ? picked.label : '—'}</Txt>
          <Button title="Use this address" disabled={!picked} onPress={() => { onSelect(picked); onClose(); }} style={{ marginTop: space.md }} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const s = themedStyles(() => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', padding: space.lg },
  close: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, paddingHorizontal: space.lg, height: 50 },
  input: { flex: 1, marginLeft: 10, fontFamily: fonts.medium, fontSize: 14, color: colors.ink, height: '100%' },
  results: { maxHeight: 190, backgroundColor: colors.white, borderRadius: radius.md, marginTop: 6, borderWidth: 1, borderColor: colors.line },
  result: { flexDirection: 'row', alignItems: 'center', padding: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  locBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: space.md },
  mapWrap: { flex: 1, marginHorizontal: space.lg, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  sheet: { padding: space.lg },
}));
