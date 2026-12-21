/**
 * ============================================================================
 * MÓDULO CREADOR DE INVITACIONES OFICIALES 2027 + BASE DE SEGUIDORES
 * ============================================================================
 */
import {
  collection,
  addDoc,
  onSnapshot,
  deleteDoc,
  doc,
  setDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, auth } from '../config/firebaseConfig.js';
import { APP_ID } from '../config/constants.js';
import { PROGRAMA_2027_DATA } from '../data/programa2027Data.js';
import { mostrarMensaje, abrirModalConfirmar } from './securityGate.js';

const DISENOS_DEFAULT = [
  {
    id: 'caporales',
    nombre: 'Caporales',
    archivo: './img/invitaciones/Invitacion-Caporales.png',
  },
  {
    id: 'danzantes',
    nombre: 'Danzantes',
    archivo: './img/invitaciones/Invitacion-Danzantes.png',
  },
  {
    id: 'capilla',
    nombre: 'Capilla',
    archivo: './img/invitaciones/Invitacion-Capilla.png',
  },
];

let disenosInvitacion = DISENOS_DEFAULT.map((d) => ({ ...d }));
let placaYPct = 47.3;

const PERSONAJES = [
  'Caporal',
  'Pampa',
  'Jefe de Corochanos',
  'Corochano',
  'Dama',
  'Turco',
  'Abanderado',
  'Cargadora',
  'Mayordomo',
  'Presidente',
  'Vicepresidente',
  'Secretario',
  'Tesorero',
  'Coordinador(a)',
  'Disciplina',
  'Fiscalizador',
  'Imagen Institucional',
  'Junta Directiva',
  'Devoto / Amigo',
];

