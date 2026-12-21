/**
 * ============================================================================
 * MÓDULO PROGRAMA OFICIAL 2027 + INVITACIÓN ESPECIAL (FIREBASE + WHATSAPP)
 * ============================================================================
 */
import {
  collection,
  addDoc,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, auth } from '../config/firebaseConfig.js';
import { APP_ID } from '../config/constants.js';
import { PROGRAMA_2027_DATA } from '../data/programa2027Data.js';
import { mostrarMensaje, abrirModalConfirmar } from './securityGate.js';

const DEFAULT_PLANTILLA_WA =
  '¡Hola {nombre}! 🔔✨ La Asociación Cofradía de Negritos Niño Jesús de Paucarbambilla tiene el honor de hacerte llegar esta INVITACIÓN ESPECIAL para nuestra gran Festividad 2027 (del 13 al 16 de enero en Huánuco). ¡Te esperamos para celebrar juntos con fe y tradición! Consulta el programa completo aquí: https://demon6048.github.io/cofradia-paucarbambilla/';

let subTabActual = 'cronograma';
let diaActualId = 'dia13';
let filtroBusqueda = '';
let listaInvitados = [];
let plantillaWhatsApp = DEFAULT_PLANTILLA_WA;
let pdfUrlActual = PROGRAMA_2027_DATA.pdfDefaultUrl;

const colInvitados = () =>
  collection(db, 'artifacts', APP_ID, 'public', 'data', 'invitados_especiales');
const docInvitadosConfig = () =>
  doc(db, 'artifacts', APP_ID, 'public', 'data', 'config', 'invitados_2027');

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolverUrlRelativa(url) {
  if (!url) return '';
  const u = url.trim();
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  const rel = u.replace(/^(\.\/|\/)+/, '');
  try {
    return new URL(rel, window.location.href).href;
  } catch {
    return './' + rel;
  }
}

