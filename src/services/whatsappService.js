/**
 * Servicio para construir y enviar el pedido del carrito vía WhatsApp.
 */
import { state } from '../config/state.js';
import { mostrarMensaje } from '../modules/securityGate.js';

export function enviarPedidoWhatsApp() {
  if (state.carrito.length === 0) {
    return mostrarMensaje('El carrito está vacío.');
  }

  let texto = 'Hola, me gustaría hacer el siguiente pedido:\n\n';
  let total = 0;

  state.carrito.forEach((i) => {
    texto += `✅ ${i.cantidad}x ${i.nombre} (S/ ${i.precio})\n`;
    total += parseFloat(i.precio) * i.cantidad;
  });

  texto += `\n*TOTAL: S/ ${total.toFixed(2)}*`;
  window.open(
    `https://wa.me/51${state.telefonoTiendaGlobal}?text=${encodeURIComponent(texto)}`,
    '_blank'
  );
}
