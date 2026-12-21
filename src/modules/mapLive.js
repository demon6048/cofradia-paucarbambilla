/**
 * Mapa Leaflet con Esri World Street Map, transmisión GPS y simulador.
 */
import L from 'leaflet';
import { DEFAULT_COORDS, DEFAULT_ZOOM } from '../config/constants.js';
import { state } from '../config/state.js';
import { guardarUbicacionGPS } from '../services/firebaseService.js';
import { mostrarMensaje } from './securityGate.js';

export function iniciarMapaLive() {
  setTimeout(() => {
    const mapaEl = document.getElementById('mapa-leaflet');
    if (!state.mapaPasacalle && mapaEl) {
      state.mapaPasacalle = L.map('mapa-leaflet').setView(DEFAULT_COORDS, DEFAULT_ZOOM);
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        { attribution: 'Tiles &copy; Esri' }
      ).addTo(state.mapaPasacalle);

      const icono = L.divIcon({
        className: 'contenedor-marcador',
        html: '<div class="punto-vivo"></div>',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      state.marcadorCofradia = L.marker(DEFAULT_COORDS, { icon: icono }).addTo(
        state.mapaPasacalle
      );
    }
  }, 500);
}

export function transmitirGPS() {
  const btn = document.getElementById('btn-transmitir-admin');
  if (!btn) return;

  if (state.watchId) {
    navigator.geolocation.clearWatch(state.watchId);
    state.watchId = null;
    btn.classList.replace('bg-green-600', 'bg-red-700');
    btn.innerText = '📡 INICIAR TRANSMISIÓN OFICIAL';
    return mostrarMensaje('Transmisión de GPS detenida.');
  }

  if (!navigator.geolocation) {
    return mostrarMensaje('Tu navegador no soporta GPS.');
  }

  mostrarMensaje('Activando GPS... Acepta los permisos.');
  state.watchId = navigator.geolocation.watchPosition(
    (p) => {
      btn.classList.replace('bg-red-700', 'bg-green-600');
      btn.innerText = '📡 TRANSMITIENDO EN VIVO...';
      const lat = p.coords.latitude;
      const lng = p.coords.longitude;

      if (state.marcadorCofradia && state.mapaPasacalle) {
        state.marcadorCofradia.setLatLng([lat, lng]);
        state.mapaPasacalle.panTo([lat, lng]);
      }
      guardarUbicacionGPS(lat, lng);
    },
    () => mostrarMensaje('Error GPS.'),
    { enableHighAccuracy: true }
  );
}

export function simularMovimiento() {
  if (state.simulacionInterval) {
    clearInterval(state.simulacionInterval);
    state.simulacionInterval = null;
    return mostrarMensaje('Simulación Detenida.');
  }

  mostrarMensaje('Iniciando simulación...');
  let [lat, lng] = DEFAULT_COORDS;

  state.simulacionInterval = setInterval(() => {
    lat += (Math.random() - 0.5) * 0.0005;
    lng += (Math.random() - 0.5) * 0.0005;
    if (state.marcadorCofradia && state.mapaPasacalle) {
      state.marcadorCofradia.setLatLng([lat, lng]);
      state.mapaPasacalle.panTo([lat, lng]);
    }
  }, 2000);
}
