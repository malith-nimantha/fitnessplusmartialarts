const url=process.env.SUPABASE_URL;
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
const email=process.env.ADMIN_EMAIL||'fitnessplusmartialartuk@gmail.com';
const password=process.env.ADMIN_PASSWORD;
if(!url||!key||!password) throw new Error('Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and ADMIN_PASSWORD.');
const headers={apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'};
let r=await fetch(`${url}/auth/v1/admin/users`,{method:'POST',headers,body:JSON.stringify({email,password,email_confirm:true})});
let user;
if(r.ok){user=await r.json()}else{
 const txt=await r.text();
 if(!txt.includes('already')) throw new Error(txt);
 r=await fetch(`${url}/auth/v1/admin/users?per_page=1000`,{headers});
 const body=await r.json(); user=body.users.find(x=>x.email===email); if(!user) throw new Error('Existing user could not be found.');
}
r=await fetch(`${url}/rest/v1/admin_users`,{method:'POST',headers:{...headers,Prefer:'resolution=merge-duplicates'},body:JSON.stringify({user_id:user.id})});
if(!r.ok) throw new Error(await r.text());
console.log(`Administrator ready: ${email}`);