function esEventoEnVivo(diaIso, eventos, index) {
  try {
    const ahora = new Date();
    const hoyIso =
      ahora.getFullYear() +
      '-' +
      String(ahora.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(ahora.getDate()).padStart(2, '0');
    if (hoyIso !== diaIso) return false;

    const minsAhora = ahora.getHours() * 60 + ahora.getMinutes();
    const [h, m] = (eventos[index].hora24 || '00:00').split(':').map(Number);
    const inicio = h * 60 + m;
    const sig = eventos[index + 1];
    const fin = sig
      ? (() => {
          const [sh, sm] = (sig.hora24 || '23:59').split(':').map(Number);
          return sh * 60 + sm;
        })()
      : inicio + 120;
    return minsAhora >= inicio && minsAhora < fin;
  } catch {
    return false;
  }
}

// ============================================================================
// 1. CAJA COMPACTA Y VISTOSA DE «INVITACIÓN ESPECIAL» (VISIBLE AL ENTRAR)
// ============================================================================
function crearHtmlBarraInvitacion(prefijo) {
  return `
    <div id="box-invitacion-${prefijo}" class="inv-especial-bar w-full relative overflow-hidden rounded-2xl border-2 border-[#d4a238] bg-gradient-to-r from-[#042b16] via-[#063f21] to-[#042b16] text-emerald-50 px-4 py-3.5 md:px-6 md:py-4 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
      <div class="inv-brillo-sweep pointer-events-none"></div>
      <div class="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex items-center gap-3 text-left">
          <div class="w-11 h-11 rounded-full bg-gradient-to-br from-[#fde68a] to-[#b8861f] text-[#042613] flex items-center justify-center text-xl shadow-[0_0_18px_rgba(253,224,71,0.55)] shrink-0 animate-bounce-sutil">
            💌
          </div>
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-[10px] uppercase tracking-[0.2em] font-black bg-[#fde047] text-[#042613] px-2 py-0.5 rounded-full">Festividad 2027</span>
              <h3 class="letra-titulo text-base md:text-lg font-bold text-[#fde68a] leading-tight">
                ¿Quieres recibir tu Invitación Especial?
              </h3>
            </div>
            <p class="letra-texto text-xs md:text-sm text-emerald-100/90 leading-snug mt-0.5">
              Déjanos tu nombre y WhatsApp para enviarte una invitación personalizada a nuestras fiestas (13 al 16 de enero).
            </p>
          </div>
        </div>

        <form onsubmit="window.enviarSolicitudInvitacion(event, '${prefijo}')" class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full lg:w-auto">
          <input
            type="text"
            id="inv-nombre-${prefijo}"
            required
            minlength="3"
            placeholder="Tu nombre completo"
            class="px-3 py-2 rounded-lg bg-white/95 text-[#042613] placeholder-emerald-900/55 text-xs md:text-sm font-semibold border border-[#d4a238]/70 focus:outline-none focus:ring-2 focus:ring-[#fde047] sm:w-44 md:w-48"
          />
          <input
            type="tel"
            id="inv-tel-${prefijo}"
            required
            placeholder="Celular (9 dígitos)"
            maxlength="15"
            class="px-3 py-2 rounded-lg bg-white/95 text-[#042613] placeholder-emerald-900/55 text-xs md:text-sm font-semibold border border-[#d4a238]/70 focus:outline-none focus:ring-2 focus:ring-[#fde047] sm:w-36 md:w-40"
          />
          <button
            type="submit"
            id="inv-btn-${prefijo}"
            class="inv-btn-dorado px-4 py-2 rounded-lg font-black text-xs md:text-sm uppercase tracking-wider text-[#042613] whitespace-nowrap transition-transform hover:scale-[1.03] active:scale-95 shadow-[0_0_18px_rgba(253,224,71,0.45)] cursor-pointer"
          >
            🔔 Quiero mi Invitación
          </button>
        </form>
      </div>
      <div id="inv-feedback-${prefijo}" class="hidden relative z-10 mt-2.5 text-center text-xs md:text-sm font-bold text-[#fef08a] bg-black/30 border border-[#fde047]/40 rounded-lg px-3 py-2"></div>
    </div>
  `;
}

function inyectarBarraInvitacionInicio() {
  if (document.getElementById('contenedor-invitacion-hero')) return;
  const hero = document.getElementById('hero-header');
  const pergamino = document.querySelector('.fondo-pergamino');
  if (!hero && !pergamino) return;

  const wrapper = document.createElement('div');
  wrapper.id = 'contenedor-invitacion-hero';
  wrapper.className = 'inv-hero-wrapper w-full z-20 aparecer';
  wrapper.innerHTML = crearHtmlBarraInvitacion('inicio');

  if (hero && hero.parentNode) {
    hero.parentNode.insertBefore(wrapper, hero.nextSibling);
  } else if (pergamino && pergamino.parentNode) {
    pergamino.parentNode.insertBefore(wrapper, pergamino);
  }
}

export async function enviarSolicitudInvitacion(event, prefijo) {
  event.preventDefault();
  const inputNombre = document.getElementById('inv-nombre-' + prefijo);
  const inputTel = document.getElementById('inv-tel-' + prefijo);
  const btn = document.getElementById('inv-btn-' + prefijo);
  const feedback = document.getElementById('inv-feedback-' + prefijo);
  if (!inputNombre || !inputTel) return;

  const nombre = inputNombre.value.trim();
  const telLimpio = inputTel.value.replace(/\D/g, '');

  if (nombre.length < 3) {
    return mostrarMensaje('Por favor escribe tu nombre completo.');
  }
  if (telLimpio.length < 9) {
    return mostrarMensaje('Por favor ingresa un número de celular válido de 9 dígitos.');
  }

  if (btn) {
    btn.disabled = true;
    btn.innerText = '⏳ Enviando...';
  }

  try {
    if (db) {
      await addDoc(colInvitados(), {
        nombre,
        telefono: telLimpio,
        enviado: false,
        origen: prefijo,
        creadoEn: new Date().toISOString(),
      });
    }

    inputNombre.value = '';
    inputTel.value = '';

    if (feedback) {
      feedback.innerHTML =
        '🎉 ¡Gracias, <u>' +
        escapeHtml(nombre) +
        '</u>! Ya estás en nuestra lista VIP. Muy pronto te haremos llegar tu invitación especial por WhatsApp.';
      feedback.classList.remove('hidden');
    } else {
      mostrarMensaje('🎉 ¡Gracias, ' + nombre + '! Te enviaremos tu invitación especial por WhatsApp.');
    }
  } catch (err) {
    console.error('Error registrando invitado:', err);
    mostrarMensaje('⚠️ No se pudo guardar tu registro. Intenta nuevamente en unos segundos.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerText = '🔔 Quiero mi Invitación';
    }
  }
}

// ============================================================================
// 2. INYECTAR BOTÓN EN NAV Y SECCIÓN #programa2027 EN EL PERGAMINO
// ============================================================================
function inyectarBotonNavPrograma() {
  if (document.getElementById('btn-nav-programa2027')) return;
  const nav = document.querySelector('nav');
  if (!nav) return;

  const btn = document.createElement('button');
  btn.id = 'btn-nav-programa2027';
  btn.className =
    'btn-nav letra-nav letra-titulo tracking-widest text-[10px] md:text-sm uppercase transition-all duration-300 text-[#fde68a] hover:text-white hover-brillo z-10 font-bold';
  btn.innerHTML = '📜 Programa 2027';
  btn.onclick = () => {
    if (typeof window.cambiarSeccion === 'function') {
      window.cambiarSeccion('programa2027', btn);
    }
  };

  // Insertar justo después del botón "Inicio" para máxima visibilidad
  const primerBtn = nav.querySelector('button.btn-nav');
  if (primerBtn && primerBtn.nextSibling) {
    nav.insertBefore(btn, primerBtn.nextSibling);
  } else {
    nav.appendChild(btn);
  }
}

function inyectarSeccionPrograma() {
  if (document.getElementById('programa2027')) return;
  const pergamino = document.querySelector('.fondo-pergamino');
  if (!pergamino) return;

  const sec = document.createElement('div');
  sec.id = 'programa2027';
  sec.className = 'seccion-contenido seccion-oculta aparecer w-full';
  sec.innerHTML = `
    <div class="text-center mb-6">
      <p class="text-xs uppercase tracking-[0.35em] font-bold text-emerald-800 mb-1">✦ Del 13 al 16 de Enero · Huánuco, Perú ✦</p>
      <h2 class="letra-titulo text-3xl md:text-5xl text-[#06381c] font-black mb-3">Programa Oficial 2027</h2>
      <div class="h-1 w-28 bg-gradient-to-r from-transparent via-[#c89637] to-transparent mx-auto rounded mb-4"></div>
      <div class="flex flex-wrap justify-center items-center gap-2.5">
        <a id="btn-descargar-pdf-2027" href="${resolverUrlRelativa(pdfUrlActual)}" target="_blank" download class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#06381c] text-[#fde68a] border border-[#c89637] text-xs md:text-sm font-bold hover:bg-[#0a522a] transition shadow">
          📄 Descargar Programa PDF
        </a>
        <button type="button" onclick="window.irAInvitacionPrograma()" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#d4a238] to-[#f5d061] text-[#042613] text-xs md:text-sm font-black hover:brightness-110 transition shadow">
          💌 Pedir Invitación Especial
        </button>
      </div>
    </div>

    <!-- 5 SUB-PESTAÑAS DEL PROGRAMA -->
    <div class="flex flex-wrap justify-center gap-2 mb-6" id="prog2027-tabs">
      <button type="button" data-tab="cronograma" onclick="window.cambiarSubTabPrograma('cronograma')" class="prog-tab-btn prog-tab-activo">📅 Cronograma</button>
      <button type="button" data-tab="cuadrilla" onclick="window.cambiarSubTabPrograma('cuadrilla')" class="prog-tab-btn">🕺 La Cuadrilla (34)</button>
      <button type="button" data-tab="mayordomos" onclick="window.cambiarSubTabPrograma('mayordomos')" class="prog-tab-btn">👑 Mayordomos</button>
      <button type="button" data-tab="agradecimientos" onclick="window.cambiarSubTabPrograma('agradecimientos')" class="prog-tab-btn">🤝 Agradecimientos</button>
      <button type="button" data-tab="junta" onclick="window.cambiarSubTabPrograma('junta')" class="prog-tab-btn">🏛️ Junta Directiva</button>
    </div>

    <!-- CONTENIDO DINÁMICO -->
    <div id="prog2027-contenido" class="w-full"></div>

    <!-- BLOQUE INVITACIÓN ESPECIAL AL PIE DEL PROGRAMA -->
    <div id="ancla-invitacion-programa" class="mt-8">
      ${crearHtmlBarraInvitacion('programa')}
    </div>
  `;

  pergamino.appendChild(sec);
  renderizarContenidoPrograma();
}

export function irAInvitacionPrograma() {
  const el = document.getElementById('ancla-invitacion-programa');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const inp = document.getElementById('inv-nombre-programa');
    if (inp) setTimeout(() => inp.focus(), 450);
  }
}

