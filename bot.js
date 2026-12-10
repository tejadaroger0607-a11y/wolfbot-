const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const googleTTS = require('google-tts-api');

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
    }
});

client.on('qr', (qr) => {
    qrcode.generate(qr, {small: true});
    console.log('Escanea este QR bro');
});

client.on('ready', () => {
    console.log('Bot prendido!');
});

client.on('message', async (msg) => {
    if (!msg.body.startsWith('!decir ')) return;
    const texto = msg.body.replace('!decir ', '').trim();
    if (!texto) return;
    if (texto.length > 100) {
        client.sendMessage(msg.from, 'Bro, muy largo, menos de 100 letras');
        return;
    }
    console.log('Va a decir: ' + texto);
    try {
        const base64 = await googleTTS.getAudioBase64(texto, { lang: 'es', slow: false, host: 'https://translate.google.com' });
        const media = new MessageMedia('audio/mp3', base64, 'audio.mp3');
        await client.sendMessage(msg.from, media);
        console.log('Listo!');
    } catch (e) {
        console.log('Error: ' + e);
        client.sendMessage(msg.from, 'No pude decir eso bro');
    }
});

client.initialize();