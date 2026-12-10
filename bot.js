const { Client, LocalAuth, version } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const http = require('http');

let qrImage = '';

const server = http.createServer((req, res) => {
  if (qrImage) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<h1 style="font-family:sans-serif;text-align:center">Escanea este QR con WhatsApp</h1><div style="display:flex;justify-content:center"><img src="${qrImage}" style="width:350px;height:350px"></div><p style="text-align:center">Se recarga solo cada 15 seg</p><script>setTimeout(()=>location.reload(), 15000)</script>`);
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h1 style="font-family:sans-serif;text-align:center">Bot conectado o esperando QR...</h1><script>setTimeout(()=>location.reload(), 10000)</script>');
  }
});
server.listen(process.env.PORT || 3000, () => console.log('Server listo'));

console.log('Iniciando cliente de WhatsApp...');

const client = new Client({
  authStrategy: new LocalAuth(),
  webVersionCache: {
    type: 'remote',
    remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.3000.1017052157-alpha.html',
  },
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-blink-features=AutomationControlled',
      '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ]
  }
});

client.on('qr', async (qr) => {
  console.log('QR recibido');
  qrImage = await qrcode.toDataURL(qr);
});

client.on('ready', () => {
  console.log('¡Bot listo!');
  qrImage = '';
});

client.on('auth_failure', (msg) => console.log('Fallo auth:', msg));
client.on('disconnected', (reason) => console.log('Desconectado:', reason));

client.initialize().catch(e => console.log('Error al iniciar:', e));
