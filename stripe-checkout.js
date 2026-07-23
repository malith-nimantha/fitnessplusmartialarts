document.addEventListener('DOMContentLoaded',()=>{
 const btn=document.querySelector('#stripe-checkout-button'); if(!btn)return;
 btn.addEventListener('click',async()=>{
   const cfg=window.FP_SUPABASE||{}; if(!window.fpSupabase||!cfg.url||cfg.url.includes('YOUR_PROJECT')) return alert('Stripe checkout is not configured yet.');
   const cart=JSON.parse(localStorage.getItem('fpCart')||'[]'); if(!cart.length)return alert('Your cart is empty.');
   btn.disabled=true;btn.textContent='OPENING SECURE CHECKOUT…';
   const {data,error}=await window.fpSupabase.functions.invoke('create-checkout-session',{body:{items:cart.map(x=>({id:x.id,size:x.size,qty:x.qty||1})),successUrl:new URL('checkout.html?success=1',location.href).href,cancelUrl:new URL('checkout.html?cancelled=1',location.href).href}});
   if(error||!data?.url){alert(error?.message||data?.error||'Unable to start checkout.');btn.disabled=false;btn.textContent='PAY SECURELY BY CARD';return} location.href=data.url;
 });
});
