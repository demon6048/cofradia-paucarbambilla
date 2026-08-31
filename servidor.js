<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cofradía Niño Jesús de Paucarbambilla</title>
    
    <!-- FUENTES VIRREINALES -->
    <link href="https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@700;900&family=Playfair+Display:ital,wght@0,500;0,700;1,400&display=swap" rel="stylesheet">
    <!-- Tailwind CSS -->
    <script src="https://cdn.tailwindcss.com"></script>
    <!-- ARCHIVO CSS SEPARADO -->
    <link rel="stylesheet" href="./css/estilos.css">
</head>
<body class="text-gray-200 flex flex-col min-h-screen relative">

    <!-- LIENZO DE FUEGOS ARTIFICIALES -->
    <canvas id="fuegos-artificiales" class="fixed top-0 left-0 w-full h-full z-0 pointer-events-none"></canvas>

    <!-- NAVEGACIÓN -->
    <nav class="w-full flex flex-wrap justify-center gap-4 md:gap-8 p-5 bg-[#1a0f0a]/80 border-b-2 border-[#c89637] backdrop-blur-md sticky top-0 z-50 shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
        <button onclick="cambiarSeccion('inicio', this)" class="btn-nav letra-titulo tracking-widest text-sm md:text-lg uppercase transition-all duration-300 text-gray-400 hover:text-white boton-nav-activo">Inicio</button>
        <button onclick="cambiarSeccion('historia', this)" class="btn-nav letra-titulo tracking-widest text-sm md:text-lg uppercase transition-all duration-300 text-gray-400 hover:text-white">Historia</button>
        <button onclick="cambiarSeccion('mayordomia', this)" class="btn-nav letra-titulo tracking-widest text-sm md:text-lg uppercase transition-all duration-300 text-gray-400 hover:text-white">Mayordomía</button>
        <button onclick="cambiarSeccion('integrantes', this)" class="btn-nav letra-titulo tracking-widest text-sm md:text-lg uppercase transition-all duration-300 text-gray-400 hover:text-white">La Cuadrilla</button>
        <button onclick="cambiarSeccion('actividades', this)" class="btn-nav letra-titulo tracking-widest text-sm md:text-lg uppercase transition-all duration-300 text-gray-400 hover:text-white">Actividades</button>
        <button onclick="cambiarSeccion('catalogo', this)" class="btn-nav letra-titulo tracking-widest text-sm md:text-lg uppercase transition-all duration-300 text-gray-400 hover:text-white">Catálogo</button>
    </nav>

    <!-- MAIN: Ampliado a max-w-[1600px] para separar las imágenes a los costados -->
    <main class="w-full max-w-[1600px] mx-auto px-2 md:px-8 xl:px-12 py-12 flex justify-between relative z-10 flex-grow items-start">
        
        <!-- PERSONAJE IZQUIERDO: CAPORAL / NEGRITO -->
        <div class="hidden lg:flex w-[22%] xl:w-[20%] justify-start items-center sticky top-32 h-[650px] personaje-flotante">
            <div class="relative w-full h-full flex flex-col items-center justify-center">
                <!-- AQUI ESTÁ TU NUEVA IMAGEN -->
                <img src="https://i.imgur.com/PVAwPZ4.png" alt="Caporal" class="w-full max-w-[340px] object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.95)] hover:scale-105 transition-transform duration-500">
            </div>
        </div>

        <!-- CONTENEDOR CENTRAL (Pergamino y Títulos) -->
        <div class="w-full lg:w-[55%] xl:w-[50%] flex flex-col items-center min-h-[700px] px-2 md:px-0">
            <div class="text-center mb-10 aparecer flex flex-col items-center w-full">
                
                <!-- LOGO PRINCIPAL -->
                <div class="mb-4 relative group flex justify-center w-full">
                    <div class="absolute inset-0 bg-[#ffe066] blur-[60px] opacity-25 rounded-full w-56 h-56 md:w-72 md:h-72 mx-auto"></div>
                    <img src="https://i.imgur.com/3SjUrQs.png" alt="Logo Cofradía" class="relative z-10 w-48 md:w-72 drop-shadow-[0_15px_15px_rgba(0,0,0,0.9)] hover:scale-105 transition-transform duration-700">
                </div>

                <div class="bg-[#1a0f0a]/60 px-6 py-2 rounded-full border border-[#c89637]/50 mb-3 backdrop-blur-sm">
                    <h3 class="letra-titulo text-[#ffe066] tracking-[0.4em] uppercase text-xs md:text-sm">Cofradía de Negritos</h3>
                </div>
                
                <!-- TÍTULO HIPERREALISTA -->
                <h1 class="letra-titulo dorado-virreinal flex flex-col items-center justify-center w-full px-2 mb-6 text-center">
                    <span class="text-4xl md:text-5xl lg:text-[3.8rem] xl:text-[4.5rem] leading-[1.1] mb-1">Niño Jesús de</span>
                    <span class="text-2xl md:text-3xl lg:text-[2.2rem] xl:text-[2.6rem] leading-[1.1] tracking-[0.15em] mt-2">Paucarbambilla</span>
                </h1>
                
                <div class="flex items-center justify-center gap-6 w-full max-w-md">
                    <div class="h-[2px] flex-1 bg-gradient-to-r from-transparent to-[#c89637]"></div>
                    <span class="letra-texto italic text-2xl text-[#f4e8d3] font-semibold drop-shadow-md">Huánuco - Perú</span>
                    <div class="h-[2px] flex-1 bg-gradient-to-l from-transparent to-[#c89637]"></div>
                </div>
            </div>

            <!-- PERGAMINO CENTRAL -->
            <div class="fondo-pergamino w-full p-8 md:p-14 text-[#2d160a]">
                
                <!-- SECCIÓN: INICIO (Rediseñada como Hoja Vieja) -->
                <div id="inicio" class="seccion-contenido aparecer flex flex-col items-center">
                    
                    <div class="text-center mb-8 relative z-10 w-full">
                        <span class="text-5xl mb-3 block text-[#8b4513] drop-shadow-sm">☩</span>
                        <h2 class="letra-titulo text-3xl md:text-5xl text-[#3e1f0b] mb-6 font-black leading-tight drop-shadow-sm">¡Bienvenidos a<br>Niño Jesús de Paucarbambilla!</h2>
                        <div class="h-1 w-32 bg-gradient-to-r from-transparent via-[#8b4513] to-transparent mx-auto rounded"></div>
                    </div>

                    <!-- TEXTO CON MÁRGENES ANCHOS Y ESTILO LIBRO ANTIGUO -->
                    <div class="letra-texto text-lg md:text-[1.35rem] leading-loose text-justify font-medium text-[#2d160a] space-y-7 relative z-10 max-w-3xl mx-auto px-4 md:px-10">
                        
                        <p><span class="text-7xl float-left mr-5 letra-titulo text-[#8b4513] leading-[0.8] pt-2 drop-shadow-md">N</span>os alegra recibirlos en nuestro espacio oficial, creado para compartir y mantener viva nuestra historia, nuestras costumbres y el cariño que nos une alrededor de la tradicional Danza de los Negritos de Huánuco.</p>
                        
                        <p>Aquí podrán conocer más sobre nuestros orígenes, descubrir cómo nació Niño Jesús de Paucarbambilla y encontrar información sobre las personas que hacen posible esta celebración: organizadores, mayordomos, caporales, bailantes y demás integrantes que forman parte de nuestra familia.</p>
                        
                        <p>También podrán conocer nuestras actividades, presentaciones, fotografías, novedades y todos los detalles de nuestra próxima celebración los días <strong>13 (la víspera), 14, 15 y 16 de enero</strong>.</p>
                        
                        <p>Además, hemos preparado un espacio especial donde podrán encontrar nuestros productos y artículos representativos, como polos, gorras y merchandising oficial de Niño Jesús de Paucarbambilla, pensados para quienes desean llevar consigo un recuerdo y sentirse aún más cerca de nuestra tradición.</p>
                        
                        <p>Esta página nace para acercarnos a nuestra gente, a nuestros amigos y a todos aquellos que quieran conocer un poco más de lo que somos.</p>
                        
                        <div class="text-center mt-12 pt-10 border-t-2 border-[#8b4513]/20 relative">
                            <span class="absolute -top-5 left-1/2 -translate-x-1/2 text-3xl text-[#8b4513]">✦</span>
                            <p class="letra-titulo font-bold text-2xl md:text-3xl text-[#8b4513] mb-4 leading-relaxed">Sean todos bienvenidos a<br>Niño Jesús de Paucarbambilla.</p>
                            <p class="italic text-xl text-[#5c2e0e]">Tradición, unión, devoción y cultura que seguimos compartiendo generación tras generación.</p>
                        </div>
                    </div>
                </div>

                <!-- SECCIÓN: HISTORIA -->
                <div id="historia" class="seccion-contenido seccion-oculta aparecer">
                    <div class="text-center mb-8">
                        <h2 class="letra-titulo text-4xl text-[#3e1f0b] mb-4">Nuestros Orígenes</h2>
                        <div class="h-1 w-24 bg-[#8b4513] mx-auto rounded"></div>
                    </div>
                    
                    <div class="bg-white/40 p-6 md:p-8 rounded-xl border-l-[8px] border-[#8b4513] shadow-lg mb-8 relative">
                        <!-- Comillas gigantes decorativas -->
                        <span class="absolute -top-4 -left-3 text-7xl text-[#8b4513] opacity-20 letra-titulo">“</span>
                        <p class="letra-texto text-xl leading-relaxed text-justify font-semibold text-[#4a2511]">
                            <!-- Letra Capital gigante -->
                            <span class="text-6xl float-left mr-4 letra-titulo text-[#8b4513] leading-none pt-2 drop-shadow-md">T</span>
                            odo comenzó hace décadas en el corazón de Paucarbambilla. Un grupo de devotos vecinos decidió organizarse para rendir homenaje al Niño Jesús a través de la ancestral Danza de los Negritos, marcando el inicio de una tradición inquebrantable.
                        </p>
                    </div>
                    
                    <p class="letra-texto text-xl leading-relaxed text-justify font-semibold text-[#4a2511] px-2 md:px-4">
                        Hoy mantenemos viva la fe de nuestros fundadores. Bailamos con devoción, haciendo sonar nuestras campanillas para anunciar la llegada del Niño y llenando las calles de color y fervor huanuqueño.
                    </p>
                </div>

                <!-- SECCIÓN: MAYORDOMÍA -->
                <div id="mayordomia" class="seccion-contenido seccion-oculta aparecer">
                    <div class="text-center mb-8">
                        <h2 class="letra-titulo text-4xl text-[#3e1f0b] mb-4">Los Mayordomos</h2>
                        <div class="h-1 w-24 bg-[#8b4513] mx-auto rounded mb-4"></div>
                        <p class="letra-texto text-lg font-semibold text-[#5c2e0e]">Ellos son los encargados de organizar la festividad.</p>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div class="border-2 border-[#8b4513] p-6 text-center bg-white/30 rounded-lg shadow-md hover:bg-white/50 transition">
                            <h4 class="letra-titulo text-xl text-[#3e1f0b] font-bold mb-1">Familia Rivera</h4>
                            <p class="letra-texto text-sm uppercase tracking-widest text-[#8b4513] font-bold">Mayordomos Mayores</p>
                        </div>
                        <div class="border-2 border-[#8b4513] p-6 text-center bg-white/30 rounded-lg shadow-md hover:bg-white/50 transition">
                            <h4 class="letra-titulo text-xl text-[#3e1f0b] font-bold mb-1">Amigos de Uncuymaran</h4>
                            <p class="letra-texto text-sm uppercase tracking-widest text-[#8b4513] font-bold">Mayordomos Menores</p>
                        </div>
                    </div>
                </div>

                <!-- SECCIÓN: INTEGRANTES -->
                <div id="integrantes" class="seccion-contenido seccion-oculta aparecer">
                    <div class="text-center mb-8"><h2 class="letra-titulo text-4xl text-[#3e1f0b] mb-4">La Cuadrilla</h2><div class="h-1 w-24 bg-[#8b4513] mx-auto rounded"></div></div>
                    <h3 class="letra-titulo text-2xl text-[#8b4513] border-b-2 border-[#8b4513]/50 pb-2 mb-4">Caporales y Pampa Negritos</h3>
                    <p class="letra-texto text-lg font-semibold text-[#4a2511]">Sección en construcción para añadir a todos los danzantes...</p>
                </div>

                <!-- SECCIÓN: ACTIVIDADES -->
                <div id="actividades" class="seccion-contenido seccion-oculta aparecer">
                    <div class="text-center mb-8"><h2 class="letra-titulo text-4xl text-[#3e1f0b] mb-4">Actividades Pro-Fondos</h2><div class="h-1 w-24 bg-[#8b4513] mx-auto rounded mb-4"></div></div>
                    <div class="bg-red-900/10 border-l-[6px] border-red-800 p-6 mb-6 rounded-r-lg">
                        <h4 class="letra-titulo text-red-900 font-bold text-2xl mb-2">🍗 Gran Pollada Bailable</h4>
                        <p class="letra-texto text-lg font-semibold text-[#4a2511]">Lugar y fecha por confirmar.</p>
                    </div>
                </div>

                <!-- SECCIÓN: CATÁLOGO -->
                <div id="catalogo" class="seccion-contenido seccion-oculta aparecer">
                    <div class="text-center mb-8"><h2 class="letra-titulo text-4xl text-[#3e1f0b] mb-4">Catálogo de Recuerdos</h2><div class="h-1 w-24 bg-[#8b4513] mx-auto rounded mb-4"></div></div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        <div class="border-4 border-[#8b4513] rounded-xl overflow-hidden bg-white/50 p-5 text-center shadow-lg hover:shadow-xl transition">
                            <h4 class="letra-titulo text-[#3e1f0b] font-bold text-xl">Polo Oficial</h4>
                            <p class="letra-texto font-black text-2xl text-red-800 mt-2 mb-4">S/ 35.00</p>
                            <button class="bg-[#3e1f0b] text-[#f0e6d2] px-6 py-2 rounded letra-titulo text-sm hover:bg-[#c89637] hover:text-black transition-colors w-full uppercase font-bold">Ver Detalles</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- PERSONAJE DERECHO: COROCHANO -->
        <div class="hidden lg:flex w-[22%] xl:w-[20%] justify-end items-center sticky top-32 h-[650px] personaje-flotante" style="animation-delay: 2s;">
            <div class="relative w-full h-full flex flex-col items-center justify-center">
                <!-- AQUI ESTÁ TU NUEVA IMAGEN DEL COROCHANO -->
                <img src="https://i.imgur.com/p1C9CZ3.png" alt="Corochano" class="w-full max-w-[340px] object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.95)] hover:scale-105 transition-transform duration-500">
            </div>
        </div>
    </main>
    
    <footer class="w-full bg-[#0a0503] border-t-2 border-[#c89637] py-8 text-center z-50 mt-auto shadow-[0_-10px_20px_rgba(0,0,0,0.8)]">
        <p class="letra-titulo text-[#ffe066] text-base md:text-lg tracking-widest">© 2026 Cofradía Niño Jesús de Paucarbambilla.</p>
    </footer>

    <script>
        function cambiarSeccion(idSeccion, elementoBoton) {
            document.querySelectorAll('.seccion-contenido').forEach(s => s.classList.add('seccion-oculta'));
            document.getElementById(idSeccion).classList.remove('seccion-oculta');
            document.querySelectorAll('.btn-nav').forEach(b => b.classList.remove('boton-nav-activo', 'text-[#ffe066]'));
            elementoBoton.classList.add('boton-nav-activo');
        }
    </script>
    <!-- ARCHIVO JS SEPARADO -->
    <script src="./js/fuegos.js"></script>
</body>
</html>