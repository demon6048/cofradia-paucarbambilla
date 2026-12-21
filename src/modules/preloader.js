/**
 * Pantalla de precarga cinematográfica (5-6 seg) con sonido de banda y campanillas
 * en crescendo ("llegando los Negritos").
 * - Precarga el MP3 en buffer en cuanto está disponible (caché o Firebase).
 * - Espera brevemente a Firebase en visitantes nuevos para no sonar el respaldo
 *   antes de que llegue el MP3 real.
 */
import { state } from '../config/state.js';

let audioElement = null;
let audioPreloadedUrl = '';
let fadeInterval = null;
let audioCtx = null;
let synthTimer = null;
let preloaderEnCurso = false;
let preloaderListoTimer = null;

const FRASES_LLEGADA = [
  '🎺 A lo lejos se escucha la banda...',
  '🔔 Repican las campanillas en Paucarbambilla...',
  '🕺 ¡Ya llega la cuadrilla de Negritos!',
  '✨ ¡Bienvenidos a la Festividad 2027!',
];

function normalizarUrlAudio(rawUrl) {
  const url = (rawUrl || '').trim();
  if (!url) return '';
  if (/^(https?:|data:|blob:|\/)/i.test(url)) return url;
  return '/' + url;
}

function actualizarIconoAudio(sonando) {
  state.audioBandaActivo = sonando;
  const ico = document.getElementById('icono-audio-banda');
  if (ico) ico.innerText = sonando ? '🔊' : '🔇';
}

export function prepararAudioPreloader(rawUrl) {
  const url = normalizarUrlAudio(rawUrl);
  if (!url) {
    audioPreloadedUrl = '';
    return;
  }
  if (audioElement && audioPreloadedUrl === url) return;

  try {
    audioPreloadedUrl = url;
    const pre = new Audio();
    pre.preload = 'auto';
    pre.src = url;
    pre.load();
    if (!state.audioBandaActivo) {
      audioElement = pre;
    }
  } catch (e) {
    console.warn('No se pudo precargar el audio:', e);
  }
}

export function detenerSonidoBanda() {
  if (fadeInterval) {
    clearInterval(fadeInterval);
    fadeInterval = null;
  }
  if (audioElement) {
    try {
      audioElement.pause();
      audioElement.currentTime = 0;
    } catch (e) {}
  }
  if (synthTimer) {
    clearInterval(synthTimer);
    synthTimer = null;
  }
  if (audioCtx) {
    try {
      audioCtx.close();
    } catch (e) {}
    audioCtx = null;
  }
  actualizarIconoAudio(false);
}

function iniciarSonidoCeremonialIntegrado(duracionSeg) {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    audioCtx = new AudioContextClass();
    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.45, audioCtx.currentTime + duracionSeg * 0.85);
    masterGain.connect(audioCtx.destination);

    const notas = [293.66, 369.99, 440.0, 440.0, 493.88, 440.0, 369.99, 329.63, 293.66, 369.99, 440.0, 587.33];
    let paso = 0;

    const tocarPulso = () => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      const now = audioCtx.currentTime;

      const bomboOsc = audioCtx.createOscillator();
      const bomboGain = audioCtx.createGain();
      bomboOsc.type = 'sine';
      bomboOsc.frequency.setValueAtTime(115, now);
      bomboOsc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
      bomboGain.gain.setValueAtTime(0.65, now);
      bomboGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bomboOsc.connect(bomboGain).connect(masterGain);
      bomboOsc.start(now);
      bomboOsc.stop(now + 0.24);

      const bellFreqs = [1860, 2790, 3720];
      bellFreqs.forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f + (paso % 2 === 0 ? 0 : 120), now + 0.04);
        g.gain.setValueAtTime(0.11 / (idx + 1), now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
        osc.connect(g).connect(masterGain);
        osc.start(now + 0.04);
        osc.stop(now + 0.36);
      });

      const freqNota = notas[paso % notas.length];
      const brassOsc = audioCtx.createOscillator();
      const brassFilter = audioCtx.createBiquadFilter();
      const brassGain = audioCtx.createGain();
      brassOsc.type = 'sawtooth';
      brassOsc.frequency.setValueAtTime(freqNota, now);
      brassFilter.type = 'lowpass';
      brassFilter.frequency.setValueAtTime(1350, now);
      brassGain.gain.setValueAtTime(0.001, now);
      brassGain.gain.linearRampToValueAtTime(0.16, now + 0.05);
      brassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      brassOsc.connect(brassFilter).connect(brassGain).connect(masterGain);
      brassOsc.start(now);
      brassOsc.stop(now + 0.45);

      paso++;
    };

    tocarPulso();
    synthTimer = setInterval(tocarPulso, 460);
    actualizarIconoAudio(true);

    setTimeout(() => {
      if (audioCtx && audioCtx.state !== 'closed') {
        try {
          masterGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 1.4);
        } catch (e) {}
      }
      setTimeout(() => detenerSonidoBanda(), 1500);
    }, duracionSeg * 1000);
  } catch (error) {
    console.warn('No se pudo iniciar el audio ceremonial:', error);
  }
}

