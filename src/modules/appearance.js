/**
 * Controla la apariencia dinámica (logo central, fondo, opacidad, flor/emblema
 * de inicio, video transparente, audio de precarga y contador) con Firestore
 * y caché instantánea en localStorage para que el preloader tenga tu audio MP3
 * desde el milisegundo 0.
 */
import { DEFAULT_APPEARANCE, APPEARANCE_CACHE_KEY } from '../config/constants.js';
import { state } from '../config/state.js';
import { actualizarFechaContador } from './countdown.js';
import { prepararAudioPreloader } from './preloader.js';

function normalizarOpacidad(val) {
  const num = Number(val);
  if (Number.isNaN(num)) return DEFAULT_APPEARANCE.opacidadFondo;
  return Math.min(95, Math.max(30, num));
}

export function cargarAparienciaInicial() {
  try {
    const raw = localStorage.getItem(APPEARANCE_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state.aparienciaCargadaDesdeCache = true;
      aplicarApariencia(parsed, { persist: false });
      return;
    }
  } catch (e) {
    console.warn('No se pudo leer la caché de apariencia:', e);
  }
  aplicarApariencia(DEFAULT_APPEARANCE, { persist: false });
}

export function guardarAparienciaEnCache(cfg) {
  try {
    const { updatedAt, ...serializable } = cfg || {};
    localStorage.setItem(APPEARANCE_CACHE_KEY, JSON.stringify(serializable));
    state.aparienciaCargadaDesdeCache = true;
  } catch (e) {}
}

