/**
 * Controlador del Centro de Mando Pro (CRUD completo, Apariencia y tabs).
 */
import { ADMIN_FIELD_MAPS, ADMIN_ADD_LABELS, DEFAULT_APPEARANCE } from '../config/constants.js';
import { state } from '../config/state.js';
import {
  crearRegistro,
  actualizarRegistro,
  eliminarRegistro,
  guardarDocHistoria,
  guardarDocEstadoMapa,
  guardarDocApariencia,
} from '../services/firebaseService.js';
import { aplicarApariencia } from './appearance.js';
import { mostrarMensaje, abrirModalConfirmar } from './securityGate.js';

export function cambiarTabAdmin() {
  const selector = document.getElementById('admin-selector');
  if (!selector) return;
  const v = selector.value;
  document.querySelectorAll('.admin-tab').forEach((t) => t.classList.add('hidden'));
  const tab = document.getElementById(v);
  if (tab) tab.classList.remove('hidden');
}

export function cargarParaEditar(col, id, dataStr) {
  const data = JSON.parse(decodeURIComponent(dataStr));
  const mapIds = ADMIN_FIELD_MAPS[col] || [];

  mapIds.forEach((inputId, i) => {
    const el = document.getElementById(inputId);
    if (el) el.value = data['c' + (i + 1)] || '';
  });

  state.editandoId = id;
  state.editandoCol = col;

  const btnAdd = document.getElementById('btn-add-' + col);
  if (btnAdd) {
    btnAdd.innerText = '🔄 GUARDAR CAMBIOS (ACTUALIZAR)';
    btnAdd.classList.replace('bg-green-700', 'bg-blue-700');
    btnAdd.classList.replace('hover:bg-green-600', 'hover:bg-blue-600');
  }

  mostrarMensaje("📌 Elemento cargado. Modifica los textos y luego presiona 'Guardar Cambios'.");
}

export async function agregarItem(col, ids) {
  const data = {};
  ids.forEach((id, i) => {
    const el = document.getElementById(id);
    data['c' + (i + 1)] = el ? el.value : '';
  });

  if (!data.c1 || !data.c2) {
    return mostrarMensaje('Llena los campos principales.');
  }

  try {
    if (state.editandoId && state.editandoCol === col) {
      const ok = await actualizarRegistro(col, state.editandoId, data);
      if (!ok) return;

      mostrarMensaje('✅ Información actualizada con éxito.');
      state.editandoId = null;
      state.editandoCol = null;

      const btnAdd = document.getElementById('btn-add-' + col);
      if (btnAdd) {
        btnAdd.innerText = ADMIN_ADD_LABELS[col] || '➕ Añadir';
        btnAdd.classList.replace('bg-blue-700', 'bg-green-700');
        btnAdd.classList.replace('hover:bg-blue-600', 'hover:bg-green-600');
      }
    } else {
      const ok = await crearRegistro(col, data);
      if (!ok) return;
      mostrarMensaje('✅ Añadido con éxito.');
    }

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  } catch (error) {
    console.error('Error guardando registro:', error);
    mostrarMensaje('❌ Ocurrió un error al guardar los datos.');
  }
}

export function eliminarItem(col, id) {
  abrirModalConfirmar('¿Deseas borrar este registro permanentemente?', async () => {
    try {
      const ok = await eliminarRegistro(col, id);
      if (ok) mostrarMensaje('🗑️ Registro eliminado.');
    } catch (error) {
      console.error('Error eliminando registro:', error);
      mostrarMensaje('❌ No se pudo eliminar el registro.');
    }
  });
}

export async function guardarHistoria() {
  try {
    const texto = document.getElementById('input-historia')?.value || '';
    const ok = await guardarDocHistoria(texto);
    if (ok) mostrarMensaje('Historia actualizada.');
  } catch (error) {
    console.error(error);
    mostrarMensaje('❌ No se pudo guardar la historia.');
  }
}

