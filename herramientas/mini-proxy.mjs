// Mini forward proxy local: Chromium -> 127.0.0.1:<puerto> (sin auth)
// -> proxy de egreso del VM (con auth, leída de process.env en tiempo de
// ejecución, nunca escrita en archivo) -> internet.
// Solo CONNECT (todo lo que usan las Portadas es HTTPS). Reenvío manual en
// ambas direcciones (sin .pipe() tras el 200: el listener 'data' seguiría
// activo y duplicaría cada trozo).
//
// Unifica las dos copias idénticas salvo puerto:
//   - estres-x3/tiktok/work/mini-proxy-18098.mjs (puerto 18098)
//   - portada-animada-ronda3/work/mini-proxy.mjs (puerto 18099)
// Uso: node mini-proxy.mjs [puerto]
//   Puerto: 1er argumento, o env PORT / MINI_PROXY_PORT, o 18098.
//   El proxy de egreso se lee de env https_proxy / HTTPS_PROXY.
// Los verificadores de herramientas/verificacion/ lo levantan solos
// (cdp-driver.cjs, harness-gmf.mjs) o asumen que ya corre (los de
// Playwright, con VERIF_PROXY).
import http from 'node:http';
import net from 'node:net';

const PORT = +(process.argv[2] || process.env.PORT || process.env.MINI_PROXY_PORT || 18098);
const egress = new URL(process.env.https_proxy || process.env.HTTPS_PROXY || '');
if (!egress.host) { console.error('sin https_proxy en env'); process.exit(1); }
const auth = 'Basic ' + Buffer.from(decodeURIComponent(egress.username) + ':' + decodeURIComponent(egress.password)).toString('base64');
console.log('egreso:', egress.protocol + '//' + egress.host);

const server = http.createServer();
server.on('connect', (req, socket, head) => {
  const upstream = net.connect(egress.port || 3128, egress.hostname, () => {
    upstream.write(`CONNECT ${req.url} HTTP/1.1\r\nHost: ${req.url}\r\nProxy-Authorization: ${auth}\r\nProxy-Connection: keep-alive\r\nConnection: keep-alive\r\n\r\n`);
  });
  let settled = false;
  let buf = Buffer.alloc(0);
  const fail = () => { if (!settled) { settled = true; try { socket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n'); } catch (e) {} upstream.destroy(); } };
  upstream.on('error', fail);
  socket.on('error', () => upstream.destroy());
  socket.on('close', () => upstream.destroy());
  upstream.on('close', () => { try { socket.end(); } catch (e) {} });
  upstream.on('data', (chunk) => {
    if (settled) { socket.write(chunk); return; }
    buf = Buffer.concat([buf, chunk]);
    const end = buf.indexOf('\r\n\r\n');
    if (end === -1) return;
    const head0 = buf.slice(0, end).toString();
    const rest = buf.slice(end + 4);
    if (/^HTTP\/1\.1 200/.test(head0)) {
      settled = true;
      socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      if (head && head.length) upstream.write(head);
      if (rest.length) socket.write(rest);
    } else {
      console.error('CONNECT rechazado para', req.url, '->', head0.split('\r\n')[0]);
      fail();
    }
  });
  socket.on('data', (chunk) => { if (settled) upstream.write(chunk); });
});
server.listen(PORT, '127.0.0.1', () => console.log('mini-proxy en 127.0.0.1:' + PORT));