export function cambiarSubTabPrograma(tab) {
  subTabActual = tab;
  filtroBusqueda = '';
  document.querySelectorAll('#prog2027-tabs .prog-tab-btn').forEach((b) => {
    b.classList.toggle('prog-tab-activo', b.dataset.tab === tab);
  });
  renderizarContenidoPrograma();
}

export function cambiarDiaPrograma(diaId) {
  diaActualId = diaId;
  renderizarContenidoPrograma();
}

export function filtrarNombresPrograma(valor) {
  filtroBusqueda = (valor || '').toLowerCase().trim();
  renderizarContenidoPrograma(true);
}

export function compartirDiaWhatsApp(diaId) {
  const dia = PROGRAMA_2027_DATA.dias.find((d) => d.id === diaId);
  if (!dia) return;
  let texto = '🔔 *COFRADÍA NIÑO JESÚS DE PAUCARBAMBILLA — PROGRAMA 2027*\n';
  texto += '📅 *' + dia.titulo + '*\n\n';
  dia.eventos.forEach((ev) => {
    texto += ev.icono + ' *' + ev.hora + '* — ' + ev.titulo + '\n' + ev.detalle + '\n\n';
  });
  texto += '🌐 Mira el programa completo aquí: https://demon6048.github.io/cofradia-paucarbambilla/';
  window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
}

