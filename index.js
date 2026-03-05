// =============================================
// VERSION UPDATE
// OWNER : YUDZXML STORE 77
// NAME BOT : X7BOTZ - MD 
// VERSION : 1.1.0 BETA
// =============================================

// ==================== IMPORTS ====================
// Core Modules
require('./App/function/cleaner')
const fs = require("fs");
const path = require('path');
const os = require('os');
const readline = require('readline');
const http = require('http'); 

// NPM Modules
const pino = require("pino");
const axios = require('axios');
const chalk = require('chalk');
const qrcode = require("qrcode-terminal");
const moment = require('moment-timezone');
const _ = require('lodash');
const { Boom } = require("@hapi/boom");
const PhoneNumber = require("awesome-phonenumber");
const NodeCache = require("node-cache");
const lolcatjs = require('lolcatjs');
const FileType = require('file-type');
const yargs = require('yargs/yargs');

// Baileys Imports
const {

default: makeWASocket,
useMultiFileAuthState,
DisconnectReason,
fetchLatestBaileysVersion,
makeInMemoryStore,
jidDecode,
delay,
downloadContentFromMessage,
generateForwardMessageContent,
generateWAMessageFromContent,
makeCacheableSignalKeyStore,
proto,
prepareWAMessageMedia
} = require('baileys');

// Local Imports
const config = require('./config');
const logger = require('./App/function/logger');
const getGroupMetadata = require('./App/function/groupMetadata')

// Database
const low = require('./App/lowdb');
const { Low, JSONFile } = low;

// Custom Functions
const {
    getBuffer,
    formatSize,
    fetchJson,
    sleep,
    smsg,
    getProfileBuffer
} = require('./App/function/handler');

const {
    imageToWebp,
    videoToWebp,
    writeExifImg,
    writeExifVid
} = require('./App/function/exif');

const {
    toAudio,
    toPTT,
    toVideo
} = require('./App/function/converter');

const {
    startPrayerScheduler
} = require('./App/function/schedule');

const {
    expiredCheck
} = require('./App/function/premium');

const {
    refreshPlugins
} = require('./App/function/loadPlugins');

const autojpm = require('./App/plugins/owner/autojpm');// sesuaikan nama file
const YudzCdn = require('./App/function/uploader');
// ==================== DATABASE SETUP ====================
const dbPath = './Storage/database.json';
let db = new JSONFile(dbPath);
global.db = new Low(db);
global.DATABASE = global.db;

global.loadDatabase = async function loadDatabase() {
    if (global.db.READ) return new Promise((resolve) => setInterval(function () {
        (!global.db.READ ? (clearInterval(this), resolve(global.db.data == null ? global.loadDatabase() : global.db.data)) : null)
    }, 1 * 1000));
    if (global.db.data !== null) return;

    global.db.READ = true;
    await global.db.read();
    global.db.READ = false;

    global.db.data = {
        users: {},
        chats: {},
        database: {},
        groups: {},
        game: {},
        settings: {},
        others: {},
        sticker: {},
        ...(global.db.data || {})
    };

    global.db.chain = _.chain(global.db.data);
};

global.loadDatabase();

// ==================== ERROR HANDLING ====================
process.on('uncaughtException', console.error);

// Auto-save database every 30s
if (global.db) setInterval(async () => {
    if (global.db.data) await global.db.write()
}, 30 * 1000);

// ==================== GLOBAL HELPERS ====================
function createTmpFolder() {
    const folderName = "tmp";
    const folderPath = path.join(__dirname, folderName);
    if (!fs.existsSync(folderPath)) {
        fs.mkdirSync(folderPath);
    }
}
createTmpFolder();

const question = (text) => {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    return new Promise((resolve) => {
        rl.question(text, resolve)
    });
};

// ==================== BOT INITIALIZATION ====================
const usePairingCode = config.pairingCode;