function normalizarClave(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatearTitleCase(texto) {
  return String(texto || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((palabra) => {
      const primera = palabra.charAt(0).toLocaleUpperCase('es-PE');
      const resto = palabra.slice(1).toLocaleLowerCase('es-PE');
      return primera + resto;
    })
    .join(' ');
}

function construirDirectorioOficial() {
  const mapa = new Map();

  const registrar = (nombre, rol) => {
    const limpio = String(nombre || '').trim();
    if (!limpio) return;
    const clave = normalizarClave(limpio);
    if (!mapa.has(clave)) {
      mapa.set(clave, { nombre: limpio, roles: [rol] });
    } else {
      const entry = mapa.get(clave);
      if (!entry.roles.includes(rol)) entry.roles.push(rol);
    }
  };

  // 1. Junta Directiva (prioridad de cargo institucional)
  (PROGRAMA_2027_DATA.juntaDirectiva || []).forEach((j) => {
    const cargoSingular =
      j.cargo === 'Coordinadores'
        ? 'Coordinador(a)'
        : j.cargo === 'Fiscalizadores'
          ? 'Fiscalizador'
          : j.cargo;
    (j.miembros || []).forEach((m) => registrar(m, cargoSingular));
  });

  // 2. La Cuadrilla 2027
  (PROGRAMA_2027_DATA.cuadrilla || []).forEach((g) => {
    if (g.jefe) registrar(g.jefe, 'Jefe de Corochanos');
    const rolBase =
      g.categoria === 'Caporales'
        ? 'Caporal'
        : g.categoria === 'Pampas'
          ? 'Pampa'
          : g.categoria === 'Corochanos'
            ? 'Corochano'
            : g.categoria === 'Cargadoras'
              ? 'Cargadora'
              : g.categoria;

    (g.nombres || []).forEach((n) => {
      if (g.categoria === 'Dama y Turco') {
        const esDama = /yemeli|maria|rosa|ana|alessia|aracely|anghely/i.test(n);
        registrar(n, esDama ? 'Dama' : 'Turco');
      } else {
        registrar(n, rolBase);
      }
    });
  });

  // 3. Mayordomos por día
  (PROGRAMA_2027_DATA.mayordomosPorDia || []).forEach((m) => {
    (m.familias || []).forEach((f) => registrar(f, 'Mayordomo'));
  });

  return Array.from(mapa.values()).map((item) => ({
    nombre: item.nombre,
    clave: normalizarClave(item.nombre),
    rolPrincipal: item.roles.join(' · '),
  }));
}

const DIRECTORIO_MIEMBROS = construirDirectorioOficial();

const MENSAJES_ALEATORIOS = [
  '🔔✨ ¡Hola {para}! Te hago llegar esta invitación especial de parte de {deParte} ({personaje}) para celebrar juntos nuestras Fiestas 2027 en honor al Niño Jesús de Paucarbambilla (13 al 16 de enero en Huánuco). ¡No faltes!',
  '🎺💃 ¡Querido(a) {para}! Con mucha fe y alegría, {deParte} ({personaje}) te invita a vivir la magia de los Negritos de Huánuco junto a la Cofradía Niño Jesús de Paucarbambilla del 13 al 16 de enero de 2027. ¡Te esperamos!',
  '✨👑 ¡{para}, ya se siente el sonido de las campanillas! {deParte} ({personaje}) te invita cordialmente a acompañarnos en nuestra Festividad 2027 — Niño Jesús de Paucarbambilla (del 13 al 16 de enero). ¡Tradición que une, fe que perdura!',
  '🎆🔔 ¡Hola {para}! Será un honor contar con tu presencia en nuestras fiestas tradicionales 2027 (13 al 16 de enero). Recibe esta invitación con mucho cariño de {deParte} ({personaje}) y toda la Cofradía Niño Jesús de Paucarbambilla.',
  '🌺🎺 ¡{para}! Que la bendición del Niño Jesús de Paucarbambilla ilumine tu hogar. {deParte} ({personaje}) te invita a compartir nuestra víspera (13 de enero) y días centrales (14, 15 y 16 de enero 2027). ¡A celebrar con fe!',
  '💛💚 ¡Saludos, {para}! Te esperamos con los brazos abiertos en Paucarbambilla del 13 al 16 de enero para vivir nuestra gran Festividad 2027. Un abrazo festivo de parte de {deParte} ({personaje}).',
];

let disenoActivo = disenosInvitacion[0];
let mensajePlantillaIdx = Math.floor(Math.random() * MENSAJES_ALEATORIOS.length);
let imagenesCache = new Map();
let seguidoresLista = [];
let ultimoRegistroFirma = '';

const colSeguidores = () =>
  collection(db, 'artifacts', APP_ID, 'public', 'data', 'seguidores_invitaciones');
const docConfigDisenos = () =>
  doc(db, 'artifacts', APP_ID, 'public', 'data', 'config', 'invitaciones_disenos');

function resolverUrlImg(ruta) {
  if (!ruta) return '';
  let u = ruta.trim();
  const matchImgur = u.match(/^https?:\/\/(?:www\.)?imgur\.com\/([a-zA-Z0-9]+)(?:\/?$)/i);
  if (matchImgur) u = 'https://i.imgur.com/' + matchImgur[1] + '.jpg';
  if (/^(https?:|blob:|data:)/i.test(u)) return u;
  const rel = u.replace(/^(\.\/|\/)+/, '');
  try {
    return new URL(rel, window.location.href).href;
  } catch {
    return './' + rel;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cargarImagen(src) {
  return new Promise((resolve) => {
    const urlAbs = resolverUrlImg(src);
    if (!urlAbs) return resolve(null);
    if (imagenesCache.has(urlAbs)) return resolve(imagenesCache.get(urlAbs));

    const intentar = (conCors) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      if (conCors) img.crossOrigin = 'anonymous';
      img.onload = () => {
        imagenesCache.set(urlAbs, img);
        resolve(img);
      };
      img.onerror = () => {
        if (conCors) {
          intentar(false);
        } else {
          resolve(null);
        }
      };
      img.src = urlAbs;
    };
    intentar(true);
  });
}

function obtenerValoresFormulario() {
  const para = (document.getElementById('ci-para')?.value || '').trim();
  const deParte = (document.getElementById('ci-departe')?.value || '').trim();
  const personaje = (document.getElementById('ci-personaje')?.value || 'Devoto / Amigo').trim();
  const telefono = (document.getElementById('ci-telefono')?.value || '').replace(/\D/g, '');
  return { para, deParte, personaje, telefono };
}

export function alCambiarDeParteInv(valor) {
  const clave = normalizarClave(valor);
  if (clave.length >= 3) {
    const encontrado = DIRECTORIO_MIEMBROS.find((m) => m.clave === clave);
    const select = document.getElementById('ci-personaje');
    if (encontrado && select) {
      let opt = Array.from(select.options).find((o) => o.value === encontrado.rolPrincipal);
      if (!opt) {
        opt = document.createElement('option');
        opt.value = encontrado.rolPrincipal;
        opt.textContent = encontrado.rolPrincipal;
        select.insertBefore(opt, select.firstChild);
      }
      select.value = encontrado.rolPrincipal;
    }
  }
  renderizarCanvasInvitacion();
}

function armarMensajeWhatsApp() {
  const { para, deParte, personaje } = obtenerValoresFormulario();
  const paraFmt = para ? formatearTitleCase(para) : 'Amigo(a)';
  const deParteFmt = deParte ? formatearTitleCase(deParte) : 'un miembro de la Cofradía';
  const tpl = MENSAJES_ALEATORIOS[mensajePlantillaIdx] || MENSAJES_ALEATORIOS[0];
  const msg = tpl
    .replace(/\{para\}/g, paraFmt)
    .replace(/\{deParte\}/g, deParteFmt)
    .replace(/\{personaje\}/g, personaje || 'Cofradía NJDP');
  return msg + '\n\n🌐 Programa y novedades: https://demon6048.github.io/cofradia-paucarbambilla/';
}

function sincronizarMensajeUI() {
  const box = document.getElementById('ci-mensaje-preview');
  if (box) box.value = armarMensajeWhatsApp();
}

function dividirEnLineas(ctx, texto, maxWidth) {
  const palabras = texto.split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return [];
  const lineas = [];
  let actual = palabras[0];

  for (let i = 1; i < palabras.length; i++) {
    const prueba = actual + ' ' + palabras[i];
    if (ctx.measureText(prueba).width <= maxWidth) {
      actual = prueba;
    } else {
      lineas.push(actual);
      actual = palabras[i];
    }
  }
  lineas.push(actual);
  return lineas;
}

export async function renderizarCanvasInvitacion() {
  const canvas = document.getElementById('canvas-invitacion');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continuar si fonts.ready falla
    }
  }

  const W = 1080;
  const H = 1920;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  const img = await cargarImagen(disenoActivo.archivo);
  const aviso = document.getElementById('ci-aviso-imagen');

  if (img) {
    if (aviso) aviso.classList.add('hidden');
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(img, 0, 0, W, H);
  } else {
    // Fondo de respaldo elegante si aún no copió las 3 fotos a public/img/invitaciones/
    if (aviso) aviso.classList.remove('hidden');
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#042613');
    grad.addColorStop(0.5, '#073d20');
    grad.addColorStop(1, '#02170b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#f6efe0';
    ctx.strokeStyle = '#d4a238';
    ctx.lineWidth = 8;
    ctx.fillRect(W * 0.14, H * 0.425, W * 0.72, H * 0.095);
    ctx.strokeRect(W * 0.14, H * 0.425, W * 0.72, H * 0.095);

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 44px "Cormorant SC", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('NIÑO JESÚS DE PAUCARBAMBILLA', W / 2, H * 0.34);
  }

  const { para, deParte, personaje } = obtenerValoresFormulario();
  const textoNombre = para ? formatearTitleCase(para) : 'Tu Invitado Especial';

  // --------------------------------------------------------------------------
  // 1. TEXTO PRINCIPAL DENTRO DE LA PLACA DORADA (Caligrafía Festiva + Title Case)
  // --------------------------------------------------------------------------
  const plaqueCenterX = W * 0.5;
  const plaqueCenterY = H * (Number(placaYPct || 47.3) / 100);
  const maxTextWidth = W * 0.64;
  const maxTextHeight = H * 0.078;

  const fontFamily = '"Great Vibes", Georgia, serif';
  const fontWeight = '400';

  let fontSize = 104;
  const minFontSize = 42;
  let lineas = [textoNombre];

  while (fontSize >= minFontSize) {
    ctx.font = fontWeight + ' ' + fontSize + 'px ' + fontFamily;
    lineas = dividirEnLineas(ctx, textoNombre, maxTextWidth);
    const lineHeight = fontSize * 1.12;
    const totalH = lineas.length * lineHeight;
    const maxLineW = Math.max(...lineas.map((l) => ctx.measureText(l).width), 0);
    if (lineas.length <= 2 && totalH <= maxTextHeight && maxLineW <= maxTextWidth) {
      break;
    }
    fontSize -= 2;
  }

  ctx.save();
  ctx.font = fontWeight + ' ' + fontSize + 'px ' + fontFamily;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = para ? '#063218' : 'rgba(6, 50, 24, 0.38)';
  ctx.shadowColor = 'rgba(212, 162, 56, 0.28)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  const lineHeight = fontSize * 1.12;
  const startY = plaqueCenterY - ((lineas.length - 1) * lineHeight) / 2;
  lineas.forEach((linea, idx) => {
    ctx.fillText(linea, plaqueCenterX, startY + idx * lineHeight);
  });
  ctx.restore();

  // --------------------------------------------------------------------------
  // 2. FIRMA EN ORO DEBAJO DE "Tradición que une, fe que perdura" (Agrandada)
  // --------------------------------------------------------------------------
  if (deParte) {
    const deParteFmt = formatearTitleCase(deParte);
    const lineaNombre = 'Con cariño de: ' + deParteFmt;
    const lineaCargo = '✦ ' + personaje.toUpperCase() + ' ✦';

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;

    // Ajustar tamaño del nombre completo para que sea grande y nunca se corte
    let tamNombre = 44;
    while (tamNombre > 28) {
      ctx.font = '700 ' + tamNombre + 'px "Cormorant Garamond", Georgia, serif';
      if (ctx.measureText(lineaNombre).width <= W * 0.84) break;
      tamNombre -= 2;
    }
    ctx.fillStyle = '#fde68a';
    ctx.fillText(lineaNombre, W / 2, H * 0.778);

    // Ajustar tamaño del cargo / personaje
    let tamCargo = 31;
    while (tamCargo > 20) {
      ctx.font = '700 ' + tamCargo + 'px "Cormorant SC", Georgia, serif';
      if (ctx.measureText(lineaCargo).width <= W * 0.82) break;
      tamCargo -= 1;
    }
    ctx.fillStyle = '#fef08a';
    ctx.fillText(lineaCargo, W / 2, H * 0.812);
    ctx.restore();
  }

  sincronizarMensajeUI();
}

export function seleccionarDisenoInvitacion(disenoId) {
  const encontrado = disenosInvitacion.find((d) => d.id === disenoId);
  if (!encontrado) return;
  disenoActivo = encontrado;

  document.querySelectorAll('.ci-diseno-card').forEach((card) => {
    const activo = card.dataset.diseno === disenoId;
    card.classList.toggle('ci-diseno-activo', activo);
  });

  renderizarCanvasInvitacion();
}

function refrescarMiniaturasDisenos() {
  disenosInvitacion.forEach((d) => {
    const imgEl = document.querySelector('.ci-diseno-card[data-diseno="' + d.id + '"] img');
    if (imgEl) {
      imgEl.style.opacity = '1';
      imgEl.src = resolverUrlImg(d.archivo);
    }
  });
}

export function cambiarMensajeAleatorioInv() {
  mensajePlantillaIdx = (mensajePlantillaIdx + 1) % MENSAJES_ALEATORIOS.length;
  sincronizarMensajeUI();
}

async function registrarSeguidorEnFirebase() {
  const { para, deParte, personaje, telefono } = obtenerValoresFormulario();

  if (para.length < 2) {
    mostrarMensaje('✍️ Escribe primero el nombre de la persona o familia a quien invitas.');
    document.getElementById('ci-para')?.focus();
    return false;
  }

  // El celular es opcional en el creador: si no ingresa número, igual permite descargar/enviar
  if (telefono.length < 9) {
    return true;
  }

  const firma = [para, deParte, personaje, telefono, disenoActivo.id].join('|');
  if (firma === ultimoRegistroFirma) return true;

  try {
    if (db) {
      await addDoc(colSeguidores(), {
        para,
        deParte: deParte || 'Sin especificar',
        personaje,
        telefono,
        diseno: disenoActivo.nombre,
        creadoEn: new Date().toISOString(),
      });
      ultimoRegistroFirma = firma;
    }
  } catch (err) {
    console.warn('No se pudo guardar seguidor en Firebase:', err);
  }
  return true;
}

export async function descargarInvitacionHD() {
  const ok = await registrarSeguidorEnFirebase();
  if (!ok) return;

  await renderizarCanvasInvitacion();
  const canvas = document.getElementById('canvas-invitacion');
  if (!canvas) return;

  try {
    const { para } = obtenerValoresFormulario();
    const slug = (para || 'invitado')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'invitacion-njdp-2027-' + (slug || 'especial') + '.jpg';
    a.click();
    mostrarMensaje('🎉 ¡Tu invitación oficial 2027 se descargó en HD! Ya puedes enviarla a quien desees.');
  } catch (err) {
    console.error('Error exportando invitación:', err);
    mostrarMensaje('⚠️ No se pudo generar la descarga. Verifica que las imágenes estén en public/img/invitaciones/.');
  }
}

export async function compartirInvitacionWhatsApp() {
  const ok = await registrarSeguidorEnFirebase();
  if (!ok) return;

  await renderizarCanvasInvitacion();
  const canvas = document.getElementById('canvas-invitacion');
  const mensajeFinal =
    (document.getElementById('ci-mensaje-preview')?.value || '').trim() || armarMensajeWhatsApp();

  // En celulares modernos intenta compartir la imagen + texto directamente con Web Share API
  if (canvas && navigator.share && navigator.canShare) {
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
      if (blob) {
        const file = new File([blob], 'invitacion-njdp-2027.jpg', { type: 'image/jpeg' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Invitación Oficial 2027 — Niño Jesús de Paucarbambilla',
            text: mensajeFinal,
            files: [file],
          });
          return;
        }
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }

  // En PC (o navegadores sin Web Share de archivos): descarga la imagen y abre WhatsApp con el mensaje
  if (canvas) {
    try {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/jpeg', 0.93);
      a.download = 'invitacion-njdp-2027.jpg';
      a.click();
    } catch {
      // Continuar a WhatsApp aunque no descargue
    }
  }

  window.open('https://wa.me/?text=' + encodeURIComponent(mensajeFinal), '_blank');
  mostrarMensaje('💬 Se descargó tu tarjeta y se abrió WhatsApp. ¡Solo adjunta la imagen en el chat y envíala!');
}

// ============================================================================
// REEMPLAZAR LINK EXTERNO EN NAV + UNIFORMIZAR MENÚ + QUITAR SORTEOS
// ============================================================================
function obtenerClaseNavBase(nav) {
  const ref = Array.from(nav.querySelectorAll('button.btn-nav')).find((b) => {
    const t = (b.textContent || '').trim().toLowerCase();
    return t === 'historia' || t.includes('mayordom') || t.includes('cuadrilla');
  });
  if (ref) {
    return ref.className
      .replace(/\bboton-nav-activo\b/g, '')
      .replace(/\btext-\[#ffe066\]\b/g, '')
      .replace(/\btext-\[#fde68a\]\b/g, '')
      .replace(/\bletra-titulo\b/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return 'btn-nav letra-nav tracking-widest text-[10px] md:text-sm uppercase transition-all duration-300 text-emerald-100 hover:text-white hover-brillo z-10';
}

function uniformizarMenuSuperior() {
  const nav = document.querySelector('nav');
  if (!nav) return;

  // 1. Quitar "Sorteos" del menú superior
  Array.from(nav.querySelectorAll('a, button')).forEach((el) => {
    const txt = (el.textContent || '').toLowerCase();
    const href = (el.getAttribute('href') || '').toLowerCase();
    if (txt.includes('sorteo') || href.includes('sorteo')) {
      el.remove();
    }
  });

  // 2. Copiar la clase exacta de Historia / Mayordomía a Programa 2027 y Crear Invitación
  const claseExacta = obtenerClaseNavBase(nav);

  const btnProg = document.getElementById('btn-nav-programa2027');
  if (btnProg) {
    const estabaActivo = btnProg.classList.contains('boton-nav-activo');
    btnProg.className = claseExacta + (estabaActivo ? ' boton-nav-activo' : '');
    btnProg.textContent = 'Programa 2027';
  }

  const btnInv = document.getElementById('btn-nav-invitaciones');
  if (btnInv) {
    const estabaActivo = btnInv.classList.contains('boton-nav-activo');
    btnInv.className = claseExacta + (estabaActivo ? ' boton-nav-activo' : '');
    btnInv.textContent = 'Crear Invitación';
  }
}

function reemplazarLinkNavInvitaciones() {
  const nav = document.querySelector('nav');
  if (!nav) return;

  if (!document.getElementById('btn-nav-invitaciones')) {
    const linkAntiguo = Array.from(nav.querySelectorAll('a')).find(
      (a) =>
        (a.href || '').toLowerCase().includes('invitaciones') ||
        (a.textContent || '').toLowerCase().includes('invitación') ||
        (a.textContent || '').toLowerCase().includes('invitacion')
    );

    const btn = document.createElement('button');
    btn.id = 'btn-nav-invitaciones';
    btn.type = 'button';
    btn.className = obtenerClaseNavBase(nav);
    btn.textContent = 'Crear Invitación';
    btn.onclick = () => {
      if (typeof window.cambiarSeccion === 'function') {
        window.cambiarSeccion('crear-invitacion', btn);
      }
      try {
        window.history.replaceState(null, '', '#crear-invitacion');
      } catch {
        // Ignorar si el navegador restringe history
      }
      setTimeout(() => renderizarCanvasInvitacion(), 120);
    };

    if (linkAntiguo && linkAntiguo.parentNode) {
      linkAntiguo.parentNode.replaceChild(btn, linkAntiguo);
    } else {
      const btnAdmin = document.getElementById('btn-admin-nav');
      if (btnAdmin && btnAdmin.parentNode) {
        btnAdmin.parentNode.insertBefore(btn, btnAdmin);
      } else {
        nav.appendChild(btn);
      }
    }
  }

  uniformizarMenuSuperior();
  setTimeout(uniformizarMenuSuperior, 150);
}

function inyectarSeccionCreadorInvitaciones() {
  if (document.getElementById('crear-invitacion')) return;
  const pergamino = document.querySelector('.fondo-pergamino');
  if (!pergamino) return;

  const thumbsHtml = disenosInvitacion.map((d, idx) => {
    return (
      '<button type="button" data-diseno="' +
      d.id +
      '" onclick="window.seleccionarDisenoInvitacion(\'' +
      d.id +
      '\')" class="ci-diseno-card ' +
      (idx === 0 ? 'ci-diseno-activo' : '') +
      ' group flex flex-col items-center p-1.5 rounded-xl border-2 bg-white/85 transition cursor-pointer">' +
      '<div class="w-full aspect-[9/16] rounded-lg overflow-hidden bg-[#042613] mb-1.5 relative">' +
      '<img referrerpolicy="no-referrer" src="' +
      resolverUrlImg(d.archivo) +
      '" alt="' +
      escapeHtml(d.nombre) +
      '" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" onerror="this.style.opacity=0.15" />' +
      '</div>' +
      '<span class="text-[11px] font-black text-[#06381c] uppercase tracking-wide">' +
      escapeHtml(d.nombre) +
      '</span>' +
      '</button>'
    );
  }).join('');

  const opcionesPersonaje = PERSONAJES.map(
    (p) => '<option value="' + escapeHtml(p) + '">' + escapeHtml(p) + '</option>'
  ).join('');

  const datalistMiembros = DIRECTORIO_MIEMBROS.map(
    (m) =>
      '<option value="' +
      escapeHtml(m.nombre) +
      '">' +
      escapeHtml(m.rolPrincipal) +
      '</option>'
  ).join('');

  const sec = document.createElement('div');
  sec.id = 'crear-invitacion';
  sec.className = 'seccion-contenido seccion-oculta aparecer w-full';
  sec.innerHTML = `
    <div class="text-center mb-6 relative z-20 flex flex-col items-center">
      <div class="prog-titulo-ovalo inline-flex flex-col items-center justify-center px-8 py-4 sm:px-12 sm:py-5 mb-3">
        <p class="text-[10px] sm:text-xs uppercase tracking-[0.28em] font-bold text-emerald-800 mb-1">✦ Fiestas 2027 · Del 13 al 16 de Enero ✦</p>
        <h2 class="letra-titulo text-2xl sm:text-3xl md:text-4xl text-[#06381c] font-black leading-tight">Crear Invitación Oficial</h2>
        <div class="h-0.5 w-24 bg-gradient-to-r from-transparent via-[#c89637] to-transparent mx-auto rounded mt-2"></div>
      </div>
      <div class="ci-subtitulo-ovalo px-6 py-2.5 sm:px-8 sm:py-3 max-w-2xl">
        <p class="letra-texto text-sm sm:text-base font-semibold text-[#06381c] leading-snug">
          Elige tu diseño favorito, escribe a quién invitas y compártela al instante por WhatsApp o descárgala en alta definición.
        </p>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative z-20">
      <!-- COLUMNA IZQUIERDA: FORMULARIO -->
      <div class="lg:col-span-7 bg-white/85 rounded-2xl p-5 md:p-6 border-2 border-[#c89637]/60 shadow-md space-y-4 text-left">
        <div>
          <label class="block text-xs font-black uppercase tracking-wider text-[#06381c] mb-2">1. Elige el diseño de tu tarjeta:</label>
          <div class="grid grid-cols-3 gap-2.5">${thumbsHtml}</div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <label class="block text-xs font-black uppercase tracking-wider text-[#06381c] mb-1">2. ¿A quién invitas? (Aparece en la tarjeta) *</label>
            <input type="text" id="ci-para" maxlength="48" oninput="window.renderizarCanvasInvitacion()" placeholder="Ej: Familia Mendoza / Carlos y Sra." class="w-full px-3.5 py-2.5 rounded-lg border-2 border-emerald-700/40 bg-white text-[#06381c] font-bold text-sm focus:outline-none focus:border-[#06381c]" />
          </div>

          <div>
            <label class="block text-xs font-black uppercase tracking-wider text-[#06381c] mb-1">3. De parte de (Tu nombre):</label>
            <input type="text" id="ci-departe" list="lista-miembros-njdp" maxlength="48" oninput="window.alCambiarDeParteInv(this.value)" onchange="window.alCambiarDeParteInv(this.value)" placeholder="Escribe o elige tu nombre..." class="w-full px-3.5 py-2.5 rounded-lg border border-emerald-700/35 bg-white text-[#06381c] font-semibold text-sm focus:outline-none focus:border-[#06381c]" />
            <datalist id="lista-miembros-njdp">${datalistMiembros}</datalist>
            <p class="text-[10px] text-emerald-900/75 mt-1">💡 Si eres integrante o directiva, tu cargo se pone solo.</p>
          </div>

          <div>
            <label class="block text-xs font-black uppercase tracking-wider text-[#06381c] mb-1">4. Tu personaje / cargo:</label>
            <select id="ci-personaje" onchange="window.renderizarCanvasInvitacion()" class="w-full px-3 py-2.5 rounded-lg border border-emerald-700/35 bg-white text-[#06381c] font-semibold text-sm focus:outline-none focus:border-[#06381c]">
              ${opcionesPersonaje}
            </select>
          </div>

          <div class="sm:col-span-2">
            <label class="block text-xs font-black uppercase tracking-wider text-[#06381c] mb-1">5. Tu celular (WhatsApp · Opcional)</label>
            <input type="tel" id="ci-telefono" maxlength="15" placeholder="Opcional · Ej: 987654321" class="w-full px-3.5 py-2.5 rounded-lg border border-emerald-700/35 bg-white text-[#06381c] font-semibold text-sm focus:outline-none focus:border-[#06381c]" />
            <p class="text-[10px] text-emerald-900/75 mt-1">Opcional: déjalo si deseas que te avisemos de sorteos y actividades oficiales.</p>
          </div>
        </div>

        <div class="pt-2 border-t border-[#c89637]/30">
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <label class="text-xs font-black uppercase tracking-wider text-[#06381c]">6. Mensaje festivo para WhatsApp:</label>
            <button type="button" onclick="window.cambiarMensajeAleatorioInv()" class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 cursor-pointer transition">
              🎲 Cambiar mensaje
            </button>
          </div>
          <textarea id="ci-mensaje-preview" rows="3" class="w-full p-2.5 rounded-lg border border-emerald-700/30 bg-emerald-50/40 text-xs text-[#06381c] leading-relaxed"></textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button type="button" onclick="window.descargarInvitacionHD()" class="inv-btn-dorado text-[#042613] font-black text-xs uppercase tracking-wider py-3.5 px-4 rounded-xl shadow-md hover:brightness-105 active:scale-95 transition cursor-pointer flex items-center justify-center gap-2">
            <span>⬇️</span> Descargar Imagen HD
          </button>
          <button type="button" onclick="window.compartirInvitacionWhatsApp()" class="bg-green-700 hover:bg-green-600 text-white font-black text-xs uppercase tracking-wider py-3.5 px-4 rounded-xl shadow-md active:scale-95 transition cursor-pointer flex items-center justify-center gap-2">
            <span>💬</span> Enviar por WhatsApp
          </button>
        </div>
      </div>

      <!-- COLUMNA DERECHA: VISTA PREVIA EN VIVO -->
      <div class="lg:col-span-5 flex flex-col items-center">
        <div class="w-full max-w-[340px] rounded-2xl p-2 bg-gradient-to-b from-[#d4a238] via-[#06381c] to-[#d4a238] shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
          <canvas id="canvas-invitacion" width="1080" height="1920" class="w-full h-auto rounded-xl block bg-[#042613]"></canvas>
        </div>
        <p id="ci-aviso-imagen" class="hidden mt-3 text-xs text-center bg-amber-100 text-amber-950 border border-amber-400 rounded-lg px-3 py-2 max-w-[340px]">
          ⚠️ Copia tus 3 imágenes (<code>Invitacion-Caporales.jpg</code>, <code>Invitacion-Danzantes.jpg</code>, <code>Invitacion-Capilla.jpg</code>) en <b>public/img/invitaciones/</b> para verlas aquí.
        </p>
        <p class="text-[11px] text-emerald-900/80 font-semibold mt-2 text-center">
          ✨ Vista previa en tiempo real (formato vertical ideal para WhatsApp y Estados).
        </p>
      </div>
    </div>
  `;

  pergamino.appendChild(sec);
  renderizarCanvasInvitacion();
}

// ============================================================================
// PANEL ADMIN: BASE DE SEGUIDORES QUE CREARON INVITACIONES
// ============================================================================
function inyectarTabAdminSeguidores() {
  const selector = document.getElementById('admin-selector');
  if (!selector || document.getElementById('admin-seguidores-inv')) return;

  const opt = document.createElement('option');
  opt.value = 'admin-seguidores-inv';
  opt.className = 'bg-teal-100 font-bold';
  opt.innerText = '📲 Seguidores y Plantillas (Invitaciones)';
  selector.appendChild(opt);

  const linkDirecto = window.location.origin + window.location.pathname + '#crear-invitacion';

  const tab = document.createElement('div');
  tab.id = 'admin-seguidores-inv';
  tab.className = 'admin-tab hidden space-y-4 text-left';
  tab.innerHTML = `
    <!-- CONFIGURADOR DE LAS 3 PLANTILLAS DE INVITACIÓN -->
    <div class="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-600 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h4 class="font-bold text-amber-950 text-sm uppercase">🎨 Plantillas de Invitación (3 Diseños)</h4>
        <button type="button" onclick="window.copiarTextoRapido && window.copiarTextoRapido('${linkDirecto}', this)" class="bg-emerald-800 hover:bg-emerald-700 text-white text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer">
          🔗 Copiar link directo
        </button>
      </div>
      <p class="text-[11px] text-amber-900">
        Puedes usar tus rutas locales (<code>./img/invitaciones/...</code>) o pegar enlaces directos de <b>Imgur</b>. Se actualiza en vivo.
      </p>
      <div class="space-y-2">
        <div>
          <label class="block text-[11px] font-bold text-amber-950">1. Diseño Caporales (URL o ruta):</label>
          <input type="text" id="adm-ci-url-caporales" value="${escapeHtml(disenosInvitacion[0].archivo)}" class="w-full p-1.5 border border-amber-400 rounded text-xs bg-white text-black" />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-amber-950">2. Diseño Danzantes (URL o ruta):</label>
          <input type="text" id="adm-ci-url-danzantes" value="${escapeHtml(disenosInvitacion[1].archivo)}" class="w-full p-1.5 border border-amber-400 rounded text-xs bg-white text-black" />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-amber-950">3. Diseño Capilla (URL o ruta):</label>
          <input type="text" id="adm-ci-url-capilla" value="${escapeHtml(disenosInvitacion[2].archivo)}" class="w-full p-1.5 border border-amber-400 rounded text-xs bg-white text-black" />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-amber-950">Altura del nombre en la placa: <span id="adm-ci-placay-val">${placaYPct}%</span></label>
          <input type="range" id="adm-ci-placay" min="40" max="55" step="0.1" value="${placaYPct}" oninput="document.getElementById('adm-ci-placay-val').innerText=this.value+'%'; window.previsualizarPlacaYInv(this.value)" class="w-full accent-amber-700" />
        </div>
      </div>
      <div class="flex gap-2">
        <button type="button" onclick="window.guardarDisenosInvitacionAdmin()" class="flex-1 bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs uppercase py-2 px-3 rounded shadow cursor-pointer">
          💾 Guardar Plantillas en Vivo
        </button>
        <button type="button" onclick="window.restaurarDisenosInvitacionAdmin()" class="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold text-xs uppercase py-2 px-3 rounded cursor-pointer">
          ↺ Restaurar
        </button>
      </div>
    </div>

    <div class="p-3.5 rounded-xl bg-teal-50 border-2 border-teal-700">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
        <h4 class="font-bold text-teal-950 text-sm uppercase">📲 Base de Datos de Seguidores (Invitaciones)</h4>
        <div class="flex gap-2 items-center">
          <span id="adm-seg-contador" class="text-xs font-black bg-teal-800 text-white px-2.5 py-1 rounded-full">0 números</span>
          <button type="button" onclick="window.exportarSeguidoresCSV()" class="bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow cursor-pointer">
            📥 Descargar Excel (CSV)
          </button>
        </div>
      </div>
      <p class="text-xs text-teal-900">
        Cada persona que crea una invitación deja aquí su número de celular para invitarla a sorteos, actividades y eventos de la Cofradía.
      </p>
    </div>

    <div id="lista-admin-seguidores" class="space-y-2 max-h-96 overflow-y-auto bg-gray-100 p-2.5 border rounded shadow-inner">
      <p class="text-center text-gray-500 text-sm py-4">Cargando base de seguidores...</p>
    </div>
  `;

  const contenedorTabs =
    selector.parentElement?.parentElement ||
    selector.closest('.bg-gray-200') ||
    document.getElementById('panel');
  if (contenedorTabs) contenedorTabs.appendChild(tab);
}

export function previsualizarPlacaYInv(val) {
  placaYPct = Number(val) || 47.3;
  renderizarCanvasInvitacion();
}

export async function guardarDisenosInvitacionAdmin() {
  const u1 = (document.getElementById('adm-ci-url-caporales')?.value || '').trim() || DISENOS_DEFAULT[0].archivo;
  const u2 = (document.getElementById('adm-ci-url-danzantes')?.value || '').trim() || DISENOS_DEFAULT[1].archivo;
  const u3 = (document.getElementById('adm-ci-url-capilla')?.value || '').trim() || DISENOS_DEFAULT[2].archivo;
  const py = Number(document.getElementById('adm-ci-placay')?.value) || 47.3;

  disenosInvitacion[0].archivo = u1;
  disenosInvitacion[1].archivo = u2;
  disenosInvitacion[2].archivo = u3;
  placaYPct = py;
  imagenesCache.clear();
  refrescarMiniaturasDisenos();
  renderizarCanvasInvitacion();

  try {
    if (db && auth?.currentUser) {
      await setDoc(docConfigDisenos(), {
        caporales: u1,
        danzantes: u2,
        capilla: u3,
        placaYPct: py,
        updatedAt: new Date().toISOString(),
      });
    }
    mostrarMensaje('✅ Plantillas de invitación guardadas y aplicadas en vivo.');
  } catch (e) {
    console.error(e);
    mostrarMensaje('⚠️ Aplicadas localmente, pero no se pudo guardar en Firebase.');
  }
}

export async function restaurarDisenosInvitacionAdmin() {
  disenosInvitacion = DISENOS_DEFAULT.map((d) => ({ ...d }));
  disenoActivo = disenosInvitacion[0];
  placaYPct = 47.3;
  const e1 = document.getElementById('adm-ci-url-caporales');
  const e2 = document.getElementById('adm-ci-url-danzantes');
  const e3 = document.getElementById('adm-ci-url-capilla');
  const ep = document.getElementById('adm-ci-placay');
  const epv = document.getElementById('adm-ci-placay-val');
  if (e1) e1.value = disenosInvitacion[0].archivo;
  if (e2) e2.value = disenosInvitacion[1].archivo;
  if (e3) e3.value = disenosInvitacion[2].archivo;
  if (ep) ep.value = '47.3';
  if (epv) epv.innerText = '47.3%';
  await guardarDisenosInvitacionAdmin();
}

function renderizarListaSeguidoresAdmin() {
  const caja = document.getElementById('lista-admin-seguidores');
  const badge = document.getElementById('adm-seg-contador');
  if (!caja) return;

  if (badge) badge.innerText = seguidoresLista.length + ' registrados';

  if (seguidoresLista.length === 0) {
    caja.innerHTML =
      '<p class="text-center text-gray-500 text-sm py-4">Aún nadie ha generado invitaciones desde el creador.</p>';
    return;
  }

  caja.innerHTML = seguidoresLista
    .map((item) => {
      const fechaStr = item.creadoEn
        ? new Date(item.creadoEn).toLocaleDateString('es-PE', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })
        : '';
      const telWa = (item.telefono || '').startsWith('51')
        ? item.telefono
        : '51' + (item.telefono || '');
      const nombreMostrar = item.deParte && item.deParte !== 'Sin especificar' ? item.deParte : item.para;

      return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-3 rounded-lg border border-teal-200 shadow-sm">
          <div class="min-w-0 space-y-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-bold text-sm text-[#06381c]">${escapeHtml(nombreMostrar)}</span>
              <button type="button" onclick="window.copiarTextoRapido && window.copiarTextoRapido(decodeURIComponent('${encodeURIComponent(nombreMostrar || '')}'), this)" class="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 cursor-pointer">📋 Copiar</button>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-900">${escapeHtml(item.personaje || 'Devoto')}</span>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap text-xs text-gray-600">
              <span>📱 ${escapeHtml(item.telefono)}</span>
              <button type="button" onclick="window.copiarTextoRapido && window.copiarTextoRapido(decodeURIComponent('${encodeURIComponent(item.telefono || '')}'), this)" class="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 cursor-pointer">📋 Copiar</button>
              <span class="text-gray-500">· Invitó a: <b>${escapeHtml(item.para)}</b> (${escapeHtml(item.diseno || '')})</span>
              ${fechaStr ? '<span class="text-gray-400">· ' + fechaStr + '</span>' : ''}
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <a href="https://wa.me/${telWa}" target="_blank" rel="noopener noreferrer" class="bg-green-600 hover:bg-green-500 text-white text-xs font-bold px-2.5 py-1.5 rounded shadow">💬 WhatsApp</a>
            <button type="button" onclick="window.eliminarSeguidorInv('${item.id}')" class="bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold px-2 py-1.5 rounded cursor-pointer" title="Borrar">🗑️</button>
          </div>
        </div>
      `;
    })
    .join('');
}

export function eliminarSeguidorInv(id) {
  abrirModalConfirmar('¿Deseas eliminar este registro de seguidores?', async () => {
    try {
      if (db && auth?.currentUser) {
        await deleteDoc(doc(db, 'artifacts', APP_ID, 'public', 'data', 'seguidores_invitaciones', id));
        mostrarMensaje('🗑️ Registro eliminado.');
      }
    } catch (e) {
      console.error(e);
      mostrarMensaje('❌ No se pudo eliminar.');
    }
  });
}

export function exportarSeguidoresCSV() {
  if (seguidoresLista.length === 0) {
    return mostrarMensaje('Aún no hay seguidores registrados para exportar.');
  }
  const filas = [
    ['De Parte (Usuario)', 'Celular', 'Personaje', 'Invito A', 'Diseno', 'Fecha'],
    ...seguidoresLista.map((i) => [
      '"' + (i.deParte || '').replace(/"/g, '""') + '"',
      '"' + (i.telefono || '') + '"',
      '"' + (i.personaje || '').replace(/"/g, '""') + '"',
      '"' + (i.para || '').replace(/"/g, '""') + '"',
      '"' + (i.diseno || '').replace(/"/g, '""') + '"',
      '"' + (i.creadoEn || '') + '"',
    ]),
  ];
  const csv = '\uFEFF' + filas.map((f) => f.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'seguidores-invitaciones-2027.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function suscribirSeguidoresFirebase() {
  if (!db) return;
  try {
    onSnapshot(docConfigDisenos(), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        if (d.caporales) disenosInvitacion[0].archivo = d.caporales;
        if (d.danzantes) disenosInvitacion[1].archivo = d.danzantes;
        if (d.capilla) disenosInvitacion[2].archivo = d.capilla;
        if (typeof d.placaYPct === 'number') placaYPct = d.placaYPct;

        const e1 = document.getElementById('adm-ci-url-caporales');
        const e2 = document.getElementById('adm-ci-url-danzantes');
        const e3 = document.getElementById('adm-ci-url-capilla');
        const ep = document.getElementById('adm-ci-placay');
        const epv = document.getElementById('adm-ci-placay-val');
        if (e1) e1.value = disenosInvitacion[0].archivo;
        if (e2) e2.value = disenosInvitacion[1].archivo;
        if (e3) e3.value = disenosInvitacion[2].archivo;
        if (ep) ep.value = String(placaYPct);
        if (epv) epv.innerText = placaYPct + '%';

        imagenesCache.clear();
        refrescarMiniaturasDisenos();
        renderizarCanvasInvitacion();
      }
    });

    const q = query(colSeguidores(), orderBy('creadoEn', 'desc'));
    onSnapshot(
      q,
      (snap) => {
        seguidoresLista = [];
        snap.forEach((d) => seguidoresLista.push({ id: d.id, ...d.data() }));
        renderizarListaSeguidoresAdmin();
      },
      () => {
        onSnapshot(colSeguidores(), (snap) => {
          seguidoresLista = [];
          snap.forEach((d) => seguidoresLista.push({ id: d.id, ...d.data() }));
          seguidoresLista.sort((a, b) => (b.creadoEn || '').localeCompare(a.creadoEn || ''));
          renderizarListaSeguidoresAdmin();
        });
      }
    );
  } catch (e) {
    console.warn('Listener seguidores_invitaciones en espera:', e);
  }
}

export function iniciarInvitaciones() {
  Object.assign(window, {
    renderizarCanvasInvitacion,
    alCambiarDeParteInv,
    seleccionarDisenoInvitacion,
    cambiarMensajeAleatorioInv,
    descargarInvitacionHD,
    compartirInvitacionWhatsApp,
    eliminarSeguidorInv,
    exportarSeguidoresCSV,
    previsualizarPlacaYInv,
    guardarDisenosInvitacionAdmin,
    restaurarDisenosInvitacionAdmin,
  });

  reemplazarLinkNavInvitaciones();
  inyectarSeccionCreadorInvitaciones();
  inyectarTabAdminSeguidores();
  suscribirSeguidoresFirebase();

  // Abrir automáticamente si el usuario entra con #crear-invitacion
  const abrirSiCorresponde = () => {
    const hash = (window.location.hash || '').toLowerCase();
    if (hash === '#crear-invitacion' || hash === '#invitaciones') {
      const btn = document.getElementById('btn-nav-invitaciones');
      if (typeof window.cambiarSeccion === 'function') {
        window.cambiarSeccion('crear-invitacion', btn);
      }
      setTimeout(() => renderizarCanvasInvitacion(), 180);
    }
  };
  setTimeout(abrirSiCorresponde, 220);
  window.addEventListener('hashchange', abrirSiCorresponde);
}