export function aplicarApariencia(cfg = {}, { persist = false } = {}) {
  const merged = { ...DEFAULT_APPEARANCE, ...cfg };
  state.aparienciaActual = merged;

  if (persist) {
    guardarAparienciaEnCache(merged);
  }

  // Precargar en buffer el audio MP3 de la precarga en cuanto se conozca su URL
  prepararAudioPreloader(merged.audioPreloaderUrl || '');

  const op = normalizarOpacidad(merged.opacidadFondo);
  const alphaTop = Math.max(0.25, (op - 8) / 100).toFixed(2);
  const alphaBottom = Math.min(0.97, (op + 6) / 100).toFixed(2);

  // 1. Fondo y velo verde esmeralda en :root
  const root = document.documentElement.style;
  if (merged.fondoUrl && merged.fondoUrl.trim()) {
    root.setProperty('--bg-image', `url('${merged.fondoUrl.trim()}')`);
  }
  root.setProperty('--bg-overlay-top', `rgba(2, 26, 13, ${alphaTop})`);
  root.setProperty('--bg-overlay-bottom', `rgba(3, 38, 19, ${alphaBottom})`);

  // 2. Logo central, logo del preloader e imagen de título
  const heroLogo = document.getElementById('hero-logo-img');
  if (heroLogo && merged.logoUrl) heroLogo.src = merged.logoUrl.trim();

  const preLogo = document.getElementById('preloader-logo');
  if (preLogo && merged.logoUrl) preLogo.src = merged.logoUrl.trim();

  const heroTitle = document.getElementById('hero-title-img');
  if (heroTitle && merged.tituloImgUrl) heroTitle.src = merged.tituloImgUrl.trim();

  // 2B. Flor del Tulipán / Emblema en Inicio (foto personalizada o SVG por defecto)
  const emblemaImg = document.getElementById('inicio-emblema-img');
  const emblemaSvg = document.getElementById('inicio-emblema-svg');
  const emblemaTxt = document.getElementById('inicio-emblema-texto');
  const emblemaUrl = (merged.emblemaInicioUrl || '').trim();

  if (emblemaImg && emblemaSvg) {
    if (emblemaUrl) {
      emblemaImg.src = emblemaUrl;
      emblemaImg.classList.remove('hidden');
      emblemaSvg.classList.add('hidden');
    } else {
      emblemaImg.classList.add('hidden');
      emblemaSvg.classList.remove('hidden');
    }
  }
  if (emblemaTxt) {
    emblemaTxt.innerText =
      (merged.emblemaInicioTexto || '').trim() || DEFAULT_APPEARANCE.emblemaInicioTexto;
  }

  // 2C. Marcos y Contornos Virreinales (Cotón, Cadenas, Campanas y PNGs propios)
  const pergamino = document.getElementById('pergamino-principal');
  const marcoEstilo = merged.marcoEstilo || 'bordado-oro';
  const marcoPergUrl = (merged.marcoPergaminoImgUrl || '').trim();
  const marcoPergGrosor = Math.min(56, Math.max(14, Number(merged.marcoPergaminoGrosor ?? 28)));
  const marcoEsqUrl = (merged.marcoEsquinaImgUrl || '').trim();
  const marcoTarjUrl = (merged.marcoTarjetaImgUrl || '').trim();

  root.setProperty('--marco-pergamino-width', marcoPergGrosor + 'px');
  root.setProperty('--marco-pergamino-img', marcoPergUrl ? 'url("' + marcoPergUrl + '")' : 'none');
  root.setProperty('--marco-tarjeta-img', marcoTarjUrl ? 'url("' + marcoTarjUrl + '")' : 'none');

  if (pergamino) {
    pergamino.classList.remove(
      'estilo-marco-bordado-oro',
      'estilo-marco-imagen-custom',
      'estilo-marco-clasico',
      'marco-pergamino-custom',
      'marco-tarjeta-custom',
      'ocultar-campanas-marco',
      'ocultar-listones-marco'
    );
    pergamino.classList.add('estilo-marco-' + marcoEstilo);

    if (marcoEstilo === 'imagen-custom' && marcoPergUrl) {
      pergamino.classList.add('marco-pergamino-custom');
    }
    if (marcoTarjUrl) {
      pergamino.classList.add('marco-tarjeta-custom');
    }
    if (merged.marcoMostrarCampanas === false) {
      pergamino.classList.add('ocultar-campanas-marco');
    }
    if (merged.marcoMostrarListones === false) {
      pergamino.classList.add('ocultar-listones-marco');
    }
  }

  document.querySelectorAll('.pergamino-esquina').forEach((box) => {
    const imgEl = box.querySelector('[data-esquina-custom]');
    const svgEl = box.querySelector('.esquina-svg-default');
    if (!imgEl || !svgEl) return;
    if (marcoEsqUrl) {
      imgEl.src = marcoEsqUrl;
      imgEl.classList.remove('hidden');
      svgEl.classList.add('hidden');
    } else {
      imgEl.classList.add('hidden');
      svgEl.classList.remove('hidden');
    }
  });

  // 3. Video con transparencia en cabecera (opcional)
  const videoWrap = document.getElementById('hero-video-wrap');
  const videoEl = document.getElementById('hero-video-el');
  const videoUrl = (merged.videoUrl || '').trim();
  if (videoWrap && videoEl) {
    if (videoUrl) {
      if (videoEl.getAttribute('src') !== videoUrl) {
        videoEl.setAttribute('src', videoUrl);
        videoEl.load();
        videoEl.play().catch(() => {});
      }
      if (merged.videoBlendMode === 'screen') {
        videoEl.classList.add('video-transparente-screen');
      } else {
        videoEl.classList.remove('video-transparente-screen');
      }
      videoWrap.classList.remove('hidden');
    } else {
      videoWrap.classList.add('hidden');
      videoEl.pause();
      videoEl.removeAttribute('src');
    }
  }

  // 4. Estilo, imagen editable y visibilidad del telón de precarga
  const pre = document.getElementById('preloader-cofradia');
  const preImgUrl = (merged.preloaderImagenUrl || '').trim();
  const preEstilo = merged.preloaderEstilo || 'telon-teatro';
  const preImgOp = Math.min(100, Math.max(25, Number(merged.preloaderImagenOpacidad ?? 75))) / 100;

  if (pre) {
    pre.classList.remove('estilo-telon-teatro', 'estilo-puertas-3d', 'estilo-cinematico');
    pre.classList.add('estilo-' + preEstilo);
    if (preImgUrl) {
      pre.classList.add('con-imagen-telon');
    } else {
      pre.classList.remove('con-imagen-telon');
    }
    if (merged.preloaderActivo === false) {
      pre.classList.add('preloader-oculto');
    }
  }

  ['preloader-img-izq', 'preloader-img-der'].forEach((idImg) => {
    const el = document.getElementById(idImg);
    if (!el) return;
    if (preImgUrl) {
      el.style.backgroundImage = 'url("' + preImgUrl + '")';
      el.style.opacity = String(preImgOp);
    } else {
      el.style.backgroundImage = 'none';
      el.style.opacity = '0';
    }
  });

  // 5. Contador regresivo
  actualizarFechaContador(merged.fechaContador, merged.etiquetaContador);

  // 6. Rellenar inputs y vistas previas del Panel Admin
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v ?? '';
  };
  setVal('cfg-logo-url', merged.logoUrl);
  setVal('cfg-fondo-url', merged.fondoUrl);
  setVal('cfg-opacidad-fondo', op);
  setVal('cfg-titulo-url', merged.tituloImgUrl);
  setVal('cfg-emblema-url', merged.emblemaInicioUrl || '');
  setVal('cfg-emblema-texto', merged.emblemaInicioTexto || DEFAULT_APPEARANCE.emblemaInicioTexto);
  setVal('cfg-marco-estilo', marcoEstilo);
  setVal('cfg-marco-grosor', marcoPergGrosor);
  setVal('cfg-marco-pergamino-url', marcoPergUrl);
  setVal('cfg-marco-esquina-url', marcoEsqUrl);
  setVal('cfg-marco-tarjeta-url', marcoTarjUrl);
  setVal('cfg-video-url', merged.videoUrl || '');
  setVal('cfg-video-blend', merged.videoBlendMode || 'alpha');
  setVal('cfg-audio-url', merged.audioPreloaderUrl || '');
  setVal('cfg-preloader-duracion', merged.preloaderDuracion ?? 5.5);
  setVal('cfg-preloader-img-url', preImgUrl);
  setVal('cfg-preloader-estilo', preEstilo);
  setVal('cfg-preloader-img-opacidad', Math.round(preImgOp * 100));
  setVal('cfg-fecha-contador', merged.fechaContador);
  setVal('cfg-etiqueta-contador', merged.etiquetaContador);

  const chkPre = document.getElementById('cfg-preloader-activo');
  if (chkPre) chkPre.checked = merged.preloaderActivo !== false;

  const chkCamp = document.getElementById('cfg-marco-campanas');
  if (chkCamp) chkCamp.checked = merged.marcoMostrarCampanas !== false;

  const chkList = document.getElementById('cfg-marco-listones');
  if (chkList) chkList.checked = merged.marcoMostrarListones !== false;

  const lblOp = document.getElementById('lbl-opacidad-fondo');
  if (lblOp) lblOp.innerText = `${op}%`;

  const lblMarcoGr = document.getElementById('lbl-marco-grosor');
  if (lblMarcoGr) lblMarcoGr.innerText = `${marcoPergGrosor}px`;

  const lblPreOp = document.getElementById('lbl-preloader-img-opacidad');
  if (lblPreOp) lblPreOp.innerText = `${Math.round(preImgOp * 100)}%`;

  const prevLogo = document.getElementById('preview-logo-admin');
  if (prevLogo && merged.logoUrl) prevLogo.src = merged.logoUrl.trim();

  const prevFondo = document.getElementById('preview-fondo-admin');
  if (prevFondo && merged.fondoUrl) {
    prevFondo.style.backgroundImage = `linear-gradient(rgba(2,26,13,${alphaTop}), rgba(3,38,19,${alphaBottom})), url('${merged.fondoUrl.trim()}')`;
  }

  const prevPreImg = document.getElementById('preview-preloader-img');
  const prevPreVacio = document.getElementById('preview-preloader-img-vacio');
  if (prevPreImg && prevPreVacio) {
    if (preImgUrl) {
      prevPreImg.style.backgroundImage = 'linear-gradient(rgba(2,26,13,0.35), rgba(2,26,13,0.45)), url("' + preImgUrl + '")';
      prevPreVacio.classList.add('hidden');
    } else {
      prevPreImg.style.backgroundImage = 'none';
      prevPreVacio.classList.remove('hidden');
    }
  }

  const prevEmblema = document.getElementById('preview-emblema-admin');
  const prevEmblemaVacio = document.getElementById('preview-emblema-vacio');
  if (prevEmblema && prevEmblemaVacio) {
    if (emblemaUrl) {
      prevEmblema.src = emblemaUrl;
      prevEmblema.classList.remove('hidden');
      prevEmblemaVacio.classList.add('hidden');
    } else {
      prevEmblema.classList.add('hidden');
      prevEmblemaVacio.classList.remove('hidden');
    }
  }
}

