/**
 * Ensambla los parciales HTML dentro del contenedor raíz #app.
 */
import preloaderHtml from './preloader.html?raw';
import navHtml from './nav.html?raw';
import heroHtml from './hero.html?raw';
import sectionsHtml from './sections.html?raw';
import adminHtml from './admin.html?raw';
import widgetsHtml from './widgets.html?raw';
import modalsHtml from './modals.html?raw';

export function mountUI() {
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  const pergaminoCompleto = sectionsHtml.replace('<!--ADMIN_PANEL_SLOT-->', adminHtml);

  appRoot.innerHTML = `
    ${preloaderHtml}
    <canvas id="fuegos-artificiales" class="fixed top-0 left-0 w-full h-full z-0 pointer-events-none"></canvas>
    ${navHtml}
    <main class="w-full max-w-[1200px] mx-auto px-2 md:px-8 xl:px-12 py-12 flex justify-center relative z-10 flex-grow items-start transition-all duration-500">
        <div class="w-full lg:w-[85%] xl:w-[80%] flex flex-col items-center min-h-[700px] px-2 md:px-0">
            ${heroHtml}
            ${pergaminoCompleto}
        </div>
    </main>
    ${widgetsHtml}
    ${modalsHtml}
  `;
}
