const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, downloadMediaMessage } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode');
const http = require('http');
const pino = require('pino');
const sharp = require('sharp');
const googleTTS = require('google-tts-api');

let qrImage = '';
let conectado = false;

const server = http.createServer((req, res) => {
  if (qrImage) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`<h1 style="font-family:sans-serif;text-align:center">Escanea este QR con WhatsApp</h1><div style="display:flex;justify-content:center"><img src="${qrImage}" style="width:350px;height:350px"></div><p style="text-align:center">Se recarga solo cada 10 seg</p><script>setTimeout(()=>location.reload(), 10000)</script>`);
  } else if (conectado) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<h1 style="font-family:sans-serif;text-align:center">✅ WolfBot conectado!</h1>');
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
      if (shouldReconnect) setTimeout(() => iniciar(), 3000);
      else conectado = false;
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message || m.key.fromMe) return;
    const texto = (m.message.conversation || m.message.extendedTextMessage?.text || '').trim();
    if (!texto.startsWith('!')) return;
    const args = texto.slice(1).split(' ');
    const cmd = args[0].toLowerCase();
    const resto = args.slice(1).join(' ');
    const jid = m.key.remoteJid;
    const responder = (t) => sock.sendMessage(jid, { text: t }, { quoted: m });

    const chistes = [
      '¿Por qué los pájaros no usan Facebook? Porque ya tienen Twitter 🐦',
      '¿Qué le dice un bit a otro bit? Nos vemos en el bus 🚌',
      '¿Por qué el libro de matemáticas estaba triste? Porque tenía muchos problemas 📚',
      '¿Qué hace una abeja en el gimnasio? ¡Zum-ba! 🐝',
      '¿Cómo se llama el campeón de buceo japonés? Tokofondo 😂'
    ];
    const respuestas8 = ['Sí, de una', 'No bro, ni lo intentes', 'Puede ser...', 'Obvio que sí 🔥', 'Pregúntame mañana', '100% que sí', 'Nel, mejor no', 'Sin duda alguna'];

    if (cmd === 'ping') return responder('¡Pong! WolfBot activo 🐺⚡');
    if (cmd === 'menu' || cmd === 'help' || cmd === 'ayuda') return responder(`🐺 *WOLFBOT - MENÚ* 🐺\n\n*!ping* - Ver si estoy vivo\n*!menu* - Ver este menú\n*!info* - Info del bot\n*!hora* - Hora actual\n*!fecha* - Fecha de hoy\n*!chiste* - Te cuento un chiste\n*!dado* - Tira un dado 🎲\n*!moneda* - Cara o sello 🪙\n*!8ball* + pregunta - Bola mágica\n*!amor* + @alguien - Calcula tu amor ❤️\n*!decir* + texto - Lo digo con audio 🔊\n*!tag* - Menciona a todos (solo grupos)\n*!hola* - Te saludo\n*!sticker* - Convierte una foto en sticker (responde a una foto con !sticker)`);
    if (cmd === 'info') return responder('🐺 *WolfBot*\nCreador: Tú 👑\nVersión: 2.0\nEstado: Activo 24/7 en Render\nLibrería: Baileys');
    if (cmd === 'hora') return responder('🕐 Hora actual: ' + new Date().toLocaleTimeString('es-EC', { timeZone: 'America/Guayaquil' }));
    if (cmd === 'fecha') return responder('📅 Hoy es: ' + new Date().toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    if (cmd === 'hola') return responder('¡Hola! ¿Qué más bro? 🐺 Escribe *!menu* para ver todo lo que puedo hacer');
    if (cmd === 'chiste') return responder(chistes[Math.floor(Math.random() * chistes.length)]);
    if (cmd === 'dado') return responder('🎲 Te salió un: *' + (Math.floor(Math.random() * 6) + 1) + '*');
    if (cmd === 'moneda') return responder('🪙 Salió: *' + (Math.random() > 0.5 ? 'Cara' : 'Sello') + '*');
    if (cmd === '8ball' || cmd === 'pregunta') {
      if (!resto) return responder('Hazme una pregunta bro, ejemplo: *!8ball ¿me va a ir bien?*');
      return responder('🎱 ' + respuestas8[Math.floor(Math.random() * respuestas8.length)]);
    }
    if (cmd === 'amor') {
      const pct = Math.floor(Math.random() * 101);
      return responder(`❤️ Calculando amor...\nTu amor con ${resto || 'esa persona'} es de: *${pct}%* ${pct > 80 ? '🔥 ¡Son el uno para el otro!' : pct > 50 ? '😍 Hay química' : '😅 Mejor como amigos'}`);
    }
    if (cmd === 'decir') {
      if (!resto) return responder('Dime qué quieres que diga con audio, ejemplo: *!decir hola cracks*');
      try {
        const url = googleTTS.getAudioUrl(resto, { lang: 'es', slow: false, host: 'https://translate.google.com' });
        const resAudio = await fetch(url);
        const buffer = Buffer.from(await resAudio.arrayBuffer());
        return sock.sendMessage(jid, { audio: buffer, mimetype: 'audio/mpeg', fileName: 'wolfbot.mp3' }, { quoted: m });
      } catch (e) {
        console.log('Error audio:', e);
        return responder(resto);
      }
    }
    if (cmd === 'sticker' || cmd === 's') {
      const quoted = m.message.extendedTextMessage?.contextInfo?.quotedMessage;
      const quotedKey = quoted ? { ...m.key, id: m.message.extendedTextMessage.contextInfo.stanzaId, participant: m.message.extendedTextMessage.contextInfo.participant } : null;
      const targetMsg = quoted ? { message: quoted, key: quotedKey } : m;
      if (!targetMsg.message?.imageMessage && !quoted) return responder('Mándame una foto con el texto *!sticker* o responde a una foto con *!sticker* 🖼️');
      try {
        const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { logger: pino({ level: 'silent' }) });
        const webp = await sharp(buffer).resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp().toBuffer();
        return sock.sendMessage(jid, { sticker: webp }, { quoted: m });
      } catch (e) {
        console.log('Error sticker:', e);
        return responder('No pude hacer el sticker bro, intenta con otra foto 😅');
      }
    }
    if (cmd === 'tag') {
      try {
        const meta = await sock.groupMetadata(jid);
        const participantes = meta.participants.map(p => p.id);
        return sock.sendMessage(jid, { text: '👥 ¡Todos vengan! 🐺\n\n' + participantes.map(p => '@' + p.split('@')[0]).join(' '), mentions: participantes }, { quoted: m });
      } catch { return responder('Este comando solo funciona en grupos bro'); }
    }
  });
}
iniciar();