async function startBot() {
    // Authentication & Store
    const { state, saveCreds } = await useMultiFileAuthState("App/session");
    const store = makeInMemoryStore({
       logger: pino().child({ level: "silent", stream: "store" })
    });
    const { version } = await fetchLatestBaileysVersion();
    const Yudzxml = makeWASocket({
       version,
       printQRInTerminal: !usePairingCode,
       syncFullHistory: false,
       markOnlineOnConnect: config.markOnlineOnConnect,
       connectTimeoutMs: 60_000,
       defaultQueryTimeoutMs: 60_000,
       keepAliveIntervalMs: 10_000,
       generateHighQualityLinkPreview: true,
       browser: ["Ubuntu", "Chrome", "20.0.04"],
       logger: pino({ level: "fatal" }),
       auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(
             state.keys,
             pino().child({ level: "silent", stream: "store" }))
    },
       patchMessageBeforeSending: (message) => {
          const needsPatch = message?.buttonsMessage || message?.templateMessage || message?.listMessage;
          
          if (!needsPatch) return message;
          
          return {
             viewOnceMessage: {
                message: {
                   messageContextInfo: {
                   deviceListMetadataVersion: 2,
                   deviceListMetadata: {}
               },
          ...message
        }
      }
    };
  }
});

    // ==================== PAIRING CODE ====================
    if (usePairingCode && !Yudzxml.authState.creds.registered) {
        lolcatjs.fromString(`
⣿⣿⣷⡁⢆⠈⠕⢕⢂⢕⢂⢕⢂⢔⢂⢕⢄⠂⣂⠂⠆⢂⢕⢂⢕⢂⢕⢂⢕⢂
⣿⣿⣿⡷⠊⡢⡹⣦⡑⢂⢕⢂⢕⢂⢕⢂⠕⠔⠌⠝⠛⠶⠶⢶⣦⣄⢂⢕⢂⢕
⣿⣿⠏⣠⣾⣦⡐⢌⢿⣷⣦⣅⡑⠕⠡⠐⢿⠿⣛⠟⠛⠛⠛⠛⠡⢷⡈⢂⢕⢂
⠟⣡⣾⣿⣿⣿⣿⣦⣑⠝⢿⣿⣿⣿⣿⣿⡵⢁⣤⣶⣶⣿⢿⢿⢿⡟⢻⣤⢑⢂
⣾⣿⣿⡿⢟⣛⣻⣿⣿⣿⣦⣬⣙⣻⣿⣿⣷⣿⣿⢟⢝⢕⢕⢕⢕⢽⣿⣿⣷⣔
⣿⣿⠵⠚⠉⢀⣀⣀⣈⣿⣿⣿⣿⣿⣿⣿⣿⣿⣗⢕⢕⢕⢕⢕⢕⣽⣿⣿⣿⣿
⢷⣂⣠⣴⣾⡿⡿⡻⡻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⣵⣵⣵⣷⣿⣿⣿⣿⣿⣿⡿
⢌⠻⣿⡿⡫⡪⡪⡪⡪⣺⣿⣿⣿⣿⠿⠿⢿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠃
⠣⡁⠹⡪⡪⡪⡪⣪⣾⣿⣿⣿⣿⠋⠐⢉⢍⢄⢌⠻⣿⣿⣿⣿⣿⣿⣿⣿⠏⠈
⡣⡘⢄⠙⣾⣾⣾⣿⣿⣿⣿⣿⣿⡀⢐⢕⢕⢕⢕⢕⡘⣿⣿⣿⣿⣿⣿⠏⠠⠈
⠌⢊⢂⢣⠹⣿⣿⣿⣿⣿⣿⣿⣿⣧⢐⢕⢕⢕⢕⢕⢅⣿⣿⣿⣿⣿⣿⠏⠠⠈
⠄⠁⠕⢝⡢⠈⠻⣿⣿⣿⣿⣿⣿⣿⣷⣕⣑⣑⣑⣵⣿⣿⣿⡿⢋⢔⢕⣿⠠⠈
⠨⡂⡀⢑⢕⡅⠂⠄⠉⠛⠻⠿⢿⣿⣿⣿⣿⣿⣿⣿⣿⡿⢋⢔⢕⢕⣽⣿⣿⠠⠈
⠄⠪⣂⠁⢕⠆⠄⠂⠄⠁⡀⠂⡀⠄⢈⠉⢍⢛⢛⢛⢋⢔⢕⢕⢕⣽⣿⣿⠠⠈
`);

        logger.info('MASUKAN NOMOR AKTIF ( 628XX )')
        const input = await question('> ');

        const phoneNumber = input.trim().replace(/[^0-9]/g, '');
        if (!/^628\d{7,15}$/.test(phoneNumber)) {
            logger.warning('NOMOR TIDAK VALID')
            process.exit(1);
        }
        logger.info('LOADING..')
        await sleep(3000);
        const code = await Yudzxml.requestPairingCode(phoneNumber, config.customPairing);
        logger.success(`YOUR CODE: ${chalk.yellow.bold(code)}`)
    }

    // Bind store
    store.bind(Yudzxml.ev);
    const processedMessages = new Set();

    // ==================== EVENTS ====================
    
    // 1. Message Upsert
