import {Client,LocalAuth} from 'whatsapp-web.js';
import qrcode from 'qrcode-terminal';
let client=null,ready=false;
export async function startWhatsApp(){if(process.env.WHATSAPP_ENABLED!=='true'){console.log('[whatsapp] disabled');return;}client=new Client({authStrategy:new LocalAuth({clientId:'recolia-admin',dataPath:process.env.WHATSAPP_SESSION_PATH||'./.wwebjs_auth'}),puppeteer:{headless:true,args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage']}});client.on('qr',qr=>{console.log('[whatsapp] Scan using WhatsApp > Linked devices');qrcode.generate(qr,{small:true})});client.on('ready',()=>{ready=true;console.log('[whatsapp] ready')});client.on('auth_failure',m=>console.error('[whatsapp] auth failure',m));client.on('disconnected',()=>{ready=false;console.warn('[whatsapp] disconnected')});await client.initialize()}
async function send(number,message){if(!ready||!client||!number)return false;const digits=String(number).replace(/\\D/g,'');if(digits.length<8)return false;await client.sendMessage(digits+'@c.us',message);return true}
export async function notifyAdmin(message){return send(process.env.WHATSAPP_ADMIN_NUMBER,message)}
export async function notifyCustomer(number,message,consent){if(process.env.WHATSAPP_NOTIFY_CUSTOMERS!=='true'||!consent)return false;return send(number,message)}
export async function stopWhatsApp(){if(client){await client.destroy();ready=false}}
