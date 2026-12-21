/**
 * Modales del sistema + Acceso Admin protegido con SHA-256, bloqueo anti fuerza
 * bruta y cambio de clave en vivo desde el Panel de Control (Firebase).
 */
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, auth } from '../config/firebaseConfig.js';
import { APP_ID, ADMIN_PASSWORD_HASH } from '../config/constants.js';
import { state } from '../config/state.js';
import { cambiarSeccion } from './navigation.js';

const SALT = 'NJDP_PAUCARBAMBILLA_2027_SALT';
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 30000;
let intentosFallidos = 0;
let bloqueadoHasta = 0;
let hashActivo = ADMIN_PASSWORD_HASH;

const docSeguridadAdmin = () =>
  doc(db, 'artifacts', APP_ID, 'public', 'data', 'config', 'seguridad_admin');

// Implementación SHA-256 con soporte universal (Web Crypto API + fallback puro en JS)
async function calcularSha256(mensaje) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const data = new TextEncoder().encode(mensaje);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Continuar al fallback si el contexto no es seguro
    }
  }
  return sha256Fallback(mensaje);
}

function sha256Fallback(ascii) {
  const rightRotate = (v, a) => (v >>> a) | (v << (32 - a));
  const maxWord = Math.pow(2, 32);
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export function mostrarMensaje(texto) {
  const elTexto = document.getElementById('modal-texto');
  const m = document.getElementById('modal-mensaje');
  if (!elTexto || !m) return;
  elTexto.innerText = texto;
  m.classList.remove('hidden');
  setTimeout(() => m.classList.remove('opacity-0'), 10);
}

export function cerrarModal() {
  const m = document.getElementById('modal-mensaje');
  if (!m) return;
  m.classList.add('opacity-0');
  setTimeout(() => m.classList.add('hidden'), 300);
}

export function abrirModalConfirmar(texto, onConfirm) {
  const elTexto = document.getElementById('modal-confirmar-texto');
  const m = document.getElementById('modal-confirmar');
  if (!elTexto || !m) return;
  state.pendingConfirmAction = onConfirm;
  elTexto.innerText = texto;
  m.classList.remove('hidden');
  setTimeout(() => m.classList.remove('opacity-0'), 10);
}

export function cerrarModalConfirmar() {
  const m = document.getElementById('modal-confirmar');
  state.pendingConfirmAction = null;
  if (!m) return;
  m.classList.add('opacity-0');
  setTimeout(() => m.classList.add('hidden'), 300);
}

export async function confirmarAccionModal() {
  const action = state.pendingConfirmAction;
  cerrarModalConfirmar();
  if (typeof action === 'function') {
    await action();
  }
}

export function abrirModalPassword() {
  const input = document.getElementById('input-password');
  const m = document.getElementById('modal-password');
  if (!input || !m) return;
  input.value = '';
  m.classList.remove('hidden');
  setTimeout(() => {
    m.classList.remove('opacity-0');
    input.focus();
  }, 10);
}

export function cerrarModalPassword() {
  const m = document.getElementById('modal-password');
  if (!m) return;
  m.classList.add('opacity-0');
  setTimeout(() => m.classList.add('hidden'), 300);
}

export async function verificarAdmin() {
  const input = document.getElementById('input-password');
  if (!input) return;

  const ahora = Date.now();
  if (ahora < bloqueadoHasta) {
    const segs = Math.ceil((bloqueadoHasta - ahora) / 1000);
    cerrarModalPassword();
    return mostrarMensaje('⏳ Demasiados intentos. Espera ' + segs + ' segundos.');
  }

  const hashIngresado = await calcularSha256(SALT + ':' + input.value);

  if (hashIngresado === hashActivo) {
    intentosFallidos = 0;
    bloqueadoHasta = 0;
    cerrarModalPassword();
    const btnAdmin = document.getElementById('btn-admin-nav');
    if (btnAdmin) btnAdmin.classList.remove('hidden');
    cambiarSeccion('panel', btnAdmin);
    mostrarMensaje('Centro de Mando Activado.');
  } else {
    intentosFallidos++;
    cerrarModalPassword();
    if (intentosFallidos >= MAX_INTENTOS) {
      bloqueadoHasta = Date.now() + BLOQUEO_MS;
      intentosFallidos = 0;
      mostrarMensaje('🔒 Acceso bloqueado por 30 segundos por múltiples intentos fallidos.');
    } else {
      mostrarMensaje('Clave incorrecta.');
    }
  }
}

export function cerrarSesionAdmin() {
  const btnAdmin = document.getElementById('btn-admin-nav');
  if (btnAdmin) btnAdmin.classList.add('hidden');
  const btnInicio = document.querySelector('nav .btn-nav');
  cambiarSeccion('inicio', btnInicio);
  mostrarMensaje('🔒 Sesión del Centro de Mando cerrada.');
}

export function toggleVerClave(inputId, btn) {
  const el = document.getElementById(inputId);
  if (!el) return;
  const mostrar = el.type === 'password';
  el.type = mostrar ? 'text' : 'password';
  if (btn) btn.innerText = mostrar ? '🙈' : '👁️';
}

export async function cambiarClaveAdmin(event) {
  if (event) event.preventDefault();
  const elActual = document.getElementById('sec-clave-actual');
  const elNueva = document.getElementById('sec-clave-nueva');
  const elConfirm = document.getElementById('sec-clave-confirm');
  const btn = document.getElementById('btn-guardar-clave-admin');
  if (!elActual || !elNueva || !elConfirm) return;

  const actual = elActual.value;
  const nueva = elNueva.value.trim();
  const confirm = elConfirm.value.trim();

  if (!actual) return mostrarMensaje('Ingresa tu clave actual para confirmar.');
  if (nueva.length < 6) {
    return mostrarMensaje('La nueva clave debe tener al menos 6 caracteres.');
  }
  if (nueva !== confirm) {
    return mostrarMensaje('La nueva clave y su confirmación no coinciden.');
  }

  const hashActualIngresado = await calcularSha256(SALT + ':' + actual);
  if (hashActualIngresado !== hashActivo) {
    return mostrarMensaje('❌ La clave actual es incorrecta.');
  }

  if (btn) {
    btn.disabled = true;
    btn.innerText = '⏳ Cifrando y guardando...';
  }

  try {
    const nuevoHash = await calcularSha256(SALT + ':' + nueva);
    if (db && auth?.currentUser) {
      await setDoc(docSeguridadAdmin(), {
        passwordHash: nuevoHash,
        updatedAt: new Date().toISOString(),
      });
    } else {
      throw new Error('Firebase no conectado');
    }

    hashActivo = nuevoHash;
    elActual.value = '';
    elNueva.value = '';
    elConfirm.value = '';
    mostrarMensaje('🔐 ¡Clave actualizada y cifrada en vivo! Ya puedes usar tu nueva contraseña.');
  } catch (err) {
    console.error('Error guardando clave:', err);
    mostrarMensaje('⚠️ No se pudo guardar en Firebase. Revisa tu conexión.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = '🔐 Actualizar Clave en Vivo';
    }
  }
}

function inyectarTabSeguridadAdmin() {
  const selector = document.getElementById('admin-selector');
  if (!selector || document.getElementById('admin-seguridad')) return;

  const opt = document.createElement('option');
  opt.value = 'admin-seguridad';
  opt.className = 'bg-slate-200 font-bold';
  opt.innerText = '🔐 Seguridad (Cambiar Clave del Panel)';
  selector.appendChild(opt);

  const tab = document.createElement('div');
  tab.id = 'admin-seguridad';
  tab.className = 'admin-tab hidden space-y-4 text-left';
  tab.innerHTML = `
    <div class="p-4 rounded-xl bg-slate-50 border-2 border-slate-700 shadow-sm">
      <h4 class="font-bold text-slate-900 text-sm uppercase mb-1">🔐 Configuración de Clave del Centro de Mando</h4>
      <p class="text-xs text-slate-600 mb-4">
        Tu contraseña se guarda cifrada con <b>SHA-256</b> en Firebase (nunca en texto plano). Al cambiarla aquí, se actualiza al instante en todos los dispositivos.
      </p>

      <form onsubmit="window.cambiarClaveAdmin(event)" class="space-y-3">
        <div>
          <label class="block text-xs font-bold text-slate-800 mb-1">Clave actual:</label>
          <div class="flex gap-1.5">
            <input type="password" id="sec-clave-actual" required placeholder="Ingresa tu clave actual" class="flex-1 p-2.5 border border-slate-400 rounded text-sm bg-white text-black" />
            <button type="button" onclick="window.toggleVerClave('sec-clave-actual', this)" class="px-3 rounded bg-slate-200 hover:bg-slate-300 text-sm cursor-pointer" title="Mostrar u ocultar">👁️</button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-800 mb-1">Nueva clave secreta (mínimo 6 caracteres):</label>
          <div class="flex gap-1.5">
            <input type="password" id="sec-clave-nueva" required minlength="6" placeholder="Ej: Paucarbambilla#2027!" class="flex-1 p-2.5 border border-emerald-500 rounded text-sm bg-white text-black" />
            <button type="button" onclick="window.toggleVerClave('sec-clave-nueva', this)" class="px-3 rounded bg-slate-200 hover:bg-slate-300 text-sm cursor-pointer" title="Mostrar u ocultar">👁️</button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-800 mb-1">Confirmar nueva clave:</label>
          <div class="flex gap-1.5">
            <input type="password" id="sec-clave-confirm" required minlength="6" placeholder="Repite la nueva clave" class="flex-1 p-2.5 border border-emerald-500 rounded text-sm bg-white text-black" />
            <button type="button" onclick="window.toggleVerClave('sec-clave-confirm', this)" class="px-3 rounded bg-slate-200 hover:bg-slate-300 text-sm cursor-pointer" title="Mostrar u ocultar">👁️</button>
          </div>
        </div>

        <button type="submit" id="btn-guardar-clave-admin" class="w-full bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs uppercase py-3 rounded-lg shadow transition cursor-pointer">
          🔐 Actualizar Clave en Vivo
        </button>
      </form>
    </div>
  `;

  const contenedor =
    selector.parentElement?.parentElement ||
    selector.closest('.bg-gray-200') ||
    document.getElementById('panel');
  if (contenedor) contenedor.appendChild(tab);

  // Botón de acceso directo visible debajo del selector de módulos
  if (!document.getElementById('btn-atajo-seguridad') && selector.parentElement) {
    const atajo = document.createElement('button');
    atajo.id = 'btn-atajo-seguridad';
    atajo.type = 'button';
    atajo.className =
      'mt-2 w-full bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs uppercase py-2 px-3 rounded-lg shadow transition cursor-pointer flex items-center justify-center gap-2';
    atajo.innerHTML = '🔐 Cambiar Contraseña del Panel';
    atajo.onclick = () => {
      selector.value = 'admin-seguridad';
      if (typeof window.cambiarTabAdmin === 'function') {
        window.cambiarTabAdmin();
      } else {
        document.querySelectorAll('.admin-tab').forEach((t) => t.classList.add('hidden'));
        tab.classList.remove('hidden');
      }
    };
    selector.parentElement.appendChild(atajo);
  }
}

export function iniciarSeguridadAdmin() {
  Object.assign(window, {
    cambiarClaveAdmin,
    toggleVerClave,
  });

  inyectarTabSeguridadAdmin();

  if (db) {
    try {
      onSnapshot(
        docSeguridadAdmin(),
        (snap) => {
          if (snap.exists() && snap.data()?.passwordHash) {
            hashActivo = snap.data().passwordHash;
          }
        },
        (err) => console.warn('Listener seguridad_admin en espera:', err?.message)
      );
    } catch (e) {
      console.warn('No se pudo suscribir a seguridad_admin:', e);
    }
  }
}
