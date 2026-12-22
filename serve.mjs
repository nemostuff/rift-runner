import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { execFile } from 'node:child_process';

const root = resolve('dist');

const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.glb': 'model/gltf-binary',
    '.png': 'image/png',
    '.ttf': 'font/ttf',
    '.ogg': 'audio/ogg',
    '.json': 'application/json',
};

http.createServer(async (req, res) => {
    try {
        const pathname = decodeURIComponent(
            new URL(req.url, 'http://localhost').pathname,
        );
        const p = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));

        if (!p.startsWith(root + sep)) {
            throw Error();
        }

        const bytes = await readFile(p);
        res.writeHead(200, {
            'Content-Type': types[extname(p)] || 'application/octet-stream',
        });
        res.end(bytes);
    } catch {
        res.writeHead(404);
        res.end('Not found');
    }
}).listen(8077, '127.0.0.1', () => {
    console.log('Rift Runner: http://127.0.0.1:8077');

    if (process.platform === 'win32') {
        execFile('rundll32.exe', [
            'url.dll,FileProtocolHandler',
            'http://127.0.0.1:8077',
        ]);
    }
});
