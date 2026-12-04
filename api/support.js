const p=require('../lib/pass');
module.exports=async(req,res)=>{
  p.noStore(res);
  try {
    if(!p.post(req,res))return;
    if(!p.paid())return res.status(403).json({error:'Support checkout is not available.'});
    const {amountCents,requestId,accepted}=req.body||{};
    if(accepted!==true||!Number.isSafeInteger(amountCents)||amountCents<500||amountCents>10000||typeof requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(requestId))return res.status(400).json({error:'Choose CAD $5–$100 and accept the terms.'});
    const b=p.browser(req,res),base=p.origin(req);
    if(!p.expiry(await p.verified(req,b)))return res.status(403).json({error:'An active day pass is required to leave a tip.'});
    const metadata={product:'sw3-support-tip'};
    const session=await p.stripe().checkout.sessions.create({mode:'payment',payment_method_types:['card'],line_items:[{price_data:{currency:'cad',unit_amount:amountCents,product_data:{name:'Still Waters — optional service tip'}},quantity:1}],metadata,payment_intent_data:{metadata},success_url:base+'/support.html?checkout=returned',cancel_url:base+'/support.html?checkout=cancelled'},{idempotencyKey:'sw3-tip-'+p.sessionRef(b)+'-'+amountCents+'-'+requestId});
    return res.json({url:session.url});
  }catch(e){console.error('[Still Waters support] checkout failed');return res.status(503).json({error:'Support checkout unavailable. Please try again.'});}
};
