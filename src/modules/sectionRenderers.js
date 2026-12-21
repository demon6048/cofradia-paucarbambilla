/**
 * Plantillas HTML dinámicas para tarjetas públicas y filas del Panel Admin.
 */
import { PLACEHOLDERS } from '../config/constants.js';

export const escapeStr = (str) =>
  (str || '').replace(/'/g, "\\'").replace(/"/g, '&quot;').replace(/\n/g, '\\n');

export function renderMayordomo(d) {
  return `<div class="marco-coton p-5 pt-6 text-center flex flex-col items-center"><img src="${d.c3 || PLACEHOLDERS.foto}" class="w-24 h-24 rounded-full border-4 border-[#d4a238] ring-2 ring-[#06381c] object-cover mb-3 shadow-lg"><h4 class="letra-titulo text-xl text-[#06381c] font-bold">${d.c1}</h4><p class="text-xs uppercase tracking-wider text-[#0b5c2f] font-bold mt-1">${d.c2}</p></div>`;
}

export function renderIntegrante(d) {
  const imgUrl = d.c3 || PLACEHOLDERS.bailante;
  return `<div class="marco-coton overflow-hidden cursor-pointer" onclick="window.abrirModalDetalle('${escapeStr(d.c1)}', '${escapeStr(d.c2)}', '${imgUrl}', '${escapeStr(d.c4)}', false)"><img src="${imgUrl}" class="w-full h-48 object-cover border-b-4 border-[#d4a238]"><div class="p-3.5 text-center"><h4 class="letra-titulo text-base text-[#06381c] font-bold">${d.c1}</h4><p class="text-xs uppercase tracking-wider text-[#0b5c2f] font-bold mt-0.5">${d.c2}</p></div></div>`;
}

export function renderActividad(d) {
  const imgHTML = d.c3
    ? `<img src="${d.c3}" class="w-full md:w-48 h-48 object-cover border-b-2 md:border-b-0 md:border-r-4 border-[#d4a238]">`
    : '';
  return `<div class="marco-coton flex flex-col md:flex-row overflow-hidden mb-4">${imgHTML}<div class="p-5 flex-grow"><div class="flex flex-wrap justify-between items-start gap-2 mb-2"><h4 class="letra-titulo text-[#06381c] font-bold text-2xl">${d.c1}</h4><span class="bg-[#9e0b40] text-[#fef08a] border border-[#d4a238] px-3 py-1 rounded text-xs font-bold tracking-wider uppercase">${d.c2} ${d.c4 ? '| ' + d.c4 : ''}</span></div><p class="letra-texto text-lg text-[#163322] text-justify leading-relaxed">${(d.c5 || '').replace(/\n/g, '<br>')}</p></div></div>`;
}

export function renderProducto(d, id) {
  const imgs = [d.c3, d.c6, d.c7].filter(Boolean).join('||');
  const imgMain = d.c3 || PLACEHOLDERS.producto;
  const prodObj = encodeURIComponent(
    JSON.stringify({ id, nombre: d.c1, precio: d.c2, img: imgMain, tel: d.c5 })
  );
  return `<div class="marco-coton overflow-hidden text-center flex flex-col h-full"><img src="${imgMain}" class="w-full h-56 object-cover border-b-4 border-[#d4a238] cursor-pointer" onclick="window.abrirModalDetalle('${escapeStr(d.c1)}', 'S/ ${d.c2}', '${imgs}', '${escapeStr(d.c4)}', true, '${prodObj}')"><div class="p-4 flex flex-col flex-grow justify-between"><div><h4 class="letra-titulo text-[#06381c] font-bold text-lg">${d.c1}</h4><p class="letra-titulo font-black text-2xl text-[#9e0b40] mt-1 mb-3">S/ ${d.c2}</p></div><button onclick="window.abrirModalDetalle('${escapeStr(d.c1)}', 'S/ ${d.c2}', '${imgs}', '${escapeStr(d.c4)}', true, '${prodObj}')" class="bg-[#06381c] text-[#ffe066] px-4 py-2.5 rounded letra-titulo text-xs tracking-wider uppercase hover:bg-[#0b5c2f] transition-colors w-full font-bold border border-[#d4a238]">Ver Detalles</button></div></div>`;
}

export function renderAdminAuspiciador(data, id) {
  const dataStr = encodeURIComponent(JSON.stringify(data));
  return `<div class="flex justify-between items-center border-b border-gray-300 pb-2 text-sm bg-white p-3 mb-2 rounded shadow-sm">
      <div class="flex items-center gap-3 overflow-hidden">
          <img src="${data.c2 || PLACEHOLDERS.auspiciador}" class="w-10 h-10 rounded-full border-2 border-[#d4a238] object-cover">
          <span class="truncate text-[#06381c] font-bold">${data.c1}</span>
      </div>
      <div class="flex gap-2 shrink-0">
          <button onclick="window.cargarParaEditar('auspiciadores', '${id}', '${dataStr}')" class="bg-blue-100 border border-blue-400 text-blue-800 px-3 py-1 rounded font-bold hover:bg-blue-200 transition">✏️ Editar</button>
          <button onclick="window.eliminarItem('auspiciadores', '${id}')" class="bg-red-100 border border-red-400 text-red-800 px-3 py-1 rounded font-bold hover:bg-red-200 transition">🗑️ Borrar</button>
      </div>
  </div>`;
}

export function renderAdminItem(col, data, id) {
  const dataStr = encodeURIComponent(JSON.stringify(data));
  return `<div class="flex justify-between items-center border-b border-gray-300 pb-2 text-sm bg-white p-3 mb-2 rounded shadow-sm">
      <span class="truncate pr-2 text-[#06381c]"><b>${data.c1}</b></span>
      <div class="flex gap-2 shrink-0">
          <button onclick="window.cargarParaEditar('${col}', '${id}', '${dataStr}')" class="bg-blue-100 border border-blue-400 text-blue-800 px-3 py-1 rounded font-bold hover:bg-blue-200 transition">✏️ Editar</button>
          <button onclick="window.eliminarItem('${col}', '${id}')" class="bg-red-100 border border-red-400 text-red-800 px-3 py-1 rounded font-bold hover:bg-red-200 transition">🗑️ Borrar</button>
      </div>
  </div>`;
}