function renderizarContenidoPrograma(soloLista = false) {
  const cont = document.getElementById('prog2027-contenido');
  if (!cont) return;

  if (subTabActual === 'cronograma') {
    const dia =
      PROGRAMA_2027_DATA.dias.find((d) => d.id === diaActualId) || PROGRAMA_2027_DATA.dias[0];

    const selectorDias = PROGRAMA_2027_DATA.dias
      .map((d) => {
        const activo = d.id === dia.id;
        return `
          <button type="button" onclick="window.cambiarDiaPrograma('${d.id}')" class="flex flex-col items-center px-4 py-2.5 rounded-xl border-2 transition-all cursor-pointer ${
            activo
              ? 'bg-[#06381c] text-[#fde68a] border-[#d4a238] shadow-lg scale-[1.03]'
              : 'bg-white/75 text-[#06381c] border-[#c89637]/40 hover:border-[#06381c]'
          }">
            <span class="letra-titulo text-xl md:text-2xl font-black leading-none">${d.numero}</span>
            <span class="text-[10px] md:text-xs font-bold uppercase tracking-wider mt-1">${d.etiquetaCorta}</span>
          </button>
        `;
      })
      .join('');

    const eventosHtml = dia.eventos
      .map((ev, idx) => {
        const enVivo = esEventoEnVivo(dia.fechaIso, dia.eventos, idx);
        const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ev.mapa);
        return `
          <div class="relative pl-6 md:pl-8 pb-5 border-l-2 border-[#c89637]/60 last:border-l-transparent">
            <span class="absolute -left-[13px] top-1 w-6 h-6 rounded-full bg-[#06381c] border-2 border-[#d4a238] flex items-center justify-center text-xs shadow">${ev.icono}</span>
            <div class="bg-white/80 rounded-xl p-4 border ${enVivo ? 'border-red-600 ring-2 ring-red-500/40' : 'border-[#c89637]/40'} shadow-sm hover:shadow-md transition">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="px-2.5 py-0.5 rounded-full bg-[#06381c] text-[#fde68a] text-xs font-black tracking-wide">${escapeHtml(ev.hora)}</span>
                  ${enVivo ? '<span class="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black uppercase animate-pulse">🔴 En Vivo Ahora</span>' : ''}
                </div>
                <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-100/80 hover:bg-emerald-200/80 px-2.5 py-1 rounded-full border border-emerald-700/20 transition">
                  📍 Cómo llegar
                </a>
              </div>
              <h4 class="letra-titulo text-lg md:text-xl font-bold text-[#06381c] leading-snug">${escapeHtml(ev.titulo)}</h4>
              <p class="letra-texto text-sm md:text-base text-[#233329] mt-1 leading-relaxed">${escapeHtml(ev.detalle)}</p>
            </div>
          </div>
        `;
      })
      .join('');

    cont.innerHTML = `
      <div class="grid grid-cols-4 gap-2 md:gap-3 max-w-xl mx-auto mb-6">${selectorDias}</div>
      <div class="bg-emerald-950/5 border border-[#c89637]/40 rounded-2xl p-4 md:p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-3 border-b border-[#c89637]/30">
          <div>
            <h3 class="letra-titulo text-xl md:text-2xl font-black text-[#06381c]">${escapeHtml(dia.titulo)}</h3>
            <p class="letra-texto text-sm text-emerald-900/80 italic">${escapeHtml(dia.subtitulo)}</p>
          </div>
          <button type="button" onclick="window.compartirDiaWhatsApp('${dia.id}')" class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-green-700 hover:bg-green-600 text-white text-xs font-bold shadow transition shrink-0 cursor-pointer">
            💬 Compartir este día
          </button>
        </div>
        <div class="ml-2">${eventosHtml}</div>
      </div>
    `;
    return;
  }

  if (subTabActual === 'cuadrilla') {
    const htmlLista = PROGRAMA_2027_DATA.cuadrilla
      .map((grupo) => {
        const jefeMatch = grupo.jefe && grupo.jefe.toLowerCase().includes(filtroBusqueda);
        const filtrados = grupo.nombres.filter((n) => n.toLowerCase().includes(filtroBusqueda));
        if (filtroBusqueda && !jefeMatch && filtrados.length === 0) return '';

        return `
          <div class="bg-white/80 rounded-xl p-4 md:p-5 border border-[#c89637]/50 shadow-sm mb-4">
            <h4 class="letra-titulo text-lg md:text-xl font-black text-[#06381c] mb-3 pb-1.5 border-b border-[#c89637]/30 flex items-center gap-2">
              <span>${grupo.icono}</span> ${escapeHtml(grupo.categoria)}
            </h4>
            ${
              grupo.jefe && (!filtroBusqueda || jefeMatch)
                ? `<div class="mb-3 p-2.5 rounded-lg bg-[#06381c] text-[#fde68a] text-center font-bold text-sm shadow-sm">
                    ⭐ JEFE DE COROCHANOS: ${escapeHtml(grupo.jefe)}
                  </div>`
                : ''
            }
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              ${filtrados
                .map(
                  (n) => `
                <div class="px-3 py-2 rounded-lg bg-[#f6efe0] border border-[#c89637]/35 text-[#06381c] letra-texto font-semibold text-sm md:text-base flex items-center gap-2">
                  <span class="text-[#c89637] text-xs">✦</span> ${escapeHtml(n)}
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    if (soloLista) {
      const box = document.getElementById('prog2027-cuadrilla-lista');
      if (box) box.innerHTML = htmlLista || '<p class="text-center text-emerald-900 py-6">No se encontraron integrantes con ese nombre.</p>';
      return;
    }

    cont.innerHTML = `
      <div class="max-w-md mx-auto mb-5">
        <input type="search" value="${escapeHtml(filtroBusqueda)}" oninput="window.filtrarNombresPrograma(this.value)" placeholder="🔍 Buscar integrante por nombre o apellido..." class="w-full px-4 py-2.5 rounded-full border-2 border-[#c89637] bg-white text-[#06381c] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-700 shadow-sm" />
      </div>
      <div id="prog2027-cuadrilla-lista">${htmlLista}</div>
    `;
    return;
  }

  if (subTabActual === 'mayordomos') {
    cont.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${PROGRAMA_2027_DATA.mayordomosPorDia
          .map(
            (m) => `
          <div class="bg-white/85 rounded-xl p-5 border-2 border-[#c89637]/60 shadow-sm flex flex-col">
            <div class="flex items-center gap-3 mb-3 pb-2 border-b border-[#c89637]/30">
              <div class="w-12 h-12 rounded-full bg-[#06381c] text-[#fde68a] border-2 border-[#d4a238] flex items-center justify-center letra-titulo text-2xl font-black shrink-0">${m.dia}</div>
              <div>
                <p class="text-[10px] uppercase tracking-widest text-[#b8861f] font-black">Enero 2027</p>
                <h4 class="letra-titulo text-lg font-black text-[#06381c]">${escapeHtml(m.nombreDia)}</h4>
              </div>
            </div>
            <ul class="space-y-2">
              ${m.familias
                .map(
                  (f) => `
                <li class="letra-texto text-base font-semibold text-[#1d3527] flex items-start gap-2">
                  <span class="text-[#c89637] mt-0.5">👑</span>
                  <span>${escapeHtml(f)}</span>
                </li>
              `
                )
                .join('')}
            </ul>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    return;
  }

  if (subTabActual === 'agradecimientos') {
    const filtrados = PROGRAMA_2027_DATA.agradecimientos.filter((n) =>
      n.toLowerCase().includes(filtroBusqueda)
    );
    const gridHtml = filtrados
      .map(
        (n) => `
      <div class="px-3.5 py-2.5 rounded-xl bg-white/85 border border-[#c89637]/45 text-[#06381c] letra-texto font-semibold text-sm md:text-base shadow-sm flex items-center gap-2">
        <span class="text-[#c89637]">❖</span> ${escapeHtml(n)}
      </div>
    `
      )
      .join('');

    if (soloLista) {
      const box = document.getElementById('prog2027-agrad-lista');
      if (box) box.innerHTML = gridHtml || '<p class="text-center text-emerald-900 col-span-full py-6">No se encontraron coincidencias.</p>';
      return;
    }

    cont.innerHTML = `
      <p class="text-center letra-texto italic text-base md:text-lg text-emerald-950 mb-4">
        «Gracias por hacer posible esta fiesta y acompañarnos en honor al Niño Jesús de Paucarbambilla.»
      </p>
      <div class="max-w-md mx-auto mb-5">
        <input type="search" value="${escapeHtml(filtroBusqueda)}" oninput="window.filtrarNombresPrograma(this.value)" placeholder="🔍 Buscar nombre en agradecimientos..." class="w-full px-4 py-2.5 rounded-full border-2 border-[#c89637] bg-white text-[#06381c] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-700 shadow-sm" />
      </div>
      <div id="prog2027-agrad-lista" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">${gridHtml}</div>
    `;
    return;
  }

  if (subTabActual === 'junta') {
    cont.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        ${PROGRAMA_2027_DATA.juntaDirectiva
          .map(
            (j) => `
          <div class="bg-white/85 rounded-xl p-4 md:p-5 border border-[#c89637]/55 shadow-sm">
            <h4 class="letra-titulo text-base md:text-lg font-black text-[#06381c] uppercase tracking-wider mb-2.5 pb-1.5 border-b border-[#c89637]/30 flex items-center gap-2">
              <span>${j.icono}</span> ${escapeHtml(j.cargo)}
            </h4>
            <ul class="space-y-1.5">
              ${j.miembros
                .map(
                  (m) => `
                <li class="letra-texto text-base font-semibold text-[#1d3527] flex items-center gap-2">
                  <span class="text-[#c89637] text-xs">✦</span> ${escapeHtml(m)}
                </li>
              `
                )
                .join('')}
            </ul>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }
}

// ============================================================================
// 3. PANEL ADMIN: GESTIÓN DE «INVITADOS ESPECIALES» + WHATSAPP 1 CLIC + CSV
// ============================================================================
function inyectarTabAdminInvitados() {
  const selector = document.getElementById('admin-selector');
  if (!selector || document.getElementById('admin-invitados')) return;

  const opt = document.createElement('option');
  opt.value = 'admin-invitados';
  opt.className = 'bg-emerald-100 font-bold';
  opt.innerText = '💌 Invitados Especiales 2027 (WhatsApp)';
  selector.appendChild(opt);

  const tab = document.createElement('div');
  tab.id = 'admin-invitados';
  tab.className = 'admin-tab hidden space-y-4';
  tab.innerHTML = `
    <div class="p-3.5 rounded-xl bg-emerald-50 border-2 border-emerald-700 text-left">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h4 class="font-bold text-emerald-950 text-sm uppercase">💌 Solicitudes de Invitación Especial</h4>
        <div class="flex gap-2">
          <span id="adm-inv-contador" class="text-xs font-black bg-emerald-800 text-white px-2.5 py-1 rounded-full">0 registrados</span>
          <button type="button" onclick="window.exportarInvitadosCSV()" class="bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow cursor-pointer">
            📥 Descargar Excel (CSV)
          </button>
        </div>
      </div>

      <label class="block text-xs font-bold text-emerald-900 mt-3 mb-1">Mensaje de WhatsApp (usa <code>{nombre}</code> para insertar su nombre):</label>
      <textarea id="adm-inv-plantilla" rows="3" class="w-full p-2 border border-emerald-400 rounded text-xs bg-white text-black"></textarea>

      <label class="block text-xs font-bold text-emerald-900 mt-2 mb-1">Enlace o ruta del Programa PDF descargable:</label>
      <input type="text" id="adm-inv-pdf" placeholder="./docs/programa-2027.pdf o enlace Google Drive" class="w-full p-2 border border-emerald-400 rounded text-xs bg-white text-black mb-2" />

      <button type="button" onclick="window.guardarConfigInvitaciones()" class="bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs uppercase px-4 py-2 rounded w-full shadow cursor-pointer">
        💾 Guardar Plantilla WhatsApp y Enlace PDF
      </button>
    </div>

    <div id="lista-admin-invitados" class="space-y-2 max-h-80 overflow-y-auto bg-gray-100 p-2.5 border rounded shadow-inner">
      <p class="text-center text-gray-500 text-sm py-4">Cargando lista de invitados...</p>
    </div>
  `;

  const contenedorTabs = selector.closest('.bg-gray-200') || document.getElementById('panel');
  if (contenedorTabs) contenedorTabs.appendChild(tab);

  const elPlantilla = document.getElementById('adm-inv-plantilla');
  const elPdf = document.getElementById('adm-inv-pdf');
  if (elPlantilla) elPlantilla.value = plantillaWhatsApp;
  if (elPdf) elPdf.value = pdfUrlActual;
}

function renderizarListaAdminInvitados() {
  const caja = document.getElementById('lista-admin-invitados');
  const badge = document.getElementById('adm-inv-contador');
  if (!caja) return;

  const pendientes = listaInvitados.filter((i) => !i.enviado).length;
  if (badge) {
    badge.innerText = listaInvitados.length + ' total · ' + pendientes + ' pendientes';
  }

  if (listaInvitados.length === 0) {
    caja.innerHTML =
      '<p class="text-center text-gray-500 text-sm py-4">Aún nadie ha solicitado invitación especial.</p>';
    return;
  }

  caja.innerHTML = listaInvitados
    .map((item) => {
      const fechaStr = item.creadoEn
        ? new Date(item.creadoEn).toLocaleDateString('es-PE', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })
        : '';
      return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-3 rounded-lg border ${
          item.enviado ? 'border-green-300 bg-green-50/40' : 'border-amber-300'
        } shadow-sm text-left">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-bold text-sm text-[#06381c] truncate">${escapeHtml(item.nombre)}</span>
              <span class="text-[10px] font-black px-2 py-0.5 rounded-full ${
                item.enviado ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-900'
              }">${item.enviado ? '✅ Enviado' : '⏳ Pendiente'}</span>
            </div>
            <p class="text-xs text-gray-600 mt-0.5">📱 ${escapeHtml(item.telefono)} ${fechaStr ? ' · ' + fechaStr : ''}</p>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="window.enviarInvitacionWA('${item.id}')" class="bg-green-600 hover:bg-green-500 text-white text-xs font-bold px-2.5 py-1.5 rounded shadow cursor-pointer">
              💬 WhatsApp
            </button>
            <button type="button" onclick="window.toggleInvitadoEnviado('${item.id}', ${!item.enviado})" class="bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold px-2 py-1.5 rounded cursor-pointer" title="Cambiar estado">
              ${item.enviado ? '↺' : '✓'}
            </button>
            <button type="button" onclick="window.eliminarInvitadoEspecial('${item.id}')" class="bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold px-2 py-1.5 rounded cursor-pointer" title="Borrar">
              🗑️
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

export async function guardarConfigInvitaciones() {
  const plantilla = document.getElementById('adm-inv-plantilla')?.value.trim() || DEFAULT_PLANTILLA_WA;
  const pdf = document.getElementById('adm-inv-pdf')?.value.trim() || PROGRAMA_2027_DATA.pdfDefaultUrl;
  plantillaWhatsApp = plantilla;
  pdfUrlActual = pdf;

  const btnPdf = document.getElementById('btn-descargar-pdf-2027');
  if (btnPdf) btnPdf.href = resolverUrlRelativa(pdfUrlActual);

  try {
    if (db && auth?.currentUser) {
      await setDoc(docInvitadosConfig(), {
        plantillaWhatsApp: plantilla,
        pdfUrl: pdf,
        updatedAt: new Date().toISOString(),
      });
    }
    mostrarMensaje('✅ Plantilla de WhatsApp y enlace PDF guardados.');
  } catch (err) {
    console.error(err);
    mostrarMensaje('⚠️ No se pudo guardar en la nube.');
  }
}

export async function enviarInvitacionWA(id) {
  const item = listaInvitados.find((i) => i.id === id);
  if (!item) return;
  const mensaje = plantillaWhatsApp.replace(/\{nombre\}/gi, item.nombre);
  const tel = item.telefono.startsWith('51') ? item.telefono : '51' + item.telefono;
  window.open('https://wa.me/' + tel + '?text=' + encodeURIComponent(mensaje), '_blank');

  if (!item.enviado && db && auth?.currentUser) {
    try {
      await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'invitados_especiales', id), {
        enviado: true,
      });
    } catch (e) {
      console.warn('No se pudo marcar como enviado:', e);
    }
  }
}

export async function toggleInvitadoEnviado(id, nuevoEstado) {
  if (!db || !auth?.currentUser) return;
  try {
    await updateDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'invitados_especiales', id), {
      enviado: Boolean(nuevoEstado),
    });
  } catch (e) {
    console.error(e);
  }
}

