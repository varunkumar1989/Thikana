import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { stayCoords } from '../lib/travel.js';
import { inr } from '../lib/rank.js';

// Price pins at each area's centre (the dataset has no exact addresses). Gold pins are close calls.
export default function MapView({ rows = [], near = [], active, onPick, height = 520 }) {
  const box = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  useEffect(() => {
    if (map.current || !box.current) return;
    map.current = L.map(box.current, { scrollWheelZoom: false, zoomControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    if (!map.current) return;
    layer.current.clearLayers();
    const all = [...rows.map((r) => ({ r, near: false })), ...near.map((r) => ({ r, near: true }))];
    const seen = {};
    const pts = all.map(({ r, near: isNear }) => {
      const [a, b] = stayCoords(r.stay);
      const k = `${a},${b}`; const off = (seen[k] = (seen[k] || 0) + 1) - 1; // fan out pins that share an area centre
      const at = [a + off * 0.006, b + off * 0.006];
      const icon = L.divIcon({ className: '', html: `<div class="pin ${isNear ? 'near' : ''} ${active === r.stay.id ? 'on' : ''}">${inr(r.stay.price)}</div>`, iconSize: null });
      L.marker(at, { icon, title: r.stay.name }).addTo(layer.current).on('click', () => onPick?.(r.stay.id));
      return at;
    });
    if (pts.length) map.current.fitBounds(pts, { padding: [40, 40], maxZoom: 12 });
    else map.current.setView([14.5, 76], 6);
  }, [rows, near, active, onPick]);
  return <div className="mapbox" ref={box} style={{ height }} aria-label="Map of stays" />;
}