Yudzxml.ev.on('messages.upsert', async (chatUpdate) => {
    try {
        const msgArray = chatUpdate.messages;
        if (!Array.isArray(msgArray) || msgArray.length === 0) return;

        for (let kay of msgArray) {
            if (!kay.message) continue;

            while (Object.keys(kay.message)[0] === 'ephemeralMessage') {
                kay.message = kay.message.ephemeralMessage.message;
            }

            const isStatus = kay.key.remoteJid === 'status@broadcast';

            if (config.autoswview && isStatus) {
                await Yudzxml.readMessages([kay.key]);
                continue;
            }

            if (config.autoRead && !isStatus) {
                await Yudzxml.readMessages([kay.key]);
            }

            if (
                !Yudzxml.public &&
                !kay.key.fromMe &&
                chatUpdate.type === 'notify' &&
                !isStatus
            ) {
                continue;
            }

            const messageId = kay.key?.id;
            if (!messageId) continue;
            if (processedMessages.has(messageId)) continue;

            processedMessages.add(messageId);
            setTimeout(() => processedMessages.delete(messageId), 60_000);

            const m = await smsg(Yudzxml, kay, store);
            require('./Yudzxml')(Yudzxml, m, chatUpdate, store);
        }
    } catch (err) {
        console.error('Error in message handler:', err);
    }
});

// 2. Group Participants Update (Welcome/Left)
const groupCache = new NodeCache({
    stdTTL: 300,
    checkperiod: 120,
    useClones: false
});

Yudzxml.ev.on("group-participants.update", async (anu) => {
    try {
        if (!anu?.id || !anu?.participants || !Array.isArray(anu.participants)) {
            return logger.warning("DATA PESERTA TIDAK VALID");
        }

        const { id, action, participants } = anu;

        const isAdd = action === "add";
        const isRemove = action === "remove";
        // Hanya proses add dan remove untuk welcome/goodbye
        if (!isAdd && !isRemove) return;

        let metadata;
        try {
            metadata = await getGroupMetadata(Yudzxml, id, { force: true });
        } catch (err) {
            logger.warning(`Gagal mengambil metadata grup ${id}: ${err.message}`);
            // Fallback metadata jika gagal
            metadata = {
                id,
                subject: "Grup yang Tidak Diketahui",
                desc: "Tidak ada deskripsi",
                participants: [],
                size: 0
            };
        }

        const dbPath = isAdd ? "./Storage/welcome.json" : "./Storage/left.json";
        let dbData = {};

        try {
            if (fs.existsSync(dbPath)) {
                dbData = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
            }
        } catch (err) {
            logger.error("Gagal membaca database: " + err.message);
        }

        const groupSettings = dbData[id];
        if (!groupSettings || groupSettings.status !== "on") return;

        // ---------- GROUP PHOTO CACHE ----------
        const groupPicKey = `pic_${id}`;
        let ppGroup = groupCache.get(groupPicKey);

        if (!ppGroup) {
            try {
                const Buffer = await getProfileBuffer(Yudzxml, id);
                ppGroup = await YudzCdn(Buffer, 'permanent')
            } catch {
                ppGroup = "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_960_720.png";
            }
            groupCache.set(groupPicKey, ppGroup);
        }

        // ---------- LOOP PARTICIPANTS ----------
        for (let participant of participants) {
            let jid = (typeof participant === "object" && participant.id)
                ? participant.id
                : participant;

            // ---------- USER PHOTO CACHE ----------
            const userPicKey = `userpic_${jid}`;
            let ppUser = groupCache.get(userPicKey);

            if (!ppUser) {
                try {
                    const Buffer = await getProfileBuffer(Yudzxml, jid);
                    ppUser = await YudzCdn(Buffer, 'permanent')
                } catch {
                    ppUser = "https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_960_720.png";
                }
                groupCache.set(userPicKey, ppUser);
            }

            // ---------- USER NAME ----------
            let pushname_ = "";
            try {
                const name = await Yudzxml.getName(jid);
                pushname_ = name || ("@" + jid.split("@")[0]);
            } catch {
                pushname_ = "@" + jid.split("@")[0];
            }

            // ---------- TEXT TEMPLATE ----------
            let finalText = groupSettings.text || "";
            finalText = finalText
                .replace(/@NAME/gi, pushname_)
                .replace(/@GROUP/gi, metadata.subject || "Grup ini")
                .replace(/@DESC/gi, metadata.desc || "-");

            const mentions = [jid];

            try {
                const type = groupSettings.typeWelcome;

                // Tipe 8: Gambar URL Kustom
                if (type === 8 && groupSettings.imageUrl) {
                    await Yudzxml.sendMessage(id, {
                        image: { url: groupSettings.imageUrl },
                        caption: finalText,
                        mentions
                    });
                    continue;
                }

                // Tipe 3: Hanya Teks
                if (type === 3) {
                    await Yudzxml.sendMessage(id, { text: finalText, mentions });
                    continue;
                }

                // Mapping Tipe Internal ke Versi API
                // 1->v1, 2->v2, 4->v3, 5->v4, 6->v1(goodbye), 7->v2(goodbye)
                const apiMap = { 1: "1", 2: "2", 4: "3", 5: "4", 6: "1", 7: "2" };
                const apiVersion = apiMap[type];

                if (apiVersion) {
                    const mode = isAdd ? "welcome" : "goodbye";
                    const memberCount = metadata.size || metadata.participants?.length || 0;
                    
                    // Mengambil background dari config atau fallback
                    const bgImage = config.thumbnail.welcome || "https://i.pinimg.com/736x/17/24/5c/17245c905d49cdeb60985d383a0dd7c1.jpg";

                    // Generate Gambar Canvas
                    const imageBuffer = await generateExternalCanvas(
                        apiVersion,
                        mode,
                        pushname_,
                        metadata.subject || "Grup",
                        ppGroup,
                        memberCount,
                        ppUser,
                        bgImage,
                        finalText, // Description untuk V3
                        config.apikey.key
                    );

                    if (imageBuffer) {
                        await Yudzxml.sendMessage(id, {
                            image: imageBuffer,
                            caption: finalText,
                            mentions
                        });
                    } else {
                        // Fallback jika API gagal
                        await Yudzxml.sendMessage(id, { text: finalText, mentions });
                    }
                } else {
                    await Yudzxml.sendMessage(id, { text: finalText, mentions });
                }

            } catch (err) {
                logger.error("GAGAL MENGIRIM PESAN GROUP: " + (err.message || err));
            }
        }

    } catch (err) {
        logger.error("FATAL ERROR GROUP EVENT: " + (err.message || err));
    }
});

