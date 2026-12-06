const p=require('../lib/pass');
const o=require('../lib/orders');
module.exports=async(req,res)=>{p.noStore(res);try{
 if(!p.post(req,res))return;if(!p.paid())return res.status(403).json({error:'Free mode'});if(req.body?.accepted!==true)return res.status(400).json({error:'Terms required'});
 const b=p.browser(req,res),base=p.origin(req);let old=await p.verified(req,b);if(p.expiry(old))return res.json({url:base+'/?pass=active'});
 o.config();if(!process.env.STRIPE_WEBHOOK_SECRET?.startsWith('whsec_'))throw Error('Webhook not configured');
 const room=p.ROOMS.includes(req.body?.room)?req.body.room:'';
 if(old?.status==='open'&&!old.metadata?.recovery_attempt){await p.stripe().checkout.sessions.expire(old.id);old=await p.fetchSession(old.id);}
 const attempt=old?.status==='open'?old.metadata.recovery_attempt:req.body?.attempt;
 if(typeof attempt!=='string'||!/^[a-f0-9-]{36}$/i.test(attempt))return res.status(400).json({error:'Invalid checkout attempt'});
 const code=o.recoveryCode(b,attempt);const metadata={product:'sw3-daypass',recovery_hash:o.hash(code),recovery_attempt:attempt};
 let session=old?.status==='open'?old:await p.stripe().checkout.sessions.create({mode:'payment',payment_method_types:['card'],line_items:[{price_data:{currency:'cad',unit_amount:100,product_data:{name:'Still Waters — 24-hour launch pass'}},quantity:1}],client_reference_id:p.sessionRef(b),metadata,payment_intent_data:{metadata:{product:'sw3-daypass'}},success_url:base+'/api/redeem?session_id={CHECKOUT_SESSION_ID}',cancel_url:base+'/?checkout=cancelled'+(room?'&space='+room:'')},{idempotencyKey:'sw309-'+p.sessionRef(b)+'-'+attempt});
 if(session.metadata?.recovery_hash!==o.hash(code)||session.status!=='open'||!session.url)throw Error('Invalid pending checkout');
 await o.pending(session); // never offer a payment URL before the recovery record exists
 p.set(res,'sw3_checkout',session.id,7*86400);p.set(res,'sw3_return',room,7*86400);
 return res.json({url:session.url,recoveryCode:code.match(/.{1,5}/g).join('-')});
 }catch(e){console.error('[Still Waters checkout] order preparation failed');return res.status(503).json({error:'Checkout unavailable'});}};
