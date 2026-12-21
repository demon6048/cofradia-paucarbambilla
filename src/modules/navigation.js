/**
 * Control de navegación entre secciones, botón activo y visibilidad del Hero.
 */
import { state } from '../config/state.js';

export function cambiarSeccion(idSeccion, btn) {
  document.querySelectorAll('.seccion-contenido').forEach((s) =>
    s.classList.add('seccion-oculta')
  );

  const destino = document.getElementById(idSeccion);
  if (destino) destino.classList.remove('seccion-oculta');

  document.querySelectorAll('.btn-nav').forEach((b) =>
    b.classList.remove('boton-nav-activo', 'text-[#ffe066]')
  );
  if (btn) {
    btn.classList.add('boton-nav-activo');
  }

  const hero = document.getElementById('hero-header');
  if (hero) {
    if (idSeccion === 'inicio') {
      hero.classList.remove('h-0', 'opacity-0', 'pointer-events-none', 'mb-0', 'overflow-hidden');
      hero.classList.add('mb-10');
    } else {
      hero.classList.add('h-0', 'opacity-0', 'pointer-events-none', 'mb-0', 'overflow-hidden');
      hero.classList.remove('mb-10');
    }
  }

  if (idSeccion === 'recorrido' && state.mapaPasacalle) {
    setTimeout(() => {
      state.mapaPasacalle.invalidateSize();
    }, 300);
  }

  if (idSeccion === 'panel' && typeof window.cambiarTabAdmin === 'function') {
    window.cambiarTabAdmin();
  }
}
