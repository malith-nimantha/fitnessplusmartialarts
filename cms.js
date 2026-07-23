(() => {
  const cfg = window.FP_SUPABASE || {};
  if (!cfg.url || cfg.url.includes('YOUR_PROJECT') || !cfg.anonKey || !window.supabase) return;
  const client = window.supabase.createClient(cfg.url, cfg.anonKey);
  window.fpSupabase = client;

  const esc = (s='') => String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const money = p => `£${(Number(p||0)/100).toFixed(2)}`;

  async function loadSettings(){
    const {data} = await client.from('site_settings').select('*').eq('id',1).maybeSingle();
    if(!data) return;
    document.querySelectorAll('[data-setting="phone"]').forEach(x=>{const target=x.querySelector('strong')||x;target.textContent=data.phone;if(x.tagName==='A')x.href=`tel:${data.phone.replace(/\s/g,'')}`});
    document.querySelectorAll('[data-setting="email"]').forEach(x=>{const target=x.querySelector('strong')||x;target.textContent=data.contact_email;if(x.tagName==='A')x.href=`mailto:${data.contact_email}`});
    document.querySelectorAll('[data-setting="location"]').forEach(x=>x.textContent=data.location);
    document.querySelectorAll('form[action^="https://formsubmit.co/"]').forEach(f=>f.action=`https://formsubmit.co/${data.contact_email}`);
  }
  async function loadMedia(){
    const {data} = await client.from('media').select('*').eq('active',true).order('sort_order');
    if(!data?.length) return;
    const carousel = data.filter(x=>x.area==='carousel');
    const gallery = data.filter(x=>x.area==='gallery');
    const slides = document.querySelector('.slides');
    if(slides && carousel.length){slides.innerHTML=carousel.map((x,i)=>`<img class="slide${i===0?' active':''}" src="${esc(x.public_url)}" alt="${esc(x.alt_text||x.title)}">`).join('');const live=[...slides.querySelectorAll('.slide')];let i=0;if(!matchMedia('(prefers-reduced-motion: reduce)').matches){setInterval(()=>{live[i].classList.remove('active');i=(i+1)%live.length;live[i].classList.add('active')},4000)}}
    const grid = document.querySelector('.gallery-grid');
    if(grid && gallery.length){grid.innerHTML=gallery.map((x,i)=>`<figure class="gallery-item${i<5?' gallery-featured':''}"><img loading="lazy" src="${esc(x.public_url)}" alt="${esc(x.alt_text||x.title)}"></figure>`).join('')}
  }
  async function loadPhysio(){
    const box=document.querySelector('.physio-prices'); if(!box) return;
    const {data}=await client.from('physio_services').select('*').eq('active',true).order('sort_order');
    if(data?.length) box.innerHTML=data.map(x=>`<div><b>${esc(x.name)}</b><strong>${money(x.price_pence)}</strong><span>${x.duration_minutes?`${x.duration_minutes} minutes`:''}</span><small>${esc(x.description)}</small></div>`).join('');
  }
  async function loadProducts(){
    const grid=document.querySelector('.product-grid'); if(!grid) return;
    const [{data:products},{data:variants}]=await Promise.all([
      client.from('products').select('*').order('sort_order'),
      client.from('product_variants').select('*')
    ]);
    if(!products?.length) return;
    const existing=[...grid.querySelectorAll('.product-card')];
    existing.forEach(card=>{
      const p=products.find(x=>x.id===card.dataset.product); if(!p) return;
      card.dataset.name=p.name; card.dataset.price=(p.price_pence/100).toFixed(2);
      card.querySelector('h3').textContent=p.name;
      const ps=card.querySelectorAll('.product-info>p'); if(ps[1]) ps[1].textContent=p.description;
      const price=card.querySelector('.product-buy strong'); if(price) price.textContent=money(p.price_pence);
      const select=card.querySelector('.product-size'); const vs=variants?.filter(v=>v.product_id===p.id)||[];
      if(select&&vs.length){select.innerHTML=vs.map(v=>`<option ${(!v.is_available||v.stock_qty<1)?'disabled':''}>${esc(v.size)}${(!v.is_available||v.stock_qty<1)?' — Out of stock':''}</option>`).join('')}
      const available=p.active && vs.some(v=>v.is_available&&v.stock_qty>0);
      const btn=card.querySelector('.add-cart'); if(btn){btn.disabled=!available;btn.textContent=available?'ADD TO CART':'OUT OF STOCK'}
    })
  }
  document.addEventListener('DOMContentLoaded',()=>Promise.allSettled([loadSettings(),loadMedia(),loadPhysio(),loadProducts()]));
})();