export function reproducirAudioLlegada(duracionSeg, overrideUrl) {
  const customUrl = normalizarUrlAudio(
    overrideUrl !== undefined ? overrideUrl : state.aparienciaActual?.audioPreloaderUrl || ''
  );
  detenerSonidoBanda();

  if (customUrl) {
    try {
      // Reutiliza el objeto precargado si coincide la URL para arranque instantáneo
      if (!audioElement || audioPreloadedUrl !== customUrl) {
        audioElement = new Audio(customUrl);
        audioPreloadedUrl = customUrl;
      }
      audioElement.loop = false;
      audioElement.currentTime = 0;
      audioElement.volume = 0.25;

      audioElement
        .play()
        .then(() => {
          actualizarIconoAudio(true);
          const pasos = 28;
          const intervaloMs = (duracionSeg * 1000) / pasos;
          let step = 0;
          fadeInterval = setInterval(() => {
            step++;
            if (!audioElement || audioElement.paused || step >= pasos) {
              clearInterval(fadeInterval);
              fadeInterval = null;
              return;
            }
            audioElement.volume = Math.min(0.95, 0.25 + (step / pasos) * 0.7);
          }, intervaloMs);
        })
        .catch((err) => {
          console.warn('No se pudo reproducir el MP3 configurado, usando sonido ceremonial:', err);
          iniciarSonidoCeremonialIntegrado(duracionSeg);
        });
      audioElement.onended = () => actualizarIconoAudio(false);
      return;
    } catch (e) {
      iniciarSonidoCeremonialIntegrado(duracionSeg);
      return;
    }
  }

  iniciarSonidoCeremonialIntegrado(duracionSeg);
}

function habilitarBotonPreloader() {
  const btn = document.getElementById('btn-ingresar-festividad');
  if (!btn) return;
  btn.disabled = false;
  btn.innerText = '🔔 Ingresar a la Festividad';
  if (preloaderListoTimer) {
    clearTimeout(preloaderListoTimer);
    preloaderListoTimer = null;
  }
}

export function notificarAparienciaLista() {
  state.aparienciaCargadaDesdeNube = true;
  habilitarBotonPreloader();

  // Si la precarga arrancó con el sonido sintetizado pero acaba de llegar el MP3 real, cambiar en vivo
  const customUrl = normalizarUrlAudio(state.aparienciaActual?.audioPreloaderUrl || '');
  if (preloaderEnCurso && customUrl && audioCtx) {
    const duracionSeg = Number(state.aparienciaActual?.preloaderDuracion) || 5.5;
    reproducirAudioLlegada(duracionSeg, customUrl);
  }
}

export function iniciarPreloader() {
  const pre = document.getElementById('preloader-cofradia');
  if (!pre) return;

  if (state.aparienciaActual?.preloaderActivo === false) {
    pre.classList.add('preloader-oculto');
    return;
  }

  // Si es la primera visita sin caché local, esperar máx 1.8s a que llegue Firebase con el MP3 real
  if (!state.aparienciaCargadaDesdeCache && !state.aparienciaCargadaDesdeNube) {
    const btn = document.getElementById('btn-ingresar-festividad');
    if (btn) {
      btn.disabled = true;
      btn.innerText = '⏳ Preparando música...';
    }
    preloaderListoTimer = setTimeout(habilitarBotonPreloader, 1800);
  } else {
    habilitarBotonPreloader();
  }
}

