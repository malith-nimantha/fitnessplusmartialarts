import Stripe from 'https://esm.sh/stripe@16.12.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type'};
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok',{headers:cors});
  try {
    const { items, successUrl, cancelUrl } = await req.json();
    if (!Array.isArray(items) || !items.length) throw new Error('Cart is empty.');
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const ids = [...new Set(items.map((x:any)=>x.id))];
    const {data:products,error} = await supabase.from('products').select('id,name,price_pence,active').in('id',ids);
    if (error) throw error;
    const map = new Map(products?.map((p:any)=>[p.id,p]));
    const line_items = items.map((item:any)=>{
      const p:any = map.get(item.id); if(!p || !p.active) throw new Error('A product is unavailable.');
      return {quantity:Math.max(1,Math.min(20,Number(item.qty)||1)),price_data:{currency:'gbp',unit_amount:p.price_pence,product_data:{name:p.name,description:`Size: ${item.size}`}}};
    });
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!,{apiVersion:'2024-06-20'});
    const session = await stripe.checkout.sessions.create({mode:'payment',line_items,success_url:successUrl,cancel_url:cancelUrl,billing_address_collection:'required',shipping_address_collection:{allowed_countries:['GB']}});
    return new Response(JSON.stringify({url:session.url}),{headers:{...cors,'Content-Type':'application/json'}});
  } catch(e){return new Response(JSON.stringify({error:e.message}),{status:400,headers:{...cors,'Content-Type':'application/json'}})}
});
