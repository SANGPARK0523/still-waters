const crypto=require('node:crypto');
const p=require('./pass');
const hash=code=>crypto.createHash('sha256').update(code).digest('hex');
const normalize=code=>typeof code==='string'?code.trim().replace(/[-\s]/g,'').toLowerCase():'';
const validCode=code=>/^[a-f0-9]{40}$/.test(code);
function recoveryCode(browser,attempt){return crypto.createHmac('sha256',p.secret()).update('sw-recovery-v1:'+browser+':'+attempt).digest('hex').slice(0,40);}
function config(){const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_ORDER_SECRET;if(!url||!key||!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)||!(key.startsWith('sb_secret_')||key.startsWith('eyJ')))throw Error('Order database not configured');return {url:url.replace(/\/$/,''),key};}
async function db(query='',method='GET',body,prefer){const {url,key}=config();const headers={apikey:key,'Content-Type':'application/json'};if(!key.startsWith('sb_secret_'))headers.Authorization='Bearer '+key;if(prefer)headers.Prefer=prefer;const r=await fetch(url+'/rest/v1/sw_daypass_orders'+query,{method,headers,...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Order database request failed '+r.status);return method==='GET'?r.json():null;}
function base(s){if(s.metadata?.product!=='sw3-daypass'||s.livemode!==!p.testing()||s.mode!=='payment'||s.currency!=='cad'||s.amount_total!==100||!/^cs_[a-zA-Z0-9_]+$/.test(s.id)||!(/^[a-f0-9]{64}$/.test(s.metadata?.recovery_hash||'')))return null;return {session_id:s.id,recovery_hash:s.metadata.recovery_hash,live_mode:s.livemode,amount_cents:100,currency:'cad',created_at:new Date(s.created*1000).toISOString()};}
async function pending(s){const row=base(s);if(!row)throw Error('Invalid order');await db('?on_conflict=session_id','POST',row,'resolution=ignore-duplicates,return=minimal');}
// Record successful payment independently of return page. Refund/expiry authorization always uses Stripe directly.
function paidRow(s){const row=base(s),c=s.payment_intent?.latest_charge;if(!row||s.status!=='complete'||s.payment_status!=='paid'||!c?.paid||!c.captured||c.amount!==100||c.currency!=='cad'||!Number.isFinite(c.created)||typeof s.payment_intent?.id!=='string')return null;return {...row,payment_intent_id:s.payment_intent.id,paid_at:new Date(c.created*1000).toISOString(),expires_at:new Date(c.created*1000+p.DAY).toISOString()};}
async function record(s){const row=paidRow(s);if(!row)return false;await db('?on_conflict=session_id','POST',row,'resolution=merge-duplicates,return=minimal');return true;}
async function lookup(code){const q=new URLSearchParams({select:'session_id',recovery_hash:'eq.'+hash(code),live_mode:'eq.'+String(!p.testing()),limit:'2'});const rows=await db('?'+q);return rows.length===1?rows[0].session_id:null;}
module.exports={hash,normalize,validCode,recoveryCode,config,pending,paidRow,record,lookup};