export function previewAparienciaAdmin() {
  const cfgActual = {
    logoUrl: document.getElementById('cfg-logo-url')?.value || DEFAULT_APPEARANCE.logoUrl,
    fondoUrl: document.getElementById('cfg-fondo-url')?.value || DEFAULT_APPEARANCE.fondoUrl,
    opacidadFondo: document.getElementById('cfg-opacidad-fondo')?.value || DEFAULT_APPEARANCE.opacidadFondo,
    tituloImgUrl: document.getElementById('cfg-titulo-url')?.value || DEFAULT_APPEARANCE.tituloImgUrl,
    emblemaInicioUrl: document.getElementById('cfg-emblema-url')?.value || '',
    emblemaInicioTexto: document.getElementById('cfg-emblema-texto')?.value || DEFAULT_APPEARANCE.emblemaInicioTexto,
    marcoEstilo: document.getElementById('cfg-marco-estilo')?.value || 'bordado-oro',
    marcoPergaminoImgUrl: document.getElementById('cfg-marco-pergamino-url')?.value || '',
    marcoPergaminoGrosor: Number(document.getElementById('cfg-marco-grosor')?.value || 28),
    marcoEsquinaImgUrl: document.getElementById('cfg-marco-esquina-url')?.value || '',
    marcoTarjetaImgUrl: document.getElementById('cfg-marco-tarjeta-url')?.value || '',
    marcoMostrarCampanas: document.getElementById('cfg-marco-campanas')?.checked !== false,
    marcoMostrarListones: document.getElementById('cfg-marco-listones')?.checked !== false,
    videoUrl: document.getElementById('cfg-video-url')?.value || '',
    videoBlendMode: document.getElementById('cfg-video-blend')?.value || 'alpha',
    audioPreloaderUrl: document.getElementById('cfg-audio-url')?.value || '',
    preloaderDuracion: Number(document.getElementById('cfg-preloader-duracion')?.value || 5.5),
    preloaderActivo: document.getElementById('cfg-preloader-activo')?.checked !== false,
    preloaderImagenUrl: document.getElementById('cfg-preloader-img-url')?.value || '',
    preloaderEstilo: document.getElementById('cfg-preloader-estilo')?.value || 'telon-teatro',
    preloaderImagenOpacidad: Number(document.getElementById('cfg-preloader-img-opacidad')?.value || 75),
    fechaContador: document.getElementById('cfg-fecha-contador')?.value || DEFAULT_APPEARANCE.fechaContador,
    etiquetaContador: document.getElementById('cfg-etiqueta-contador')?.value || DEFAULT_APPEARANCE.etiquetaContador,
  };
  aplicarApariencia(cfgActual, { persist: false });
}
