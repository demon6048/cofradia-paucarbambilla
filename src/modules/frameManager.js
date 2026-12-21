/**
 * Gestor independiente del Marco PNG del Pergamino.
 * - Ajusta automáticamente el ancho y alto del borde al tamaño real del pergamino
 *   para lograr 0% de deformación tanto en las flores/campanas como en el centro
 *   superior e inferior (usando ResizeObserver).
 * - Se sincroniza con Firebase Firestore (config/marco_png_v5) y localStorage.
 * - Inyecta sus propios controles con vista previa en vivo dentro del Panel Admin.
 */
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, auth } from '../config/firebaseConfig.js';
import { APP_ID } from '../config/constants.js';
import { mostrarMensaje } from './securityGate.js';

const STORAGE_KEY = 'njdp_marco_png_v5';
const DOC_NAME = 'marco_png_v5';

export const DEFAULT_MARCO_CONFIG = {
  activo: true,
  url: 'https://i.imgur.com/9PhQYSt.png',
  sliceX: 24,
  sliceY: 46,
  outset: 22,
  repeat: 'stretch',
  modo: 'adaptable',
};

let configActual = { ...DEFAULT_MARCO_CONFIG };
const cacheDimensionesImg = new Map();
let resizeObserverMarco = null;

function normalizarUrlImgur(url) {
  if (!url) return '';
  const limpia = url.trim();
  const match = limpia.match(/^https?:\/\/(?:www\.)?imgur\.com\/([a-zA-Z0-9]+)(?:\/?$)/i);
  if (match) return 'https://i.imgur.com/' + match[1] + '.png';
  return limpia;
}

function obtenerDimensionesImagen(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    if (cacheDimensionesImg.has(url)) return resolve(cacheDimensionesImg.get(url));

    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      const dims = { w: img.naturalWidth, h: img.naturalHeight };
      cacheDimensionesImg.set(url, dims);
      resolve(dims);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function leerCacheLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return { ...DEFAULT_MARCO_CONFIG, ...JSON.parse(raw) };
  } catch {
    return null;
  }
}

function guardarCacheLocal(cfg) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignorar si el navegador bloquea localStorage
  }
}

export function aplicarMarcoPngDOM(cfg = configActual) {
  const pergamino = document.querySelector('.fondo-pergamino');
  const root = document.documentElement;
  if (!pergamino) return;

  const urlFinal = normalizarUrlImgur(cfg.url || '');
  const activo = Boolean(cfg.activo && urlFinal);
  const sliceXPct = Math.min(45, Math.max(12, Number(cfg.sliceX) || 24));
  const sliceYPct = Math.min(48, Math.max(20, Number(cfg.sliceY) || 46));
  const outsetBase = Number(cfg.outset ?? 22);
  const outsetAplicado = window.innerWidth <= 768 ? Math.round(outsetBase * 0.45) : outsetBase;

  if (activo) {
    root.style.setProperty('--marco-png-url', "url('" + urlFinal + "')");
    root.style.setProperty('--marco-png-outset', outsetAplicado + 'px');
    root.style.setProperty('--marco-png-repeat', cfg.repeat || 'stretch');
    pergamino.classList.add('marco-png-activo');

    // Recorte provisional mientras se leen los píxeles exactos de la imagen
    root.style.setProperty('--marco-png-slice', sliceYPct + '% ' + sliceXPct + '%');

    // Calcular escala exacta 1:1 usando el ancho real del pergamino + outset
    // Así ni las flores, ni las campanas, ni el centro superior/inferior se estiran.
    obtenerDimensionesImagen(urlFinal).then((dims) => {
      if (!dims || !dims.w || !dims.h) return;
      const rect = pergamino.getBoundingClientRect();
      const anchoExterior = Math.max(300, rect.width + outsetAplicado * 2);
      const escala = anchoExterior / dims.w;

      const slicePxX = Math.round(dims.w * (sliceXPct / 100));
      const slicePxY = Math.round(dims.h * (sliceYPct / 100));
      const wSideExacto = Math.round(slicePxX * escala);
      const wTopExacto = Math.round(slicePxY * escala);

      root.style.setProperty('--marco-png-slice', slicePxY + ' ' + slicePxX);
      root.style.setProperty('--marco-png-w-side', wSideExacto + 'px');
      root.style.setProperty('--marco-png-w-top', wTopExacto + 'px');
    });

    if (cfg.modo === 'completo') {
      pergamino.classList.add('marco-modo-completo');
    } else {
      pergamino.classList.remove('marco-modo-completo');
    }
  } else {
    pergamino.classList.remove('marco-png-activo', 'marco-modo-completo');
  }
}

