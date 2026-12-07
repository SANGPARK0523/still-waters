const crypto=require('node:crypto');
const DAY=86400000, ROOMS=['forest','cabin','ocean','chapel','garden','night','cathedral'];
const freeRoom=()=>false;
const paid=()=>process.env.PAID_MODE==='true'&&(process.env.VERCEL_ENV==='preview'||(process.env.VERCEL_ENV==='production'&&process.env.LIVE_LAUNCH_APPROVED==='true')); 
const testing=()=>process.env.VERCEL_ENV!=='production';
function secret(){const s=process.env.PASS_SECRET;if(!s||s.length<32)throw Error('PASS_SECRET not configured');return s;}
function sign(type,v){const p=Buffer.from(JSON.stringify(v)).toString('base64url');return p+'.'+crypto.createHmac('sha256',secret()).update(type+':'+p).digest('base64url');}
function read(req,name){try{const raw=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);const [p,s,...rest]=raw.split('.');if(rest.length||!p||!s) return null;const v=JSON.parse(Buffer.from(p,'base64url').toString());const expected=sign(name,v);if(expected.length!==raw.length||!crypto.timingSafeEqual(Buffer.from(expected),Buffer.from(raw)))return null;return v;}catch{return null;}}
function set(res,name,value,age){const old=res.getHeader('Set-Cookie')||[];res.setHeader('Set-Cookie',[...([].concat(old)),`${name}=${sign(name,value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.max(0,Math.floor(age))}`]);}
function browser(req,res){let b=read(req,'sw3_browser');if(typeof b!=='string'||!/^[a-f0-9]{48}$/.test(b)){b=crypto.randomBytes(24).toString('hex');set(res,'sw3_browser',b,90*86400);}return b;}
function stripe(){
  const k=process.env.STRIPE_SECRET_KEY||'';
  const valid=testing()
    ? /^(sk|rk)_test_/.test(k)
    : /^(sk|rk)_live_/.test(k);
  if(!valid)throw Error('Wrong Stripe key for deployment');
  return require('stripe')(k);}
function origin(req){const host=String(req.headers.host||'').toLowerCase();const allowed=[process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL];if(!testing()&&process.env.SITE_URL)allowed.push(new URL(process.env.SITE_URL).host);if(!allowed.includes(host))throw Error('Invalid site host');return 'https://'+host;}
function post(req,res){if(req.method!=='POST'){res.status(405).end();return false;}if(req.headers.origin!==origin(req)){res.status(403).end();return false;}return true;}
function sessionRef(b){return crypto.createHmac('sha256',secret()).update('stripe:'+b).digest('hex');}
async function fetchSession(id){if(typeof id!=='string'||!/^cs_[a-zA-Z0-9_]+$/.test(id))return null;const s=await stripe().checkout.sessions.retrieve(id,{expand:['payment_intent.latest_charge']});return s.metadata?.product==='sw3-daypass'&&s.livemode===!testing()?s:null;}
async function verified(req,b){const id=read(req,'sw3_checkout');let original=await fetchSession(id);if(original?.client_reference_id!==sessionRef(b))original=null;if(expiry(original))return original;const restored=read(req,'sw3_restored');if(restored?.b===b){const s=await fetchSession(restored.id);if(expiry(s))return s;return original||s;}return original;}
function expiry(s){const c=s?.payment_intent?.latest_charge;const exp=(c?.created||0)*1000+DAY;return s?.status==='complete'&&s.mode==='payment'&&s.payment_status==='paid'&&s.currency==='cad'&&s.amount_total===100&&c?.paid&&c.captured&&c.amount===100&&c.currency==='cad'&&!c.refunded&&!c.amount_refunded&&!c.disputed&&exp>Date.now()?exp:0;}
function noStore(res){res.setHeader('Cache-Control','private, no-store');}
module.exports={DAY,ROOMS,freeRoom,paid,testing,secret,read,set,browser,stripe,origin,post,sessionRef,fetchSession,verified,expiry,noStore};
