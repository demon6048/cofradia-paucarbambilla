/**
 * Constantes globales de la Cofradía Niño Jesús de Paucarbambilla.
 */

export const APP_ID = 'cofradia-paucarbambilla';
export const ADMIN_PASSWORD_HASH = 'bf94d51a4cb24b96ac2bca1bbf9af2e235c472696ee15d9b92902ec1dc899020';
export const APPEARANCE_CACHE_KEY = 'njdp_apariencia_cache_v1';

// Fecha objetivo oficial: Miércoles 13 de enero de 2027 (Víspera - 7:00 p.m.)
export const EVENT_TARGET_DATE = '2027-01-13T19:00';

// Coordenadas por defecto (Huánuco - Perú)
export const DEFAULT_COORDS = [-9.9306, -76.2422];
export const DEFAULT_ZOOM = 15;

// Teléfono por defecto para pedidos por WhatsApp
export const DEFAULT_STORE_PHONE = '999999999';

// Colores RGB para los fuegos artificiales (Verde Esmeralda, Oro y Tulipán)
export const FIREWORK_COLORS = [
  '16, 185, 129',   // Verde esmeralda vibrante
  '52, 211, 153',   // Verde menta luminoso
  '5, 150, 105',    // Verde jade
  '255, 224, 102',  // Oro virreinal
  '249, 115, 22',   // Naranja tulipán africano
  '255, 255, 255',  // Destello blanco
];

// Apariencia editable por defecto (sincronizada con Firestore config/apariencia)
export const DEFAULT_APPEARANCE = {
  logoUrl: 'https://i.imgur.com/NwPwvhP.png',
  fondoUrl: 'https://i.imgur.com/UAOAQvN.png',
  opacidadFondo: 80,
  tituloImgUrl: 'https://i.imgur.com/2RISwHk.png',
  emblemaInicioUrl: '',
  emblemaInicioTexto: '✦ Edición 2027 · Flor del Tulipán Africano ✦',
  marcoEstilo: 'bordado-oro',
  marcoPergaminoImgUrl: '',
  marcoPergaminoGrosor: 28,
  marcoEsquinaImgUrl: '',
  marcoTarjetaImgUrl: '',
  marcoMostrarCampanas: true,
  marcoMostrarListones: true,
  videoUrl: '',
  videoBlendMode: 'alpha',
  audioPreloaderUrl: '',
  preloaderDuracion: 5.5,
  preloaderActivo: true,
  preloaderImagenUrl: '',
  preloaderEstilo: 'telon-teatro',
  preloaderImagenOpacidad: 75,
  fechaContador: '2027-01-13T19:00',
  etiquetaContador: 'Faltan para la Víspera (13 de Enero):',
};

// Mapeo de campos por colección del Panel Admin
export const ADMIN_FIELD_MAPS = {
  mayordomia: ['mayor-nombre', 'mayor-cargo', 'mayor-foto'],
  integrantes: ['int-nombre', 'int-rol', 'int-foto', 'int-bio'],
  actividades: ['act-titulo', 'act-fecha', 'act-foto', 'act-hora', 'act-desc'],
  catalogo: ['cat-nombre', 'cat-precio', 'cat-foto1', 'cat-desc', 'cat-tel', 'cat-foto2', 'cat-foto3'],
  auspiciadores: ['ausp-nombre', 'ausp-foto'],
};

export const ADMIN_ADD_LABELS = {
  mayordomia: '➕ Añadir Mayordomo',
  integrantes: '➕ Añadir Integrante',
  actividades: '➕ Añadir Actividad',
  catalogo: '➕ Añadir Producto',
  auspiciadores: '➕ Añadir Auspiciador',
};

export const PLACEHOLDERS = {
  foto: 'https://placehold.co/400x400/06381c/ffe066?text=Foto',
  bailante: 'https://placehold.co/400x400/06381c/ffe066?text=Bailante',
  producto: 'https://placehold.co/400x400/06381c/ffe066?text=Producto',
  auspiciador: 'https://placehold.co/100x100/06381c/ffe066?text=Logo',
};