function sincronizarInputsAdmin(cfg) {
  const elActivo = document.getElementById('fm-activo');
  const elUrl = document.getElementById('fm-url');
  const elOutset = document.getElementById('fm-outset');
  const elOutsetVal = document.getElementById('fm-outset-val');
  const elSliceX = document.getElementById('fm-slice-x');
  const elSliceXVal = document.getElementById('fm-slice-x-val');
  const elSliceY = document.getElementById('fm-slice-y');
  const elSliceYVal = document.getElementById('fm-slice-y-val');
  const elRepeat = document.getElementById('fm-repeat');
  const elModo = document.getElementById('fm-modo');
  const elPreview = document.getElementById('fm-preview-img');

  if (elActivo) elActivo.checked = Boolean(cfg.activo);
  if (elUrl) elUrl.value = cfg.url || '';
  if (elOutset) elOutset.value = String(cfg.outset ?? 22);
  if (elOutsetVal) elOutsetVal.innerText = (cfg.outset ?? 22) + 'px';
  if (elSliceX) elSliceX.value = String(cfg.sliceX ?? 24);
  if (elSliceXVal) elSliceXVal.innerText = (cfg.sliceX ?? 24) + '%';
  if (elSliceY) elSliceY.value = String(cfg.sliceY ?? 46);
  if (elSliceYVal) elSliceYVal.innerText = (cfg.sliceY ?? 46) + '%';
  if (elRepeat) elRepeat.value = cfg.repeat || 'stretch';
  if (elModo) elModo.value = cfg.modo || 'adaptable';
  if (elPreview) elPreview.src = normalizarUrlImgur(cfg.url || DEFAULT_MARCO_CONFIG.url);
}

function leerInputsAdmin() {
  const elActivo = document.getElementById('fm-activo');
  const elUrl = document.getElementById('fm-url');
  const elOutset = document.getElementById('fm-outset');
  const elSliceX = document.getElementById('fm-slice-x');
  const elSliceY = document.getElementById('fm-slice-y');
  const elRepeat = document.getElementById('fm-repeat');
  const elModo = document.getElementById('fm-modo');

  return {
    activo: elActivo ? elActivo.checked : true,
    url: normalizarUrlImgur(elUrl ? elUrl.value : configActual.url),
    outset: Number(elOutset ? elOutset.value : configActual.outset) || 0,
    sliceX: Number(elSliceX ? elSliceX.value : configActual.sliceX) || 24,
    sliceY: Number(elSliceY ? elSliceY.value : configActual.sliceY) || 46,
    repeat: elRepeat ? elRepeat.value : 'stretch',
    modo: elModo ? elModo.value : 'adaptable',
  };
}

export function previsualizarMarcoPng() {
  const borrador = leerInputsAdmin();
  sincronizarInputsAdmin(borrador);
  aplicarMarcoPngDOM(borrador);
}

export async function guardarMarcoPng() {
  const nuevo = leerInputsAdmin();
  configActual = nuevo;
  guardarCacheLocal(nuevo);
  aplicarMarcoPngDOM(nuevo);

  try {
    if (db && auth?.currentUser) {
      await setDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'config', DOC_NAME), {
        ...nuevo,
        updatedAt: new Date(),
      });
    }
    mostrarMensaje('✅ Marco PNG guardado y aplicado en vivo.');
  } catch (err) {
    console.error('Error guardando Marco PNG:', err);
    mostrarMensaje('⚠️ Aplicado localmente, pero falló el guardado en la nube.');
  }
}

export async function restaurarMarcoPng() {
  configActual = { ...DEFAULT_MARCO_CONFIG };
  sincronizarInputsAdmin(configActual);
  guardarCacheLocal(configActual);
  aplicarMarcoPngDOM(configActual);
  await guardarMarcoPng();
}