export async function guardarEstadoMapa() {
  try {
    const texto = document.getElementById('input-estado-mapa')?.value || '';
    const ok = await guardarDocEstadoMapa(texto);
    if (ok) mostrarMensaje('Letrero actualizado.');
  } catch (error) {
    console.error(error);
    mostrarMensaje('❌ No se pudo actualizar el letrero.');
  }
}

export async function guardarApariencia() {
  try {
    const data = {
      logoUrl: document.getElementById('cfg-logo-url')?.value.trim() || DEFAULT_APPEARANCE.logoUrl,
      fondoUrl: document.getElementById('cfg-fondo-url')?.value.trim() || DEFAULT_APPEARANCE.fondoUrl,
      opacidadFondo: Number(document.getElementById('cfg-opacidad-fondo')?.value || DEFAULT_APPEARANCE.opacidadFondo),
      tituloImgUrl: document.getElementById('cfg-titulo-url')?.value.trim() || DEFAULT_APPEARANCE.tituloImgUrl,
      emblemaInicioUrl: document.getElementById('cfg-emblema-url')?.value.trim() || '',
      emblemaInicioTexto: document.getElementById('cfg-emblema-texto')?.value.trim() || DEFAULT_APPEARANCE.emblemaInicioTexto,
      marcoEstilo: document.getElementById('cfg-marco-estilo')?.value || 'bordado-oro',
      marcoPergaminoImgUrl: document.getElementById('cfg-marco-pergamino-url')?.value.trim() || '',
      marcoPergaminoGrosor: Number(document.getElementById('cfg-marco-grosor')?.value || 28),
      marcoEsquinaImgUrl: document.getElementById('cfg-marco-esquina-url')?.value.trim() || '',
      marcoTarjetaImgUrl: document.getElementById('cfg-marco-tarjeta-url')?.value.trim() || '',
      marcoMostrarCampanas: document.getElementById('cfg-marco-campanas')?.checked !== false,
      marcoMostrarListones: document.getElementById('cfg-marco-listones')?.checked !== false,
      videoUrl: document.getElementById('cfg-video-url')?.value.trim() || '',
      videoBlendMode: document.getElementById('cfg-video-blend')?.value || 'alpha',
      audioPreloaderUrl: document.getElementById('cfg-audio-url')?.value.trim() || '',
      preloaderDuracion: Number(document.getElementById('cfg-preloader-duracion')?.value || 5.5),
      preloaderActivo: document.getElementById('cfg-preloader-activo')?.checked !== false,
      preloaderImagenUrl: document.getElementById('cfg-preloader-img-url')?.value.trim() || '',
      preloaderEstilo: document.getElementById('cfg-preloader-estilo')?.value || 'telon-teatro',
      preloaderImagenOpacidad: Number(document.getElementById('cfg-preloader-img-opacidad')?.value || 75),
      fechaContador: document.getElementById('cfg-fecha-contador')?.value || DEFAULT_APPEARANCE.fechaContador,
      etiquetaContador: document.getElementById('cfg-etiqueta-contador')?.value.trim() || DEFAULT_APPEARANCE.etiquetaContador,
    };
    const ok = await guardarDocApariencia(data);
    if (ok) {
      aplicarApariencia(data, { persist: true });
      mostrarMensaje('🎨 Apariencia y audio de precarga guardados en vivo.');
    }
  } catch (error) {
    console.error('Error guardando apariencia:', error);
    mostrarMensaje('❌ No se pudo guardar la apariencia.');
  }
}

export function restaurarApariencia() {
  abrirModalConfirmar('¿Restaurar el logo, fondo, emblema y contador a los valores por defecto?', async () => {
    aplicarApariencia(DEFAULT_APPEARANCE, { persist: true });
    try {
      await guardarDocApariencia(DEFAULT_APPEARANCE);
      mostrarMensaje('↺ Apariencia restaurada a los valores por defecto.');
    } catch (error) {
      console.error(error);
    }
  });
}
