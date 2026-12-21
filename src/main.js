import { iniciarGestorMarcos } from './modules/frameManager.js';
/**
 * Punto de entrada principal de la plataforma Cofradía NJDP en Vite.
 */
import 'leaflet/dist/leaflet.css';
import './styles/main.css';

import { mountUI } from './ui/mountUI.js';
import { iniciarFuegosArtificiales, spawnSingleSponsor } from './canvas/fireworksEngine.js';
import { iniciarContador } from './modules/countdown.js';
import { cambiarSeccion } from './modules/navigation.js';
import {
  cargarAparienciaInicial,
  previewAparienciaAdmin,
} from './modules/appearance.js';
import {
  iniciarPreloader,
  iniciarEntradaConSonido,
  omitirPreloader,
  toggleAudioBanda,
  probarAudioAdmin,
  probarPrecargaAdmin,
} from './modules/preloader.js';
import {
  mostrarMensaje,
  cerrarModal,
  abrirModalConfirmar,
  cerrarModalConfirmar,
  confirmarAccionModal,
  abrirModalPassword,
  cerrarModalPassword,
  verificarAdmin,
  cerrarSesionAdmin,
} from './modules/securityGate.js';
import {
  abrirModalDetalle,
  cambiarImgModal,
  cerrarModalDetalle,
} from './modules/detailModal.js';
import {
  agregarAlCarrito,
  actualizarBotonCarrito,
  abrirModalCarrito,
  cerrarModalCarrito,
  eliminarDelCarrito,
} from './modules/cartModal.js';
import { enviarPedidoWhatsApp } from './services/whatsappService.js';
import { iniciarMapaLive, transmitirGPS, simularMovimiento } from './modules/mapLive.js';
import {
  cambiarTabAdmin,
  cargarParaEditar,
  agregarItem,
  eliminarItem,
  guardarHistoria,
  guardarEstadoMapa,
  guardarApariencia,
  restaurarApariencia,
} from './modules/adminPanel.js';
import { iniciarBaseDeDatos } from './services/firebaseService.js';

// 1. Montar la interfaz modular y cargar apariencia en caché desde el instante 0
mountUI();
try {
  cargarAparienciaInicial();
} catch (error) {
  console.error('Error cargando apariencia inicial:', error);
}

// 2. Exponer acciones globales usadas por eventos inline en vistas HTML
Object.assign(window, {
  cambiarSeccion,
  abrirModalDetalle,
  cambiarImgModal,
  cerrarModalDetalle,
  agregarAlCarrito,
  actualizarBotonCarrito,
  abrirModalCarrito,
  cerrarModalCarrito,
  eliminarDelCarrito,
  enviarPedidoWhatsApp,
  mostrarMensaje,
  cerrarModal,
  abrirModalConfirmar,
  cerrarModalConfirmar,
  confirmarAccionModal,
  abrirModalPassword,
  cerrarModalPassword,
  verificarAdmin,
  cerrarSesionAdmin,
  iniciarEntradaConSonido,
  omitirPreloader,
  toggleAudioBanda,
  probarAudioAdmin,
  probarPrecargaAdmin,
  cambiarTabAdmin,
  cargarParaEditar,
  agregarItem,
  eliminarItem,
  guardarHistoria,
  guardarEstadoMapa,
  guardarApariencia,
  restaurarApariencia,
  previewAparienciaAdmin,
  transmitirGPS,
  simularMovimiento,
  spawnSingleSponsor,
});

// 3. Arrancar motores y servicios en tiempo real
iniciarPreloader();
iniciarFuegosArtificiales();
iniciarContador();
iniciarMapaLive();
iniciarBaseDeDatos();
iniciarGestorMarcos();
import { iniciarPrograma2027 } from './modules/programa2027.js';
iniciarPrograma2027();
import { iniciarSeguridadAdmin } from './modules/securityGate.js';
iniciarSeguridadAdmin();
import { iniciarInvitaciones } from './modules/invitaciones.js';
iniciarInvitaciones();
