const SW_URL='https://mjbmbxgqbqjrbdjusnvc.supabase.co';
const SW_KEY='sb_publishable_oOjxjBBDTo4bbAriNL8_4Q_gbaXMpRm';
const SW_OWNER='b15aa8ef-a79a-4016-8b7c-d6986e9e38ba';
const sw=window.supabase?.createClient(SW_URL,SW_KEY);
const swTable='still_waters_spaces';
const swBucket='still-waters-media';
const swTopic='still-waters-presence-v2';
function swPeers(ch){return Object.values(ch.presenceState()).flat().filter(x=>typeof x.room==='string'&&['light','candle','star'].includes(x.avatar));}

// Separate anonymous presence transport; never publish administrator identity.
const swLive=window.supabase?.createClient(SW_URL,SW_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'sw-live-only'}});
function swEntries(ch){return Object.entries(ch.presenceState()).flatMap(([key,items])=>items.filter(x=>typeof x.room==='string'&&['light','candle','star'].includes(x.avatar)).map((x,i)=>({room:x.room,avatar:x.avatar,key:key+':'+(x.presence_ref||i)})));}
