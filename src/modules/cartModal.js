/**
 * Lógica del carrito flotante de compras y su modal de resumen.
 */
import { state } from '../config/state.js';
import { mostrarMensaje } from './securityGate.js';
import { cerrarModalDetalle } from './detailModal.js';

export function actualizarBotonCarrito() {
  const btn = document.getElementById('btn-flotante-carrito');
  const badge = document.getElementById('badge-carrito');
  if (!btn || !badge) return;

  const total = state.carrito.reduce((s, i) => s + i.cantidad, 0);
  if (total > 0) {
    btn.classList.remove('hidden');
    badge.innerText = String(total);
  } else {
    btn.classList.add('hidden');
  }
}

export function agregarAlCarrito(objStr) {
  const prod = JSON.parse(decodeURIComponent(objStr));
  const existe = state.carrito.find((i) => i.id === prod.id);

  if (existe) {
    existe.cantidad++;
  } else {
    state.carrito.push({ ...prod, cantidad: 1 });
    state.telefonoTiendaGlobal = prod.tel || state.telefonoTiendaGlobal;
  }

  cerrarModalDetalle();
  mostrarMensaje('🛒 Agregado al carrito');
  actualizarBotonCarrito();
}

export function abrirModalCarrito() {
  const lista = document.getElementById('lista-carrito-ui');
  if (!lista) return;

  if (state.carrito.length === 0) {
    lista.innerHTML = '<p class="text-center text-gray-500 py-6">Tu carrito está vacío</p>';
  } else {
    lista.innerHTML = state.carrito
      .map(
        (item, index) => `
          <div class="flex items-center gap-3 bg-white p-3 rounded shadow-sm border">
              <img src="${item.img}" class="w-16 h-16 object-cover rounded border">
              <div class="flex-grow">
                  <h4 class="font-bold text-gray-800 leading-tight">${item.nombre}</h4>
                  <p class="text-red-700 font-black">S/ ${item.precio} x ${item.cantidad}</p>
              </div>
              <button onclick="window.eliminarDelCarrito(${index})" class="bg-red-100 text-red-600 px-3 py-2 rounded font-bold hover:bg-red-200">X</button>
          </div>
        `
      )
      .join('');
  }

  const totalMonto = state.carrito.reduce(
    (s, i) => s + parseFloat(i.precio) * i.cantidad,
    0
  );
  document.getElementById('total-carrito-ui').innerText = `S/ ${totalMonto.toFixed(2)}`;

  const m = document.getElementById('modal-carrito');
  m.classList.remove('hidden');
  setTimeout(() => m.classList.remove('opacity-0'), 10);
}

export function cerrarModalCarrito() {
  const m = document.getElementById('modal-carrito');
  if (!m) return;
  m.classList.add('opacity-0');
  setTimeout(() => m.classList.add('hidden'), 300);
}

export function eliminarDelCarrito(index) {
  state.carrito.splice(index, 1);
  actualizarBotonCarrito();
  abrirModalCarrito();
}
