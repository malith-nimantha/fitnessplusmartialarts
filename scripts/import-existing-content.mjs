import fs from 'node:fs/promises';
import path from 'node:path';
const url=process.env.SUPABASE_URL;
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.');
const headers={apikey:key,Authorization:`Bearer ${key}`};
const media=[
 ['carousel','carousel-new-1.jpg','Master D with World Muaythai representatives'],
 ['carousel','carousel-new-2.jpg','Fitness Plus Muay Thai competition team'],
 ['carousel','carousel-new-3.jpg','Master D coaching at a Taekwondo competition'],
 ['carousel','carousel-new-5.jpg','Fitness Plus Taekwondo students in class'],
 ['carousel','carousel-new-6.jpg','Master D coaching a Taekwondo competitor'],
 ['carousel','carousel-6.jpg','Fitness Plus competition team'],
 ['carousel','carousel-4.jpg','Taekwondo medal winners'],
 ['carousel','carousel-5.jpg','Young Taekwondo student'],
 ['carousel','carousel-7.jpg','Taekwondo class training'],
 ['gallery','carousel-new-6.jpg','Taekwondo competition coaching'],
 ['gallery','carousel-new-5.jpg','Fitness Plus Taekwondo class'],
 ['gallery','carousel-new-3.jpg','Master D coaching Taekwondo'],
 ['gallery','carousel-new-2.jpg','Fitness Plus Muay Thai competition team'],
 ['gallery','carousel-new-1.jpg','Master D with World Muaythai representatives'],
 ['gallery','carousel-6.jpg','Competition team'],
 ['gallery','carousel-4.jpg','Taekwondo medal winners'],
 ['gallery','carousel-5.jpg','Young student with breaking boards'],
 ['gallery','carousel-7.jpg','Taekwondo training'],
 ['gallery','carousel-1.jpg','Fitness Plus team'],
 ['gallery','master-d-3.jpg','Muay Thai training in Thailand']
];
for(let i=0;i<media.length;i++){
 const [area,name,title]=media[i], local=path.join('assets','images',name), objectPath=`${area}/seed-${i}-${name}`;
 const bytes=await fs.readFile(local);
 let r=await fetch(`${url}/storage/v1/object/site-media/${objectPath}`,{method:'POST',headers:{...headers,'Content-Type':name.endsWith('.png')?'image/png':'image/jpeg','x-upsert':'true'},body:bytes});
 if(!r.ok) throw new Error(`Upload failed ${name}: ${await r.text()}`);
 const publicUrl=`${url}/storage/v1/object/public/site-media/${objectPath}`;
 r=await fetch(`${url}/rest/v1/media`,{method:'POST',headers:{...headers,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify({area,title,alt_text:title,storage_path:objectPath,public_url:publicUrl,sort_order:i,active:true})});
 if(!r.ok) throw new Error(`Database insert failed: ${await r.text()}`);
 console.log(`Imported ${area}: ${name}`);
}
