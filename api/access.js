const crypto=require('node:crypto');
function valid(req){try{const raw=(req.headers.cookie||'').match(/(?:^|;\s*)sw_pass=([^;]+)/)?.[1];const [exp,sig]=raw.split('.');const expected=crypto.createHmac('sha256',process.env.PASS_SECRET).update(exp).digest('hex');return Number(exp)>Date.now()&&sig.length===expected.length&&crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expected));}catch{return false;}}
module.exports=(req,res)=>{res.setHeader('Cache-Control','no-store');const paidMode=process.env.PAID_MODE==='true';res.json({paidMode,admitted:!paidMode||valid(req)});};
