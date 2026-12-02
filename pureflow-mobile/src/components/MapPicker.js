// OpenStreetMap (Leaflet) inside a WebView: tap the map or drag the pin to choose a delivery spot.
// Works in Expo Go. Free: OSM tiles + Leaflet, no API key.
import React, { useMemo, useRef, useEffect } from 'react';
import { WebView } from 'react-native-webview';

const html = (lat, lng) => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>html,body,#map{height:100%;margin:0}</style></head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
var map = L.map('map').setView([${lat}, ${lng}], 15);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '&copy; OpenStreetMap'}).addTo(map);
var marker = L.marker([${lat}, ${lng}], {draggable: true}).addTo(map);
function send(){ var p = marker.getLatLng(); window.ReactNativeWebView.postMessage(JSON.stringify({lat: p.lat, lng: p.lng})); }
map.on('click', function(e){ marker.setLatLng(e.latlng); send(); });
marker.on('dragend', send);
window.setPos = function(la, ln){ marker.setLatLng([la, ln]); map.setView([la, ln], 17); };
</script></body></html>`;

export default function MapPicker({ lat, lng, focus, onPick, style }) {
  const ref = useRef(null);
  const source = useMemo(() => ({ html: html(lat, lng), baseUrl: 'https://pureflow.app/' }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (focus && ref.current) ref.current.injectJavaScript(`window.setPos && window.setPos(${focus.lat}, ${focus.lng}); true;`);
  }, [focus]);
  return (
    <WebView
      ref={ref} style={style} source={source} originWhitelist={['*']} javaScriptEnabled domStorageEnabled
      onMessage={(e) => { try { onPick(JSON.parse(e.nativeEvent.data)); } catch { /* ignore */ } }}
    />
  );
}
