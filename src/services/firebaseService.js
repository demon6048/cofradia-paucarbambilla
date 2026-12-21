/**
 * Capa de acceso a datos Firestore y sincronización en tiempo real.
 */
import { signInAnonymously } from 'firebase/auth';
import {
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  collection,
  addDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db, auth } from '../config/firebaseConfig.js';
import { APP_ID, DEFAULT_APPEARANCE } from '../config/constants.js';
import { state } from '../config/state.js';
import { aplicarApariencia } from '../modules/appearance.js';
import { notificarAparienciaLista } from '../modules/preloader.js';
import {
  renderMayordomo,
  renderIntegrante,
  renderActividad,
  renderProducto,
  renderAdminAuspiciador,
  renderAdminItem,
} from '../modules/sectionRenderers.js';

export const getColRef = (colName) =>
  collection(db, 'artifacts', APP_ID, 'public', 'data', colName);

export const getDocRef = (colName, docId) =>
  doc(db, 'artifacts', APP_ID, 'public', 'data', colName, docId);

export async function iniciarBaseDeDatos() {
  if (!auth || !db) {
    notificarAparienciaLista();
    return;
  }
  try {
    await signInAnonymously(auth);
    escucharDatosNube();
  } catch (error) {
    console.error('Error en autenticación anónima Firebase:', error);
    notificarAparienciaLista();
  }
}

export function escucharDatosNube() {
  // 0. Apariencia (Logo, Fondo, Emblema, Video, Audio y Contador)
  onSnapshot(
    getDocRef('config', 'apariencia'),
    (s) => {
      if (s.exists()) {
        aplicarApariencia(s.data(), { persist: true });
      } else {
        aplicarApariencia(DEFAULT_APPEARANCE, { persist: true });
      }
      notificarAparienciaLista();
    },
    (err) => {
      console.error('Error escuchando apariencia:', err);
      notificarAparienciaLista();
    }
  );

  // 1. Historia
  onSnapshot(getDocRef('historia', 'principal'), (s) => {
    if (s.exists() && s.data().texto) {
      const cont = document.getElementById('contenido-historia');
      const input = document.getElementById('input-historia');
      if (cont) cont.innerHTML = `<p>${s.data().texto.replace(/\n/g, '<br>')}</p>`;
      if (input) input.value = s.data().texto;
    }
  });

  // 2. Estado / letrero del mapa
  onSnapshot(getDocRef('mapa', 'estado'), (s) => {
    if (s.exists() && s.data().texto) {
      const span = document.getElementById('texto-estado-mapa');
      const input = document.getElementById('input-estado-mapa');
      if (span) span.innerText = s.data().texto;
      if (input) input.value = s.data().texto;
    }
  });

  // 3. Ubicación GPS en tiempo real
  onSnapshot(getDocRef('mapa', 'ubicacion'), (s) => {
    if (state.watchId) return;
    if (s.exists() && state.marcadorCofradia && state.mapaPasacalle) {
      const d = s.data();
      state.marcadorCofradia.setLatLng([d.lat, d.lng]);
      state.mapaPasacalle.panTo([d.lat, d.lng]);
    }
  });

  // 4. Auspiciadores explosivos
  onSnapshot(getColRef('auspiciadores'), (snapshot) => {
    const cajaA = document.getElementById('lista-admin-auspiciadores');
    state.auspiciadoresUrls = [];
    if (!cajaA) return;

    if (snapshot.empty) {
      cajaA.innerHTML = '<p class="text-center text-gray-500 py-2">Sin auspiciadores activos.</p>';
      return;
    }

    let htmlA = '';
    snapshot.forEach((d) => {
      const data = d.data();
      if (data.c2) state.auspiciadoresUrls.push(data.c2);
      htmlA += renderAdminAuspiciador(data, d.id);
    });
    cajaA.innerHTML = htmlA;
  });

  // 5. Colecciones dinámicas del pergamino y panel admin
  const listados = [
    { col: 'mayordomia', renderCaja: renderMayordomo },
    { col: 'integrantes', renderCaja: renderIntegrante },
    { col: 'actividades', renderCaja: renderActividad },
    { col: 'catalogo', renderCaja: renderProducto },
  ];

  listados.forEach((cfg) => {
    onSnapshot(getColRef(cfg.col), (snapshot) => {
      const cajaP = document.getElementById(`contenido-${cfg.col}`);
      const cajaA = document.getElementById(`lista-admin-${cfg.col}`);
      if (!cajaP || !cajaA) return;

      if (snapshot.empty) {
        cajaP.innerHTML = '<p class="text-center w-full col-span-full">Aún no hay registros.</p>';
        cajaA.innerHTML = '';
        return;
      }

      let htmlP = '';
      let htmlA = '';
      snapshot.forEach((d) => {
        const data = d.data();
        htmlP += cfg.renderCaja(data, d.id);
        htmlA += renderAdminItem(cfg.col, data, d.id);
      });
      cajaP.innerHTML = htmlP;
      cajaA.innerHTML = htmlA;
    });
  });
}

export async function crearRegistro(col, data) {
  if (!auth?.currentUser) return false;
  await addDoc(getColRef(col), { ...data, fecha: new Date() });
  return true;
}

export async function actualizarRegistro(col, id, data) {
  if (!auth?.currentUser) return false;
  await updateDoc(getDocRef(col, id), data);
  return true;
}

export async function eliminarRegistro(col, id) {
  if (!auth?.currentUser) return false;
  await deleteDoc(getDocRef(col, id));
  return true;
}

export async function guardarDocHistoria(texto) {
  if (!auth?.currentUser) return false;
  await setDoc(getDocRef('historia', 'principal'), { texto });
  return true;
}

export async function guardarDocEstadoMapa(texto) {
  if (!auth?.currentUser) return false;
  await setDoc(getDocRef('mapa', 'estado'), { texto });
  return true;
}

export async function guardarDocApariencia(data) {
  if (!auth?.currentUser) return false;
  await setDoc(getDocRef('config', 'apariencia'), { ...data, updatedAt: new Date() });
  return true;
}

export function guardarUbicacionGPS(lat, lng) {
  if (!db || !auth?.currentUser) return;
  setDoc(getDocRef('mapa', 'ubicacion'), { lat, lng, time: new Date() }).catch((e) =>
    console.error('Error guardando GPS:', e)
  );
}
