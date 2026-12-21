/**
 * Modal de detalle y carrusel de fotos (usado por La Cuadrilla y Catálogo).
 */
import { PLACEHOLDERS } from '../config/constants.js';
import { state } from '../config/state.js';
import { agregarAlCarrito } from './cartModal.js';

export function abrirModalDetalle(titulo, subtitulo, imgsStr, descripcion, esProducto, objStr) {
  document.getElementById('md-titulo').innerText = titulo;
  document.getElementById('md-subtitulo').innerText = subtitulo;
  document.getElementById('md-desc').innerText = descripcion || 'Sin información adicional.';

  state.imagenesModal = (imgsStr || '')
    .split('||')
    .filter((u) => u && u.trim() !== '');
  if (state.imagenesModal.length === 0) {
    state.imagenesModal = [PLACEHOLDERS.foto];
  }

  state.imgIndex = 0;
  document.getElementById('md-img').src = state.imagenesModal[0];

  const btnPrev = document.getElementById('md-btn-prev');
  const btnNext = document.getElementById('md-btn-next');
  const contImg = document.getElementById('md-contenedor-img');

  if (state.imagenesModal.length > 1) {
    btnPrev.classList.remove('hidden');
    btnNext.classList.remove('hidden');
    contImg.classList.remove('hidden');
  } else {
    btnPrev.classList.add('hidden');
    btnNext.classList.add('hidden');
    if (state.imagenesModal[0].includes('placehold') && !esProducto) {
      contImg.classList.add('hidden');
    } else {
      contImg.classList.remove('hidden');
    }
  }

  const divCarrito = document.getElementById('md-contenedor-carrito');
  if (esProducto) {
    divCarrito.classList.remove('hidden');
    document.getElementById('md-btn-add-carrito').onclick = () => agregarAlCarrito(objStr);
  } else {
    divCarrito.classList.add('hidden');
  }

  const m = document.getElementById('modal-detalle');
  m.classList.remove('hidden');
  setTimeout(() => m.classList.remove('opacity-0'), 10);
}

export function cambiarImgModal(dir) {
  state.imgIndex += dir;
  if (state.imgIndex < 0) state.imgIndex = state.imagenesModal.length - 1;
  if (state.imgIndex >= state.imagenesModal.length) state.imgIndex = 0;
  document.getElementById('md-img').src = state.imagenesModal[state.imgIndex];
}

export function cerrarModalDetalle() {
  const m = document.getElementById('modal-detalle');
  if (!m) return;
  m.classList.add('opacity-0');
  setTimeout(() => m.classList.add('hidden'), 300);
}
