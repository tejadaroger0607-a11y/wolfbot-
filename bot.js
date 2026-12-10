const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode');
const http = require('http');
const pino = require('pino');

let qrImage = '';
let conectado = false;

const server = http.createServer((req, res) => {
  if (qrImage) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<h1 style="font-family:sans-serif;text-align:center">Escanea este QR con WhatsApp</h1><div style="display:flex;justify-content:center"><img src="${qrImage}" style="width:350px;height:350px"></div><p style="text-align:center">Se recarga solo cada 10 seg</p><script>setTimeout(()=>location.reload(), 10000)</script>`);
  } else if (conectado) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h1 style="font-family:sans-serif;text-align:center">✅ Bot conectado!</h1>');
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h1 style="font-family:sans-serif;text-align:center">Esperando QR...</h1><script>setTimeout(()=>location.reload(), 5000)</script>');
  }
});
server.listen(process.env.PORT || 3000, () => console.log('Server listo'));

async function iniciar() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info_v2');
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: ['WolfBot', 'Chrome', '1.0.0']
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      console.log('QR recibido');
      qrImage = await qrcode.toDataURL(qr);
    }
    if (connection === 'open') {
      console.log('¡Bot listo!');
      conectado = true;
      qrImage = '';
    }
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Desconectado, reconectando...', shouldReconnect);
      if (shouldReconnect) iniciar();
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const texto = m.message.conversation || m.message.extendedTextMessage?.text || '';
    if (texto.toLowerCase() === '!ping') {
      await sock.sendMessage(m.key.remoteJid, { text: '¡Pong! WolfBot activo 🐺' });
    }
  });
}
iniciar();