export function eliminarInvitadoEspecial(id) {
  abrirModalConfirmar('¿Deseas eliminar a este invitado de la lista?', async () => {
    try {
      if (db && auth?.currentUser) {
        await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'invitados_especiales', id));
        mostrarMensaje('🗑️ Registro eliminado.');
      }
    } catch (e) {
      console.error(e);
      mostrarMensaje('❌ No se pudo eliminar.');
    }
  });
}

export function exportarInvitadosCSV() {
  if (listaInvitados.length === 0) {
    return mostrarMensaje('Aún no hay invitados registrados para exportar.');
  }
  const filas = [
    ['Nombre Completo', 'Celular', 'Estado', 'Fecha Registro'],
    ...listaInvitados.map((i) => [
      '"' + (i.nombre || '').replace(/"/g, '""') + '"',
      '"' + (i.telefono || '') + '"',
      i.enviado ? 'Enviado' : 'Pendiente',
      '"' + (i.creadoEn || '') + '"',
    ]),
  ];
  const csv = '\uFEFF' + filas.map((f) => f.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'invitados-especiales-2027.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function suscribirFirebaseInvitados() {
  if (!db) return;
  try {
    onSnapshot(docInvitadosConfig(), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        if (d.plantillaWhatsApp) plantillaWhatsApp = d.plantillaWhatsApp;
        if (d.pdfUrl) pdfUrlActual = d.pdfUrl;
        const elP = document.getElementById('adm-inv-plantilla');
        const elPdf = document.getElementById('adm-inv-pdf');
        const btnPdf = document.getElementById('btn-descargar-pdf-2027');
        if (elP) elP.value = plantillaWhatsApp;
        if (elPdf) elPdf.value = pdfUrlActual;
        if (btnPdf) btnPdf.href = resolverUrlRelativa(pdfUrlActual);
      }
    });

    const q = query(colInvitados(), orderBy('creadoEn', 'desc'));
    onSnapshot(
      q,
      (snap) => {
        listaInvitados = [];
        snap.forEach((d) => listaInvitados.push({ id: d.id, ...d.data() }));
        renderizarListaAdminInvitados();
      },
      () => {
        // Fallback sin índice orderBy si fuera necesario
        onSnapshot(colInvitados(), (snap) => {
          listaInvitados = [];
          snap.forEach((d) => listaInvitados.push({ id: d.id, ...d.data() }));
          listaInvitados.sort((a, b) => (b.creadoEn || '').localeCompare(a.creadoEn || ''));
          renderizarListaAdminInvitados();
        });
      }
    );
  } catch (e) {
    console.warn('Suscripción invitados en espera:', e);
  }
}

