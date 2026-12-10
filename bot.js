const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const http = require('http');

let qrImage = '';

const server = http.createServer((req, res) => {
  if (qrImage) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<h1 style="font-family:sans-serif;text-align:center">Escanea este QR con WhatsApp</h1><div style="display:flex;justify-content:center"><img src="${qrImage}" style="width:350px;height:350px"></div><p style="text-align:center">Recarga la pagina si cambia el QR</p><script>setTimeout(()=>location.reload(), 15000)</script>`);
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h1 style="font-family:sans-serif;text-align:center">Bot conectado o esperando QR...</h1>');
  }
});
server.listen(process.env.PORT || 3000, () => console.log('Server listo'));

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--no-zygote']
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

client.on('message', async (msg) => {
  if (msg.body.toLowerCase() === 'hola') {
    msg.reply('Hola bro, soy tu bot 🤖');
  }
});

client.initialize();
