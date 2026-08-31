const http = require('http');
const fs = require('fs');
const path = require('path');

// Puerto donde vivirá nuestra página web localmente
const PORT = 3000;

const server = http.createServer((req, res) => {
    // Si entran a la raíz, les mostramos el index.html
    let filePath = '.' + req.url;
    if (filePath === './') {
        filePath = './index.html';
    }

    // Identificador de tipos de archivo para que el navegador los lea correctamente
    const extname = String(path.extname(filePath)).toLowerCase();
    const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.png': 'image/png',
        '.jpg': 'image/jpg',
        '.jpeg': 'image/jpeg',
    };

    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, function(error, content) {
        if (error) {
            if(error.code == 'ENOENT'){
                // Archivo no encontrado
                res.writeHead(404);
                res.end('Error 404: Archivo no encontrado. Verifica tus carpetas.');
            }
            else {
                // Otro error del servidor
                res.writeHead(500);
                res.end('Error del servidor: '+error.code+' ..\n');
            }
        }
        else {
            // ¡Todo salió bien! Enviamos el archivo
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, () => {
    console.log(`\n=========================================`);
    console.log(`🚀 ¡SERVIDOR LOCAL ENCENDIDO CON ÉXITO!`);
    console.log(`👉 Entra a tu navegador y pega este link:`);
    console.log(`   http://localhost:${PORT}`);
    console.log(`=========================================\n`);
    console.log(`(Para apagar el servidor, presiona Ctrl + C)`);
});