function inyectarControlesEnAdmin() {
  if (document.getElementById('bloque-gestor-marco-png')) return;

  const destino =
    document.getElementById('admin-apariencia') ||
    document.querySelector('#panel .bg-gray-200') ||
    document.getElementById('panel');

  if (!destino) return;

  const caja = document.createElement('div');
  caja.id = 'bloque-gestor-marco-png';
  caja.className = 'mb-5 p-4 rounded-xl border-2 border-emerald-700 bg-emerald-50 shadow-sm text-left';
  caja.innerHTML = `
    <div class="flex items-center justify-between gap-2 mb-3">
      <h4 class="font-bold text-emerald-950 text-sm uppercase tracking-wider">🖼️ Marco PNG Exterior del Pergamino</h4>
      <label class="flex items-center gap-2 text-xs font-bold text-emerald-900 cursor-pointer">
        <input type="checkbox" id="fm-activo" onchange="window.previsualizarMarcoPng()" class="w-4 h-4 accent-emerald-700">
        Activar Marco PNG
      </label>
    </div>

    <div class="flex items-center gap-3 mb-3">
      <img id="fm-preview-img" referrerpolicy="no-referrer" src="${DEFAULT_MARCO_CONFIG.url}" alt="Vista previa marco" class="w-16 h-16 object-contain rounded border border-emerald-400 bg-white p-1 shrink-0">
      <div class="flex-grow">
        <label class="block text-[11px] font-bold text-emerald-900 mb-1">URL del Marco PNG (Imgur o /img/marco.png):</label>
        <input type="text" id="fm-url" oninput="window.previsualizarMarcoPng()" placeholder="https://i.imgur.com/9PhQYSt.png" class="w-full p-2 border border-emerald-400 rounded text-xs bg-white text-black">
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 mb-3">
      <div>
        <label class="block text-[11px] font-bold text-emerald-900">Separación exterior: <span id="fm-outset-val">22px</span></label>
        <input type="range" id="fm-outset" min="0" max="48" value="22" oninput="window.previsualizarMarcoPng()" class="w-full accent-emerald-700">
      </div>
      <div>
        <label class="block text-[11px] font-bold text-emerald-900">Ancho esquina (Flores): <span id="fm-slice-x-val">24%</span></label>
        <input type="range" id="fm-slice-x" min="15" max="42" value="24" oninput="window.previsualizarMarcoPng()" class="w-full accent-emerald-700">
      </div>
      <div>
        <label class="block text-[11px] font-bold text-emerald-900">Altura esquina (Campanas): <span id="fm-slice-y-val">46%</span></label>
        <input type="range" id="fm-slice-y" min="25" max="48" value="46" oninput="window.previsualizarMarcoPng()" class="w-full accent-emerald-700">
      </div>
      <div>
        <label class="block text-[11px] font-bold text-emerald-900 mb-1">Lados del borde:</label>
        <select id="fm-repeat" onchange="window.previsualizarMarcoPng()" class="w-full p-1.5 border border-emerald-400 rounded text-xs bg-white text-black font-semibold">
          <option value="stretch">Continuo sin cortes (Stretch)</option>
          <option value="round">Repetir parejo (Round)</option>
        </select>
      </div>
      <div>
        <label class="block text-[11px] font-bold text-emerald-900 mb-1">Modo de ajuste:</label>
        <select id="fm-modo" onchange="window.previsualizarMarcoPng()" class="w-full p-1.5 border border-emerald-400 rounded text-xs bg-white text-black font-semibold">
          <option value="adaptable">Adaptable (Textos largos)</option>
          <option value="completo">Cuadro exacto (100% × 100%)</option>
        </select>
      </div>
    </div>

    <div class="flex gap-2">
      <button type="button" onclick="window.guardarMarcoPng()" class="flex-1 bg-emerald-800 hover:bg-emerald-700 text-white font-bold py-2 px-3 rounded text-xs uppercase transition shadow">
        💾 Guardar Marco PNG
      </button>
      <button type="button" onclick="window.restaurarMarcoPng()" class="bg-gray-300 hover:bg-gray-400 text-gray-900 font-bold py-2 px-3 rounded text-xs uppercase transition">
        ↺ Restaurar
      </button>
    </div>
  `;

  destino.prepend(caja);
  sincronizarInputsAdmin(configActual);
}

export function iniciarGestorMarcos() {
  Object.assign(window, {
    previsualizarMarcoPng,
    guardarMarcoPng,
    restaurarMarcoPng,
  });

  const cache = leerCacheLocal();
  configActual = cache || { ...DEFAULT_MARCO_CONFIG };
  aplicarMarcoPngDOM(configActual);
  inyectarControlesEnAdmin();

  // Recalcular proporción 1:1 si cambia el ancho de la ventana o del pergamino
  const pergamino = document.querySelector('.fondo-pergamino');
  if (pergamino && typeof ResizeObserver !== 'undefined' && !resizeObserverMarco) {
    resizeObserverMarco = new ResizeObserver(() => aplicarMarcoPngDOM(configActual));
    resizeObserverMarco.observe(pergamino);
  }
  window.addEventListener('resize', () => aplicarMarcoPngDOM(configActual));

  // Permitir ampliar el afiche al hacer clic en cualquier imagen de Actividades
  const contAct = document.getElementById('contenido-actividades');
  if (contAct && !contAct.dataset.zoomActividades) {
    contAct.dataset.zoomActividades = '1';
    contAct.addEventListener('click', (ev) => {
      const img = ev.target.closest('img');
      if (!img || !contAct.contains(img)) return;
      const card = img.closest('#contenido-actividades > div');
      const titulo = card?.querySelector('h4')?.innerText?.trim() || 'Actividad Oficial';
      const fecha = card?.querySelector('span')?.innerText?.trim() || 'Cofradía NJDP';
      const desc = card?.querySelector('p')?.innerText?.trim() || '';
      if (typeof window.abrirModalDetalle === 'function') {
        window.abrirModalDetalle(titulo, fecha, img.src, desc, false);
      }
    });
  }

  if (db) {
    try {
      onSnapshot(
        doc(db, 'artifacts', APP_ID, 'public', 'data', 'config', DOC_NAME),
        (snap) => {
          if (snap.exists()) {
            configActual = { ...DEFAULT_MARCO_CONFIG, ...snap.data() };
            guardarCacheLocal(configActual);
            aplicarMarcoPngDOM(configActual);
            sincronizarInputsAdmin(configActual);
          }
        },
        (err) => console.warn('Listener marco_png_v2 en espera:', err?.message)
      );
    } catch (e) {
      console.warn('No se pudo suscribir a marco_png_v2:', e);
    }
  }
}