/**
 * Fungsi Generate Canvas API
 * Menyesuaikan parameter berdasarkan Versi API (v1 - v4)
 */
async function generateExternalCanvas(apiVersion, mode, username, guildName, guildIcon, memberCount, avatar, background, description, apiKey) {
    try {
        const base = config.apikey.endpoint;
        const endpointPath = `/api/canvas/${mode}v${apiVersion}`;
        
        const params = new URLSearchParams();
        
        // Parameter Umum (Semua versi membutuhkan ini berdasarkan list Anda)
        params.append("avatar", avatar);
        params.append("background", background);
        params.append("apikey", apiKey);

        // Logika Parameter Spesifik per Versi
        if (apiVersion === "1") {
            // /api/canvas/welcomev1?username=&guildName=&guildIcon=&memberCount=&avatar=&background=&apikey=
            params.append("username", username);
            params.append("guildName", guildName);
            params.append("guildIcon", guildIcon);
            params.append("memberCount", memberCount);
            
        } else if (apiVersion === "2") {
            // /api/canvas/welcomev2?username=&guildName=&memberCount=&avatar=&background=&apikey=
            // (Tidak ada guildIcon)
            params.append("username", username);
            params.append("guildName", guildName);
            params.append("memberCount", memberCount);

        } else if (apiVersion === "3") {
            // /api/canvas/welcomev3?avatar=&background=&description=&apikey=
            // (Hanya butuh description, username/groupname biasanya digambar statis atau kosong)
            params.append("description", description || mode);

        } else if (apiVersion === "4") {
            // /api/canvas/welcomev4?username=&guildName=&memberCount=&avatar=&background=&apikey=
            // (Sama seperti v2, tidak ada guildIcon)
            params.append("username", username);
            params.append("guildName", guildName);
            params.append("memberCount", memberCount);
        }

        const url = `${base}${endpointPath}?${params.toString()}`;
        
        const response = await axios.get(url, { responseType: "arraybuffer", timeout: 30000 });
        
        if (!response.data || response.data.byteLength === 0) throw new Error("Empty API response");
        return Buffer.from(response.data, "binary");
    } catch (err) {
        logger.error(`Canvas API Error v${apiVersion}: ${err.message}`);
        return null;
    }
}

    // 3. Call Handler (Anti Call)
    Yudzxml.ev.on('call', async (celled) => {
        let botNumber = await Yudzxml.decodeJid(Yudzxml.user.id);
        if (!config.anticall) return;

        for (let kopel of celled) {
            if (kopel.isGroup) continue;
            if (kopel.status !== "offer") continue;

            try {
                await Yudzxml.sendTextWithMentions(
                    kopel.from,
                    `*${Yudzxml.user.name}* tidak bisa menerima panggilan ${kopel.isVideo ? `video` : `suara`}. Maaf @${kopel.from.split('@')[0]} kamu akan diblokir. Silahkan hubungi Owner untuk membuka blok!`
                );
                
                // Send Contact
                let kontakowner = config.superowner;
                let list = [];
                let ownerName = await Yudzxml.getName(kontakowner + '@s.whatsapp.net');
                
                list.push({
                    displayName: ownerName,
                    vcard: `BEGIN:VCARD\nVERSION:3.0\nN:${ownerName}\nFN:${ownerName}\nitem1.TEL;waid=${kontakowner}:${kontakowner}\nitem1.X-ABLabel:Ponsel\nitem2.EMAIL;type=INTERNET:${config.email}\nitem2.X-ABLabel:Email\nitem3.URL:https://t.me/Yudzxyz\nitem3.X-ABLabel:Grup WangSaff\nitem4.ADR:;;;;${config.region};;;\nitem4.X-ABLabel:Region\nEND:VCARD`
                });
                
                await Yudzxml.sendMessage(kopel.from, {
                    contacts: { displayName: list[0].displayName, contacts: [list[0]] }
                });

                await sleep(5000);
                await Yudzxml.updateBlockStatus(kopel.from, "block");
            } catch (err) {
                logger.error("ERROR HANDLING CALL: " + (err.message || err));
            }
        }
    });

    // 4. Contacts Update
    Yudzxml.ev.on("contacts.update", (update) => {
        for (let contact of update) {
            let id = Yudzxml.decodeJid(contact.id);
            if (store && store.contacts) {
                store.contacts[id] = { id, name: contact.notify };
            }
        }
    });

    // 5. Connection Update
    Yudzxml.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (!usePairingCode && qr) {
            console.log(chalk.yellow.bold("\nScan QR berikut untuk login:\n"));
            qrcode.generate(qr, { small: true });
        }

        if (connection === 'close') {
            const reason = new Boom(lastDisconnect?.error)?.output.statusCode;
            const shouldReconnect =
                reason !== DisconnectReason.loggedOut &&
                reason !== DisconnectReason.badSession;

            if (reason === DisconnectReason.badSession) logger.error('BAD SESSION FILE, HAPUS FOLDER STORAGE/SESSION LALU JALANKAN ULANG');
            else if (reason === DisconnectReason.connectionClosed) logger.error('CONNECTION CLOSED, RECONNECTING...');
            else if (reason === DisconnectReason.connectionLost) logger.error('CONNECTION LOST, RECONNECTING...');
            else if (reason === DisconnectReason.connectionReplaced) logger.error('CONNECTION REPLACED, SESSION LAIN AKTIF. RESTART BOT.');
            else if (reason === DisconnectReason.loggedOut) logger.error('PERANGKAT LOGOUT, HAPUS STORAGE/SESSION LALU PAIRING ULANG');
            else if (reason === DisconnectReason.restartRequired) logger.warning('RESTART REQUIRED...');
            else if (reason === DisconnectReason.timedOut) logger.warning('CONNECTION TIMEOUT, RECONNECTING...');
            else logger.error(`UNKNOWN DISCONNECT REASON: ${reason} | ${connection}`.toUpperCase());

            if (shouldReconnect) startBot();
            else process.exit(1);
        }

        if (connection === 'open') {
            const now = moment().tz('Asia/Jakarta');
            const timeWIB = now.locale('id').format('HH:mm:ss [WIB]');

            const cpus = os.cpus();
            const totalMem = os.totalmem();
            const freeMem = os.freemem();
            const usedMem = totalMem - freeMem;
            
            const uptime = os.uptime();
            const uptimeDays = Math.floor(uptime / 86400);
            const uptimeHours = Math.floor((uptime % 86400) / 3600);
            const uptimeMinutes = Math.floor((uptime % 3600) / 60);
            const uptimeSecs = Math.floor(uptime % 60);

            const infoText = `
────────────『 INFORMATION 』────────────
    » Time        : ${timeWIB}
    » User ID     : ${Yudzxml.user?.id || 'Unknown'}
    » Name        : ${Yudzxml.user?.name || 'Unknown'}
    » Platform    : ${os.platform()}
    » Architecture: ${os.arch()}
    » CPU Cores   : ${cpus.length}
    » CPU Model   : ${cpus[0]?.model || 'Unknown'}
    » RAM Usage   : ${formatSize(usedMem)} / ${formatSize(totalMem)}
    » Uptime      : ${uptimeDays}d ${uptimeHours}h ${uptimeMinutes}m ${uptimeSecs}s
─────────────────────────────────────────
            `;

            lolcatjs.fromString(infoText);
            logger.success(`BOT CONNECTED`);

            // Initialize Systems
            refreshPlugins();
            startPrayerScheduler(Yudzxml, { log: false
            });
            expiredCheck(Yudzxml);
           
            // setelah Yudzxml siap
            autojpm.startAutoJpm({
            Yudzxml,
            proto,
            generateWAMessageFromContent,
            prepareWAMessageMedia,
            config
            })
     
            // Check restart info
            const restartInfoPath = path.join(__dirname, './restart_info.json');
            if (fs.existsSync(restartInfoPath)) {
                const { chatId } = JSON.parse(fs.readFileSync(restartInfoPath, 'utf-8'));
                if (chatId) {
                    await Yudzxml.sendMessage(chatId, { text: '_✅ BOT BERHASIL DIRESTART_' });
                }
                fs.unlinkSync(restartInfoPath);
            }
        }
    });

    Yudzxml.ev.on("creds.update", saveCreds);

    
    Yudzxml.decodeJid = (jid) => {
        if (!jid) return jid;
        if (/:\d+@/gi.test(jid)) {
            let decode = jidDecode(jid) || {};
            return (decode.user && decode.server && decode.user + "@" + decode.server) || jid;
        }
        return jid;
    };

    Yudzxml.getName = (jid, withoutContact = false) => {
        id = Yudzxml.decodeJid(jid);
        withoutContact = Yudzxml.withoutContact || withoutContact;
        let v;

        if (id.endsWith("@g.us")) {
            return new Promise(async (resolve) => {
                v = store.contacts[id] || {};
                if (!(v.name || v.subject)) v = Yudzxml.groupMetadata(id) || {};
                resolve(v.name || v.subject || PhoneNumber("+" + id.replace("@s.whatsapp.net", "")).getNumber("international"));
            });
        } else {
            v = id === "0@s.whatsapp.net"
                ? { id, name: "WhatsApp" }
                : id === Yudzxml.decodeJid(Yudzxml.user.id)
                    ? Yudzxml.user
                    : store.contacts[id] || {};
        }
        return (withoutContact ? "" : v.name) || v.subject || v.verifiedName || PhoneNumber("+" + jid.replace("@s.whatsapp.net", "")).getNumber("international");
    };

    Yudzxml.public = config.public;
    Yudzxml.serializeM = (m) => smsg(Yudzxml, m, store);
    
    Yudzxml.restartBot = async (chatId) => {
        logger.info("RESTART BOT");
        fs.writeFileSync(
            path.join(__dirname, './restart_info.json'),
            JSON.stringify({ chatId, time: Date.now() }, null, 2)
        );

        if (global.db?.data) await global.db.write();

        process.on('exit', () => {
            require('child_process').spawn(process.argv[0], process.argv.slice(1), {
                cwd: process.cwd(),
                detached: true,
                stdio: 'inherit'
            });
        });
        process.exit(0);
    };

    Yudzxml.copyNForward = async (jid, message, forceForward = false, options = {}) => {
        let vtype;
        if (options.readViewOnce) {
            message.message = message.message && message.message.ephemeralMessage && message.message.ephemeralMessage.message ? message.message.ephemeralMessage.message : (message.message || undefined);
            vtype = Object.keys(message.message.viewOnceMessage.message)[0];
            delete (message.message && message.message.ignore ? message.message.ignore : (message.message || undefined));
            delete message.message.viewOnceMessage.message[vtype].viewOnce;
            message.message = { ...message.message.viewOnceMessage.message };
        }
        let mtype = Object.keys(message.message)[0];
        let content = await generateForwardMessageContent(message, forceForward);
        let ctype = Object.keys(content)[0];
        let context = {};
        if (mtype != "conversation") context = message.message[mtype].contextInfo;
        content[ctype].contextInfo = { ...context, ...content[ctype].contextInfo };
        const waMessage = await generateWAMessageFromContent(jid, content, options ? {
            ...content[ctype],
            ...options,
            ...(options.contextInfo ? {
                contextInfo: {
                    ...content[ctype].contextInfo,
                    ...options.contextInfo
                }
            } : {})
        } : {});
        await Yudzxml.relayMessage(jid, waMessage.message, { messageId: waMessage.key.id });
        return waMessage;
    };

    Yudzxml.getFile = async (PATH, returnAsFilename) => {
        let res, filename;
        const data = Buffer.isBuffer(PATH)
            ? PATH
            : /^data:.*?\/.*?;base64,/i.test(PATH)
                ? Buffer.from(PATH.split`,`[1], 'base64')
                : /^https?:\/\//.test(PATH)
                    ? await (res = await fetch(PATH)).buffer()
                    : fs.existsSync(PATH)
                        ? (filename = PATH, fs.readFileSync(PATH))
                        : typeof PATH === 'string'
                            ? PATH
                            : Buffer.alloc(0);

        if (!Buffer.isBuffer(data)) throw new TypeError('Result is not a buffer');

        const type = await FileType.fromBuffer(data) || { mime: 'application/octet-stream', ext: '.bin' };

        if (data && returnAsFilename && !filename) {
            filename = path.join(__dirname, './tmp/' + new Date * 1 + '.' + type.ext);
            await fs.promises.writeFile(filename, data);
        }

        return {
            res,
            filename,
            ...type,
            data,
            deleteFile() {
                return filename && fs.promises.unlink(filename);
            }
        };
    };

    Yudzxml.downloadMediaMessage = async (message) => {
        let mime = (message.msg || message).mimetype || '';
        let messageType = message.mtype ? message.mtype.replace(/Message/gi, '') : mime.split('/')[0];
        const stream = await downloadContentFromMessage(message, messageType);
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        return buffer;
    };

    Yudzxml.sendFile = async (jid, path, filename = '', caption = '', quoted, ptt = false, options = {}) => {
        let type = await Yudzxml.getFile(path, true);
        let { res, data: file, filename: pathFile } = type;

        if (res && res.status !== 200 || file.length <= 65536) {
            try {
                throw { json: JSON.parse(file.toString()) };
            } catch (e) {
                if (e.json) throw e.json;
            }
        }

        let opt = { filename };
        if (quoted) opt.quoted = quoted;
        if (!type) options.asDocument = true;

        let mtype = '', mimetype = type.mime, convert;

        if (/webp/.test(type.mime) || (/image/.test(type.mime) && options.asSticker)) {
            mtype = 'sticker';
        } else if (/image/.test(type.mime) || (/webp/.test(type.mime) && options.asImage)) {
            mtype = 'image';
        } else if (/video/.test(type.mime)) {
            mtype = 'video';
        } else if (/audio/.test(type.mime)) {
            convert = await (ptt ? toPTT : toAudio)(file, type.ext);
            file = convert.data;
            pathFile = convert.filename;
            mtype = 'audio';
            mimetype = 'audio/ogg; codecs=opus';
        } else {
            mtype = 'document';
        }

        if (options.asDocument) mtype = 'document';

        let message = { ...options, caption, ptt, [mtype]: { url: pathFile }, mimetype };
        let m;
        try {
            m = await Yudzxml.sendMessage(jid, message, { ...opt, ...options });
        } catch (e) {
            console.error(e);
            m = null;
        } finally {
            if (!m) m = await Yudzxml.sendMessage(jid, { ...message, [mtype]: file }, { ...opt, ...options });
            return m;
        }
    };

    Yudzxml.sendTextWithMentions = async (jid, text, quoted, options = {}) => {
        Yudzxml.sendMessage(jid, {
            text: text,
            contextInfo: {
                mentionedJid: [...text.matchAll(/@(\d{0,16})/g)].map(v => v[1] + '@s.whatsapp.net')
            },
            ...options
        }, { quoted });
    };

    Yudzxml.sendVideoAsSticker = async (jid, path, quoted, options = {}) => {
        let buff = Buffer.isBuffer(path)
            ? path
            : /^data:.*?\/.*?;base64,/i.test(path)
                ? Buffer.from(path.split`,`[1], 'base64')
                : /^https?:\/\//.test(path)
                    ? await (await getBuffer(path))
                    : fs.existsSync(path)
                        ? fs.readFileSync(path)
                        : Buffer.alloc(0);
        let buffer;
        if (options && (options.packname || options.author)) {
            buffer = await writeExifVid(buff, options);
        } else {
            buffer = await videoToWebp(buff);
        }
        await Yudzxml.sendMessage(jid, { sticker: { url: buffer }, ...options }, { quoted });
        return buffer;
    };

    Yudzxml.downloadAndSaveMediaMessage = async (message, filename, attachExtension = true) => {
        try {
            let quoted = message.msg ? message.msg : message;
            let mime = (message.msg || message).mimetype || '';
            let messageType = message.mtype ? message.mtype.replace(/Message/gi, '') : mime.split('/')[0];
            const stream = await downloadContentFromMessage(quoted, messageType);
            let buffer = Buffer.from([]);
            for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

            let extension = '';
            if (attachExtension) {
                let type = await FileType.fromBuffer(buffer);
                if (type && type.ext) extension = type.ext;
                else {
                    extension = mime.split('/')[1] || 'bin';
                    const mimeMap = {
                        'text/javascript': 'js', 'application/javascript': 'js',
                        'application/x-sh': 'sh', 'text/x-sh': 'sh',
                        'application/x-msdownload': 'exe', 'application/x-msdos-program': 'exe',
                        'text/html': 'html', 'application/json': 'json', 'text/xml': 'xml',
                        'application/xml': 'xml', 'text/plain': 'txt', 'application/pdf': 'pdf',
                        'application/zip': 'zip', 'application/x-rar-compressed': 'rar',
                        'application/x-tar': 'tar', 'application/x-7z-compressed': '7z'
                    };
                    if (mimeMap[mime]) extension = mimeMap[mime];
                }
            }

            let trueFileName = attachExtension ? (filename + '.' + extension) : filename;
            let savePath = path.join(__dirname, 'tmp', trueFileName);
            if (!fs.existsSync(path.join(__dirname, 'tmp'))) fs.mkdirSync(path.join(__dirname, 'tmp'), { recursive: true });
            
            await fs.writeFileSync(savePath, buffer);
            return savePath;
        } catch (error) {
            console.error('Error saat download/save media:', error);
            throw error;
        }
    };

    Yudzxml.sendImageAsSticker = async (jid, path, quoted, options = {}) => {
        let buff = Buffer.isBuffer(path)
            ? path
            : /^data:.*?\/.*?;base64,/i.test(path)
                ? Buffer.from(path.split`,`[1], 'base64')
                : /^https?:\/\//.test(path)
                    ? await (await getBuffer(path))
                    : fs.existsSync(path)
                        ? fs.readFileSync(path)
                        : Buffer.alloc(0);
        let buffer;
        if (options && (options.packname || options.author)) {
            buffer = await writeExifImg(buff, options);
        } else {
            buffer = await imageToWebp(buff);
        }
        await Yudzxml.sendMessage(jid, { sticker: { url: buffer }, ...options }, { quoted });
        return buffer;
    };

    Yudzxml.sendImage = async (e, t, a = "", s = "", f) => {
        let r = Buffer.isBuffer(t)
            ? t
            : /^data:.*?\/.*?;base64,/i.test(t)
                ? Buffer.from(t.split`,`[1], "base64")
                : /^https?:\/\//.test(t)
                    ? await getBuffer(t)
                    : fs.existsSync(t)
                        ? fs.readFileSync(t)
                        : Buffer.alloc(0);
        return await Yudzxml.sendMessage(e, { image: r, caption: a, ...f }, { quoted: s });
    };

    Yudzxml.sendText = (jid, text, quoted = '', options) => Yudzxml.sendMessage(jid, { text: text, ...options }, { quoted });
    
    return Yudzxml;
}

// ==================== START BOT & WATCHER ====================
startBot();

let file = require.resolve(__filename);
let restarting = false;
fs.watch(file, (event) => {
    if (event !== 'change') return;
    if (restarting) return;
    restarting = true;
    logger.info('UPDATE FILE INDEX');
    setTimeout(() => process.exit(0), 300);
});