export function iniciarEntradaConSonido(overrideUrl) {
  if (preloaderEnCurso) return;
  preloaderEnCurso = true;

  const pre = document.getElementById('preloader-cofradia');
  const pasoInicio = document.getElementById('preloader-paso-inicio');
  const pasoCarga = document.getElementById('preloader-paso-carga');
  const barra = document.getElementById('preloader-barra');
  const pctEl = document.getElementById('preloader-porcentaje');
  const textoEl = document.getElementById('preloader-estado-texto');
  const contenido = document.getElementById('preloader-contenido');

  if (!pre || !pasoInicio || !pasoCarga) return;

  const duracionSeg = Math.max(3, Math.min(12, Number(state.aparienciaActual?.preloaderDuracion) || 5.5));
  const duracionMs = duracionSeg * 1000;

  pasoInicio.classList.add('hidden');
  pasoCarga.classList.remove('hidden');
  pasoCarga.classList.add('flex');

  reproducirAudioLlegada(duracionSeg, overrideUrl);

  const inicio = performance.now();
  const tick = (ahora) => {
    const transcurrido = ahora - inicio;
    const progreso = Math.min(1, transcurrido / duracionMs);
    const pct = Math.round(progreso * 100);

    if (barra) barra.style.width = pct + '%';
    if (pctEl) pctEl.innerText = pct + '%';

    if (textoEl) {
      const idx = Math.min(FRASES_LLEGADA.length - 1, Math.floor(progreso * FRASES_LLEGADA.length));
      textoEl.innerText = FRASES_LLEGADA[idx];
    }

    // Encender el resplandor en la rendija central justo antes de abrir el telón
    if (progreso > 0.82) {
      pre.classList.add('preloader-luz-activa');
    }

    if (progreso < 1) {
      requestAnimationFrame(tick);
    } else {
      if (contenido) {
        contenido.style.opacity = '0';
        contenido.style.transform = 'scale(0.94)';
      }
      pre.classList.add('preloader-abriendo');
      setTimeout(() => {
        pre.classList.add('preloader-oculto');
        pre.classList.remove('preloader-luz-activa');
        preloaderEnCurso = false;
      }, 1900);
    }
  };

  requestAnimationFrame(tick);
}

export function omitirPreloader() {
  const pre = document.getElementById('preloader-cofradia');
  const contenido = document.getElementById('preloader-contenido');
  detenerSonidoBanda();
  preloaderEnCurso = false;
  if (contenido) contenido.style.opacity = '0';
  if (pre) {
    pre.classList.add('preloader-abriendo');
    setTimeout(() => {
      pre.classList.add('preloader-oculto');
      pre.classList.remove('preloader-luz-activa');
    }, 1100);
  }
}

export function toggleAudioBanda() {
  if (state.audioBandaActivo) {
    detenerSonidoBanda();
  } else {
    const duracionSeg = Number(state.aparienciaActual?.preloaderDuracion) || 5.5;
    reproducirAudioLlegada(duracionSeg);
  }
}

export function probarAudioAdmin() {
  if (state.audioBandaActivo) {
    detenerSonidoBanda();
    return;
  }
  const urlInput = document.getElementById('cfg-audio-url')?.value || '';
  const duracionSeg = Number(document.getElementById('cfg-preloader-duracion')?.value || 5.5);
  reproducirAudioLlegada(duracionSeg, urlInput);
}

export function probarPrecargaAdmin() {
  const pre = document.getElementById('preloader-cofradia');
  const pasoInicio = document.getElementById('preloader-paso-inicio');
  const pasoCarga = document.getElementById('preloader-paso-carga');
  const barra = document.getElementById('preloader-barra');
  const pctEl = document.getElementById('preloader-porcentaje');
  const contenido = document.getElementById('preloader-contenido');
  if (!pre) return;

  const urlInput = document.getElementById('cfg-audio-url')?.value || '';
  const duracionSeg = Number(document.getElementById('cfg-preloader-duracion')?.value || 5.5);
  if (typeof window.previewAparienciaAdmin === 'function') {
    window.previewAparienciaAdmin();
  }
  state.aparienciaActual.audioPreloaderUrl = urlInput;
  state.aparienciaActual.preloaderDuracion = duracionSeg;

  detenerSonidoBanda();
  preloaderEnCurso = false;
  pre.classList.remove('preloader-oculto', 'preloader-abriendo', 'preloader-luz-activa');
  if (contenido) {
    contenido.style.opacity = '1';
    contenido.style.transform = 'scale(1)';
  }
  if (barra) barra.style.width = '0%';
  if (pctEl) pctEl.innerText = '0%';
  if (pasoInicio) pasoInicio.classList.remove('hidden');
  if (pasoCarga) {
    pasoCarga.classList.add('hidden');
    pasoCarga.classList.remove('flex');
  }

  iniciarEntradaConSonido(urlInput);
}
