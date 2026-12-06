const p=require('../lib/pass');const o=require('../lib/orders');
module.exports=async(req,res)=>{p.noStore(res);try{if(!p.post(req,res))return;if(!p.paid())return res.status(403).json({error:'Pass recovery unavailable'});
 const code=o.normalize(req.body?.code);const invalid=()=>res.status(404).json({error:'No active pass found. Check your code or contact us.'});
 if(!o.validCode(code))return invalid();const id=await o.lookup(code);if(!id)return invalid();const s=await p.fetchSession(id);
 if(!s||s.metadata?.recovery_hash!==o.hash(code)||!p.expiry(s))return invalid();
 await o.record(s);const b=p.browser(req,res);p.set(res,'sw3_restored',{id:s.id,b},Math.ceil((p.expiry(s)-Date.now())/1000));return res.json({restored:true,expiresAt:p.expiry(s)});
 }catch(e){console.error('[Still Waters restore] recovery unavailable');return res.status(503).json({error:'Recovery temporarily unavailable. Please try again or contact us.'});}};
