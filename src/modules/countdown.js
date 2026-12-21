/**
 * Contador regresivo hacia la víspera (editable desde el Panel Admin).
 */
import { EVENT_TARGET_DATE } from '../config/constants.js';

let countdownInterval = null;
let targetTimestamp = new Date(EVENT_TARGET_DATE).getTime();

function renderTick() {
  const elDias = document.getElementById('cd-dias');
  const elHoras = document.getElementById('cd-horas');
  const elMin = document.getElementById('cd-minutos');
  const elSeg = document.getElementById('cd-segundos');
  if (!elDias || !elHoras || !elMin || !elSeg) return false;

  const distancia = targetTimestamp - Date.now();
  if (Number.isNaN(distancia) || distancia < 0) {
    elDias.innerText = '00';
    elHoras.innerText = '00';
    elMin.innerText = '00';
    elSeg.innerText = '00';
    return false;
  }

  const dias = Math.floor(distancia / (1000 * 60 * 60 * 24));
  const horas = Math.floor((distancia % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutos = Math.floor((distancia % (1000 * 60 * 60)) / (1000 * 60));
  const segundos = Math.floor((distancia % (1000 * 60)) / 1000);

  elDias.innerText = dias < 10 ? '0' + dias : String(dias);
  elHoras.innerText = horas < 10 ? '0' + horas : String(horas);
  elMin.innerText = minutos < 10 ? '0' + minutos : String(minutos);
  elSeg.innerText = segundos < 10 ? '0' + segundos : String(segundos);
  return true;
}

export function iniciarContador() {
  if (countdownInterval) clearInterval(countdownInterval);
  if (renderTick()) {
    countdownInterval = setInterval(() => {
      if (!renderTick()) clearInterval(countdownInterval);
    }, 1000);
  }
}

export function actualizarFechaContador(fechaISO, etiqueta) {
  const lbl = document.getElementById('cd-etiqueta');
  if (lbl && etiqueta) lbl.innerText = etiqueta;

  if (fechaISO) {
    const parsed = new Date(fechaISO).getTime();
    if (!Number.isNaN(parsed)) {
      targetTimestamp = parsed;
      iniciarContador();
    }
  }
}