// Ocultar la barra superior de invitación cuando el usuario entra al Panel Admin o ya está en Programa 2027
function engancharVisibilidadBarraInicio() {
  const original = window.cambiarSeccion;
  if (typeof original !== 'function' || original.__conPrograma2027) return;

  const envuelta = function (idSeccion, btn) {
    original.call(this, idSeccion, btn);
    const barra = document.getElementById('contenedor-invitacion-hero');
    if (barra) {
      if (idSeccion === 'inicio') {
        barra.classList.remove('hidden');
      } else {
        barra.classList.add('hidden');
      }
    }
  };
  envuelta.__conPrograma2027 = true;
  window.cambiarSeccion = envuelta;
}

export function iniciarPrograma2027() {
  Object.assign(window, {
    cambiarSubTabPrograma,
    cambiarDiaPrograma,
    filtrarNombresPrograma,
    compartirDiaWhatsApp,
    irAInvitacionPrograma,
    enviarSolicitudInvitacion,
    guardarConfigInvitaciones,
    enviarInvitacionWA,
    toggleInvitadoEnviado,
    eliminarInvitadoEspecial,
    exportarInvitadosCSV,
  });

  inyectarBotonNavPrograma();
  inyectarBarraInvitacionInicio();
  inyectarSeccionPrograma();
  inyectarTabAdminInvitados();
  engancharVisibilidadBarraInicio();
  suscribirFirebaseInvitados();
}
