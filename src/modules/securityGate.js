/**
 * Modales del sistema: Mensajes, Confirmación (sin confirm() nativo) y Acceso Admin
 * protegido con hash SHA-256 y bloqueo temporal ante intentos fallidos.
 */
import { ADMIN_PASSWORD_HASH } from '../config/constants.js';
import { state } from '../config/state.js';
import { cambiarSeccion } from './navigation.js';

const SALT = 'NJDP_PAUCARBAMBILLA_2027_SALT';
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 30000;
let intentosFallidos = 0;
let bloqueadoHasta = 0;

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

  if (hashIngresado === ADMIN_PASSWORD_HASH) {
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
