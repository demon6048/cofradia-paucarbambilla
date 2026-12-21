/**
 * Estado compartido en memoria entre todos los módulos de la aplicación.
 */
import { DEFAULT_STORE_PHONE, DEFAULT_APPEARANCE } from './constants.js';

export const state = {
  // Mapa y GPS en vivo
  mapaPasacalle: null,
  marcadorCofradia: null,
  watchId: null,
  simulacionInterval: null,

  // Carrito de compras
  carrito: [],
  telefonoTiendaGlobal: DEFAULT_STORE_PHONE,

  // Carrusel de modal de detalles
  imagenesModal: [],
  imgIndex: 0,

  // Estado de edición y sesión del Panel Admin
  editandoId: null,
  editandoCol: null,
  isAdminAuthenticated: false,

  // Auspiciadores explosivos del canvas
  auspiciadoresUrls: [],
  lastSponsorTimeLeft: 0,
  lastSponsorTimeRight: 0,
  ultimoLogoMostrado: null,

  // Apariencia y audio
  aparienciaActual: { ...DEFAULT_APPEARANCE },
  aparienciaCargadaDesdeNube: false,
  aparienciaCargadaDesdeCache: false,
  audioBandaActivo: false,

  // Acción pendiente para el modal de confirmación
  pendingConfirmAction: null,
};
