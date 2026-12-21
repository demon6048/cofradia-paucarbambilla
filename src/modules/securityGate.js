/**
 * Modales del sistema: Mensajes, Confirmación y Acceso Admin exclusivo por candado.
 */
import { ADMIN_PASSWORD } from '../config/constants.js';
import { state } from '../config/state.js';
import { cambiarSeccion } from './navigation.js';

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
  if (state.isAdminAuthenticated) {
    cambiarSeccion('panel', null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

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

export function verificarAdmin() {
  const input = document.getElementById('input-password');
  if (!input) return;

  if (input.value === ADMIN_PASSWORD) {
    state.isAdminAuthenticated = true;
    cerrarModalPassword();
    cambiarSeccion('panel', null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    mostrarMensaje('Centro de Mando Activado. Para volver luego, solo toca el candado 🔒 del pie de página.');
  } else {
    cerrarModalPassword();
    mostrarMensaje('Clave incorrecta.');
  }
}

export function cerrarSesionAdmin() {
  state.isAdminAuthenticated = false;
  const btnInicio = document.querySelector('.btn-nav');
  cambiarSeccion('inicio', btnInicio);
  mostrarMensaje('🔒 Centro de Mando bloqueado.');
}
