{
const BASE=(document.currentScript&&document.currentScript.src||'').replace(/assets\/app\.js.*$/,'');
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const WA='972508277721';
const src=p=>{const u=p&&p.url||'';return /^(https:\/\/|data:image\/|blob:)/.test(u)?esc(u):''};
const isVid=p=>p&&p.type==='video';
const media=(p,alt,lazy)=>isVid(p)?`<video src="${src(p)}#t=0.1" controls playsinline preload="metadata" aria-label="${alt}"></video>`:`<img src="${src(p)}" alt="${alt}"${lazy?' loading="lazy"':''}>`;
const MAXV=50*1024*1024;
const money=n=>n?new Intl.NumberFormat('he-IL').format(n)+' ₪':'מחיר בפנייה';
const num=v=>{const n=parseFloat(String(v||'').replace(/[^\d.]/g,''));return isFinite(n)?n:0};
const waLink=l=>'https://wa.me/'+WA+'?text='+encodeURIComponent('שלום, אני מתעניין/ת בדירה: '+(l.title||'')+' – '+(l.city||''));
const noPic='<div class="ph"><svg width="64" height="64" viewBox="0 0 34 34" aria-hidden="true"><path d="M4 16 17 5l13 11v14H4z" fill="currentColor" opacity=".35"/></svg></div>';
const CFG=window.OSHER_CONFIG||{};
const CATS=['דירה','וילה / בית פרטי','דירת גן / קרקע','מגרש / שטח','משק / נחלה','עסק / מסחרי / תעשייה'];
const PAGE=document.body.dataset.page||'home',CITY=document.body.dataset.city||'',FCAT=document.body.dataset.cat||'',FDEAL=document.body.dataset.deal||'';
const DEMO=!(CFG.supabaseUrl&&CFG.supabaseKey);
let list=[],site={},loaded=false,editing=null,photos=[],queue=[],signed=false,store=null;

/* ---------- storage: demo (this browser) or Supabase (live site) ---------- */
function pic(hue,fl){return {url:'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="hsl(${hue} 45% 78%)"/><circle cx="320" cy="70" r="38" fill="#ffd166"/><rect x="90" y="${300-fl*45-30}" width="170" height="${fl*45+30}" fill="hsl(${hue} 35% 38%)"/>${Array.from({length:fl*3},(_,i)=>`<rect x="${110+(i%3)*50}" y="${300-fl*45-10+Math.floor(i/3)*45}" width="28" height="26" rx="3" fill="#ffe8a3"/>`).join('')}<rect y="270" width="400" height="30" fill="#d49a4a"/></svg>`)}}
const SAMPLE=[
 {id:'d1',cat:'דירה',feats:['חניה','מרפסת','ממ"ד','מעלית'],title:'4 חדרים משופצת עם מרפסת',deal:'מכירה',city:'נתיבות',address:'שכונת נווה שרון',price:1290000,rooms:'4',size:'105',floor:'2 מתוך 4',desc:'דירה לדוגמה במצב הדמו.\nממ״ד, מרפסת שמש, חניה בטאבו.',photos:[pic(190,4),pic(30,3)],status:'active',created:3},
 {id:'d2',cat:'וילה / בית פרטי',feats:['חניה','גינה','ממ"ד'],title:'קוטג׳ 5 חדרים עם גינה',deal:'מכירה',city:'אופקים',address:'שכונת מישור הגפן',price:1650000,rooms:'5',size:'160',floor:'קרקע',desc:'דירה לדוגמה במצב הדמו.\nגינה גדולה, יחידת הורים.',photos:[pic(140,2)],status:'active',created:2},
 {id:'d3',cat:'דירה',feats:['מיזוג','מרוהטת'],title:'3 חדרים להשכרה ליד המרכז',deal:'השכרה',city:'באר שבע',address:'רחוב לדוגמה',price:3800,rooms:'3',size:'75',floor:'3',desc:'דירה לדוגמה במצב הדמו.',photos:[pic(260,5)],status:'active',created:1}];
function demoStore(){const K='osher-demo-v1';let st=null;try{st=JSON.parse(localStorage.getItem(K))}catch(e){}
  if(!st)st={listings:SAMPLE,site:{}};
  const put=()=>{try{localStorage.setItem(K,JSON.stringify(st))}catch(e){throw new Error('full')}};
  return{async load(){return{listings:st.listings.slice(),site:st.site}},
    async save(l){l.id=l.id||'d'+Date.now();st.listings=[l,...st.listings.filter(x=>x.id!==l.id)];put()},
    async status(id,s){const l=st.listings.find(x=>x.id===id);if(l)l.status=s;put()},
    async remove(l){st.listings=st.listings.filter(x=>x.id!==l.id);put()},
    async saveSite(d){st.site=d;put()},
    async upload(f){if(f.type.startsWith('video/'))return{url:URL.createObjectURL(f),type:'video'};const b=await shrink(f,1000,.75);return{url:await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b)})}},
    async session(){return true},async login(){return true},async logout(){}}}
async function supaStore(){
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src=BASE+'assets/supabase.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const sb=supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey),B='photos';
  const ok=r=>{if(r.error)throw r.error;return r.data};
  const row=l=>({feats:l.feats||[],caption:l.caption,link:l.link,share:l.share,cat:l.cat,title:l.title,deal:l.deal,city:l.city,address:l.address,price:l.price,rooms:l.rooms,size:l.size,floor:l.floor,descr:l.desc,photos:l.photos,status:l.status});
  return{async load(){const [a,b]=await Promise.all([sb.from('listings').select('*').order('created_at',{ascending:false}),sb.from('site').select('data').eq('id',1).maybeSingle()]);
      return{listings:ok(a).map(r=>({...r,desc:r.descr,created:Date.parse(r.created_at)})),site:(b.data&&b.data.data)||{}}},
    async save(l,isNew){ok(isNew?await sb.from('listings').insert({id:l.id,...row(l)}):await sb.from('listings').update(row(l)).eq('id',l.id))},
    async status(id,s){ok(await sb.from('listings').update({status:s}).eq('id',id))},
    async remove(l){ok(await sb.from('listings').delete().eq('id',l.id));const ps=(l.photos||[]).map(p=>p.path).filter(Boolean);if(ps.length)await sb.storage.from(B).remove(ps)},
    async saveSite(d){ok(await sb.from('site').upsert({id:1,data:d}))},
    async upload(f){const v=f.type.startsWith('video/'),b=v?f:await shrink(f,1600,.82),ext=v?((f.name.split('.').pop()||'mp4').toLowerCase().replace(/[^a-z0-9]/g,'')||'mp4'):'jpg',path=Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
      ok(await sb.storage.from(B).upload(path,b,{contentType:v?f.type:'image/jpeg'}));return{url:sb.storage.from(B).getPublicUrl(path).data.publicUrl,path,type:v?'video':'image'}},
    async session(){const {data}=await sb.auth.getSession();return !!data.session},
    async login(e,p){ok(await sb.auth.signInWithPassword({email:e,password:p}));return true},
    async logout(){await sb.auth.signOut()}}}
async function shrink(file,max,q){try{const b=await createImageBitmap(file,{imageOrientation:'from-image'});const k=Math.min(1,max/Math.max(b.width,b.height));
  const c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);
  return await new Promise(r=>c.toBlob(x=>r(x||file),'image/jpeg',q))}catch(e){return file}}
async function refresh(){try{const d=await store.load();list=d.listings;site=d.site||{};loaded=true;applySite();cityOptions()}catch(e){loaded=true;$('#lcount').textContent='לא ניתן לטעון את הדירות כרגע. נסו לרענן בעוד רגע.'}render();renderMine()}

/* ---------- public site ---------- */
function facts(l){return [l.rooms?`<span><b>${esc(l.rooms)}</b> חד׳</span>`:'',l.size?`<span><b>${esc(l.size)}</b> מ"ר</span>`:'',l.floor?`<span>קומה <b>${esc(l.floor)}</b></span>`:''].join('')}
const FEATS=['חניה','מרפסת','ממ"ד','מעלית','מחסן','מיזוג','משופצת','גינה','נגיש לנכים','מרוהטת'];
const norm=v=>String(v||'').replace(/["'׳״]/g,'').replace(/[\s-]+/g,' ').trim();
const vals=()=>({q:$('#fq').value.trim(),d:$('#fdeal').value,c:$('#fcat').value,city:$('#fcity').value,pmin:num($('#fpmin').value),pmax:num($('#fpmax').value),
  rmin:+$('#frmin').value,rmax:+$('#frmax').value,smin:num($('#fsmin').value),sold:$('#fsold').checked,sort:$('#fsort').value,
  feats:$$('#ffeat input:checked').map(x=>x.value)});
function match(l,v){return (!v.d||l.deal===v.d)&&(!v.c||(l.cat||'דירה')===v.c)&&(!v.city||norm(l.city)===norm(v.city))
  &&(!v.pmin||num(l.price)>=v.pmin)&&(!v.pmax||(num(l.price)&&num(l.price)<=v.pmax))&&(!v.rmin||num(l.rooms)>=v.rmin)&&(!v.rmax||(num(l.rooms)&&num(l.rooms)<=v.rmax))
  &&(!v.smin||num(l.size)>=v.smin)&&(v.sold||l.status!=='sold')&&v.feats.every(f=>(l.feats||[]).includes(f))
  &&(!v.q||norm([l.title,l.city,l.address,l.desc,(l.feats||[]).join(' ')].join(' ')).includes(norm(v.q)))}
const SORT={new:(a,b)=>(b.created||0)-(a.created||0),pa:(a,b)=>(num(a.price)||1e12)-(num(b.price)||1e12),pd:(a,b)=>num(b.price)-num(a.price),sz:(a,b)=>num(b.size)-num(a.size),rm:(a,b)=>num(b.rooms)-num(a.rooms)};
function card(l){const p=l.photos||[];return `<article class="card">
    <div class="pw"><div class="pics">${p.length?p.map((x,i)=>media(x,`${esc(l.title)} – ${i+1}`,1)).join(''):noPic}</div>
    <span class="tag">${esc((l.cat||'דירה').split(' /')[0])} ל${esc(l.deal||'מכירה')}</span>${l.status==='sold'?`<span class="tag sold">${l.deal==='השכרה'?'הושכרה':'נמכרה'}</span>`:''}${p.length>1?`<span class="cnt">${p.length} פריטים${p.some(isVid)?' · ▶ סרטון':''} ←</span>`:''}</div>
    <div class="cb"><div class="price">${money(l.price)}${l.deal==='השכרה'&&l.price?' <small style="font-size:15px">לחודש</small>':''}</div><h3 style="font-size:19px">${esc(l.title)}</h3>
    <div style="color:var(--mute)">${esc([l.address,l.city].filter(Boolean).join(', '))}</div><div class="facts">${facts(l)}</div>
    ${(l.feats||[]).length?`<div class="facts" style="font-size:14px">${(l.feats||[]).map(esc).join(' · ')}</div>`:''}
    <div class="row"><button class="btn dark" data-open="${esc(l.id)}">פרטים</button><a class="btn sun" href="${waLink(l)}">וואטסאפ</a></div></div></article>`}
function cityOptions(){const sel=$('#fcity'),cur=sel.value,cnt={};
  for(const l of list)if(l.status!=='sold'&&l.city)cnt[l.city.trim()]=(cnt[l.city.trim()]||0)+1;
  if(CITY&&!cnt[CITY])cnt[CITY]=0;
  sel.innerHTML='<option value="">כל הערים</option>'+Object.keys(cnt).sort((a,b)=>a.localeCompare(b,'he')).map(c=>`<option value="${esc(c)}">${esc(c)}${cnt[c]?` (${cnt[c]})`:''}</option>`).join('');
  sel.value=Object.keys(cnt).some(c=>c===cur)?cur:''}
function render(){
  if(!loaded)return;
  const v=vals(),show=list.filter(l=>match(l,v)).sort(SORT[v.sort]||SORT.new);
  const sale=list.filter(l=>l.status!=='sold'&&l.deal!=='השכרה').length,rent=list.filter(l=>l.status!=='sold'&&l.deal==='השכרה').length;
  $('#lcount').textContent=list.length?`${sale} נכסים למכירה · ${rent} להשכרה${show.length!==sale+rent?` · ${show.length} תואמים לחיפוש`:''}`:'';
  $('#plab').textContent=v.d==='השכרה'?'שכר דירה לחודש (₪)':'מחיר (₪)';
  const grp=(t,arr)=>arr.length?`<h3 class="group">${t} <small>${arr.length} נכסים</small></h3>`+arr.map(card).join(''):'';
  $('#grid').innerHTML=show.length?(v.d?show.map(card).join(''):grp('למכירה',show.filter(l=>l.deal!=='השכרה'))+grp('להשכרה',show.filter(l=>l.deal==='השכרה')))
   :`<div class="empty">${list.length?(v.city?`כרגע אין נכס מפורסם ב${esc(v.city)} שמתאים לחיפוש. התקשרו <bdi dir="ltr" style="white-space:nowrap">050-8277721</bdi> ונמצא לכם נכס מתאים, או נקו את הסינון.`:'לא נמצאו נכסים לפי החיפוש. נסו להרחיב את הסינון.'):'כרגע אין נכסים מפורסמים באתר. התקשרו אלינו ל-<bdi dir="ltr" style="white-space:nowrap">050-8277721</bdi> ונספר לכם מה זמין.'}</div>`;
}
function setDeal(d){$('#fdeal').value=d;$$('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.deal===d));render()}
function presets(){$('#fcity').value=CITY;$('#fcat').value=FCAT;setDeal(FDEAL)}
function caption(l){const tag=t=>'#'+String(t||'').replace(/["'׳״]/g,'').trim().replace(/[\s\/-]+/g,'_');
  const facts=[l.rooms&&l.rooms+' חדרים',l.size&&l.size+' מ"ר',l.floor&&'קומה '+l.floor].filter(Boolean).join(' · ');
  return [`🏡 ${(l.cat||'דירה').split(' /')[0]} ל${l.deal} ב${l.city}`,l.title,l.price?'💰 '+money(l.price):'',facts?'📐 '+facts:'',l.address?'📍 '+l.address:'',(l.feats||[]).length?'✅ '+l.feats.join(' · '):'','',l.desc,'',
   '📞 רועי סבח | אושר נדל"ן 050-8277721','🔗 '+l.link,'',[tag('נדלן'),tag('נדלן_'+l.city),tag((l.cat||'דירה').split(' /')[0]+'_ל'+l.deal),tag(l.city),tag('אושר_נדלן'),tag('נדלן_בדרום')].join(' ')]
   .filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n').trim()}
function showPost(l){const b=$('#post');b.hidden=false;$('#postText').textContent=l.caption;const p=(l.photos||[])[0];$('#postImg').innerHTML=p?media(p,''):''}
function openDetail(id){const l=list.find(x=>String(x.id)===id);if(!l)return;const p=l.photos||[];
  $('#dbody').innerHTML=`<div class="ptop"><h3>${esc(l.title)}</h3><button class="x" data-close aria-label="סגירה">×</button></div>
  <div class="dimg" id="dimg">${p.length?p.map((x,i)=>media(x,`תמונה ${i+1}`)).join(''):noPic}</div>
  ${p.length>1?'<div class="dnav"><button class="x" data-step="-1" aria-label="הקודמת">→</button><button class="x" data-step="1" aria-label="הבאה">←</button></div>':''}
  <div class="price" style="margin-top:10px">${money(l.price)}${l.deal==='השכרה'&&l.price?' לחודש':''} <small style="font-size:15px;color:var(--mute)">· ${esc(l.deal||'')}</small></div>
  <div style="color:var(--mute)">${esc([l.address,l.city].filter(Boolean).join(', '))}</div><div class="facts">${facts(l)}</div>
  ${(l.feats||[]).length?`<div class="facts">✅ ${(l.feats||[]).map(esc).join(' · ')}</div>`:''}<p style="white-space:pre-line">${esc(l.desc)}</p>
  <div class="cta" style="margin-top:8px"><a class="btn sun" href="${waLink(l)}">אני מעוניין/ת – וואטסאפ</a><a class="btn dark" href="tel:0508277721">050-8277721</a></div>`;
  $('#detail').hidden=false;}
function step(n){const s=$('#dimg');if(s)s.scrollBy({left:-n*s.clientWidth,behavior:'smooth'})}
const DEF={heroTitle:$('#heroTitle').textContent,heroSub:$('#heroSub').textContent,about:$('#aboutText').textContent};
function applySite(){
  if(PAGE==='home'){$('#heroTitle').textContent=site.heroTitle||DEF.heroTitle;$('#heroSub').textContent=site.heroSub||DEF.heroSub}$('#aboutText').textContent=site.about||DEF.about;
  $('#notice').textContent=site.notice||'';$('#notice').hidden=!site.notice;
  $('#hours1').textContent=site.hours1||'';$('#hours2').textContent=site.hours2||'';
  const f=$('#tf');for(const k of ['heroTitle','heroSub','notice','about','hours1','hours2'])f[k].value=site[k]||DEF[k]||'';
}

/* ---------- admin ---------- */
function tab(t){$$('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));$$('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==t)}
function gate(){$('#login').hidden=signed;$('#tools').hidden=!signed;$('#logout').hidden=!signed||DEMO;$('#fab').hidden=!signed}
function openAdmin(){if(!store)return;gate();$('#admin').hidden=false}
function thumbs(){$('#thumbs').innerHTML=photos.map((p,i)=>`<div>${isVid(p)?`<video src="${src(p)}#t=0.1" muted playsinline preload="metadata"></video>`:`<img src="${src(p)}" alt="">`}<button type="button" data-rm="p${i}" aria-label="הסרת תמונה">×</button></div>`).join('')
  +queue.map((f,i)=>`<div>${f.v?`<video src="${f.u}#t=0.1" muted playsinline preload="metadata"></video>`:`<img src="${f.u}" alt="">`}<button type="button" data-rm="q${i}" aria-label="הסרת תמונה">×</button></div>`).join('')}
function resetForm(){editing=null;$('#lf').share.disabled=false;photos=[];queue.forEach(f=>URL.revokeObjectURL(f.u));queue=[];$('#lf').reset();thumbs();$('#lsave').textContent='פרסום באתר';$('#lmsg').textContent=''}
function renderMine(){$('#mine').innerHTML=list.length?list.map(l=>`<div class="mi">${l.photos&&l.photos[0]?media(l.photos[0],''):noPic}
  <div class="t"><b>${esc(l.title)}</b><small>${esc(l.city)} · ${money(l.price)}${l.status==='sold'?' · לא זמינה':''}</small></div>
  <div class="acts"><button data-edit="${esc(l.id)}">עריכה</button><button data-sold="${esc(l.id)}">${l.status==='sold'?'החזרה לזמינה':(l.deal==='השכרה'?'הושכרה':'נמכרה')}</button><button class="del" data-del="${esc(l.id)}">מחיקה</button></div></div>`).join(''):'<p>עוד אין דירות. הוסיפו את הראשונה בלשונית "דירה חדשה".</p>'}
function edit(id){const l=list.find(x=>String(x.id)===id);if(!l)return;resetForm();editing=l;const f=$('#lf');
  for(const k of ['cat','title','deal','city','address','price','rooms','size','floor','desc'])f[k].value=l[k]??'';photos=[...(l.photos||[])];thumbs();f.share.checked=false;f.share.disabled=true;$$('#lfeat input').forEach(x=>x.checked=(l.feats||[]).includes(x.value));$('#lsave').textContent='שמירת שינויים';tab('new')}
async function saveListing(e){e.preventDefault();const f=$('#lf'),m=$('#lmsg'),btn=$('#lsave');
  btn.disabled=true;try{const up=[];
    for(let i=0;i<queue.length;i++){m.textContent=`מעלה ${queue[i].v?'סרטון':'תמונה'} ${i+1} מתוך ${queue.length}…${queue[i].v?' (סרטון לוקח קצת יותר זמן)':''}`;up.push(await store.upload(queue[i].f))}
    m.textContent='שומר…';
    const isNew=!editing,id=editing?.id||(DEMO?'d'+Date.now():crypto.randomUUID());
    const L={id,feats:$$('#lfeat input:checked').map(x=>x.value),cat:f.cat.value,title:f.title.value.trim(),deal:f.deal.value,city:f.city.value.trim().replace(/\s+/g,' '),address:f.address.value.trim(),price:num(f.price.value),rooms:f.rooms.value.trim(),size:f.size.value.trim(),floor:f.floor.value.trim(),desc:f.desc.value.trim(),photos:[...photos,...up],status:editing?.status||'active',created:editing?.created||Date.now()};
    L.link='https://oshernadlan.com/#l-'+id;L.caption=caption(L);L.share=isNew?f.share.checked:(editing.share||false);
    await store.save(L,isNew);
    resetForm();m.textContent=isNew?(L.share?(DEMO?'✔ הנכס פורסם באתר. בדמו לא נשלח לרשתות. באתר האמיתי הוא יישלח אוטומטית.':'✔ הנכס פורסם באתר ונשלח לרשתות החברתיות'):'✔ הנכס פורסם באתר'):'✔ השינויים נשמרו';await refresh();
    if(isNew)showPost(L);
  }catch(err){m.textContent=err&&err.message==='full'?'אחסון הדמו בדפדפן מלא – נסו פחות תמונות.':'השמירה נכשלה. בדקו חיבור ונסו שוב.'}
  btn.disabled=false}
async function saveTexts(e){e.preventDefault();const f=$('#tf'),m=$('#tmsg');const d={};for(const k of ['heroTitle','heroSub','notice','about','hours1','hours2'])d[k]=f[k].value.trim();
  m.textContent='שומר…';try{await store.saveSite(d);m.textContent='✔ הטקסטים עודכנו באתר';await refresh()}catch(err){m.textContent='השמירה נכשלה. נסו שוב.'}}

let armed=null;
document.addEventListener('click',async e=>{const t=e.target.closest('button,[data-close]');if(!t)return;
  if(t.dataset.close!==undefined){t.closest('.ov').hidden=true;if(location.hash==='#admin')history.replaceState(null,'',location.pathname+location.search)}
  else if(t.dataset.open)openDetail(t.dataset.open);else if(t.dataset.step)step(+t.dataset.step);else if(t.dataset.tab)tab(t.dataset.tab);
  else if(t.dataset.rm){const i=+t.dataset.rm.slice(1);if(t.dataset.rm[0]==='p')photos.splice(i,1);else{URL.revokeObjectURL(queue[i].u);queue.splice(i,1)}thumbs()}
  else if(t.dataset.edit)edit(t.dataset.edit);
  else if(t.dataset.sold){const l=list.find(x=>String(x.id)===t.dataset.sold);if(l)try{await store.status(l.id,l.status==='sold'?'active':'sold');await refresh()}catch(err){}}
  else if(t.dataset.del){if(armed!==t.dataset.del){armed=t.dataset.del;t.textContent='בטוח? לחצו שוב';setTimeout(()=>{if(armed===t.dataset.del){armed=null;t.textContent='מחיקה'}},4000);return}
    armed=null;const l=list.find(x=>String(x.id)===t.dataset.del);if(!l)return;t.disabled=true;try{await store.remove(l);await refresh()}catch(err){t.disabled=false}}
});
$('#fab').onclick=openAdmin;$('#lf').onsubmit=saveListing;$('#tf').onsubmit=saveTexts;$('#lreset').onclick=resetForm;
$('#postCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#postText').textContent);$('#postCopy').textContent='✔ הועתק'}catch(e){$('#postCopy').textContent='סמנו והעתיקו ידנית'}setTimeout(()=>$('#postCopy').textContent='העתקת הטקסט',2500)};
$('#postClose').onclick=()=>$('#post').hidden=true;
$('#logout').onclick=async()=>{await store.logout();signed=false;gate()};
$('#login').onsubmit=async e=>{e.preventDefault();const f=e.target,m=$('#gmsg');m.textContent='מתחבר…';
  try{await store.login(f.email.value.trim(),f.pass.value);signed=true;f.reset();m.textContent='';gate()}catch(err){m.textContent='מייל או סיסמה שגויים'}};
$('#files').onchange=e=>{const big=[];for(const f of e.target.files){const v=f.type.startsWith('video/');if(v&&f.size>MAXV){big.push(f.name);continue}queue.push({f,v,u:URL.createObjectURL(f)})}e.target.value='';thumbs();
  $('#lmsg').textContent=big.length?`סרטון גדול מ-50MB לא נוסף (${big.join(', ')}). צלמו סרטון קצר יותר או באיכות HD במקום 4K.`:''};
$('#fcat').innerHTML='<option value="">כל סוגי הנכסים</option>'+CATS.map(c=>`<option>${c}</option>`).join('');$('#lf').cat.innerHTML=CATS.map(c=>`<option>${c}</option>`).join('');
const RO=[1,2,3,4,5,6,7];$('#frmin').innerHTML='<option value="0">מ-</option>'+RO.map(r=>`<option value="${r}">${r}</option>`).join('');$('#frmax').innerHTML='<option value="0">עד</option>'+RO.map(r=>`<option value="${r}">${r}${r===7?'+':''}</option>`).join('');
$('#ffeat').insertAdjacentHTML('beforeend',FEATS.map(f=>`<label><input type="checkbox" value="${esc(f)}">${esc(f)}</label>`).join(''));
$('#lfeat').insertAdjacentHTML('beforeend',FEATS.map(f=>`<label><input type="checkbox" name="feat" value="${esc(f)}">${esc(f)}</label>`).join(''));
cityOptions();presets();
$('#sf').addEventListener('input',render);$('#sf').addEventListener('change',render);$('#sf').addEventListener('submit',e=>e.preventDefault());
$('#sf').addEventListener('reset',()=>setTimeout(presets,0));
$$('.seg button').forEach(b=>b.onclick=()=>setDeal(b.dataset.deal));
fetch(BASE+'assets/places.json').then(r=>r.json()).then(a=>{const dl=$('#places');dl.innerHTML=a.map(n=>`<option value="${esc(n)}">`).join('')}).catch(()=>{});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.ov').forEach(o=>o.hidden=true);if(!$('#detail').hidden&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))step(e.key==='ArrowLeft'?1:-1)});
window.addEventListener('hashchange',()=>{if(location.hash==='#admin')openAdmin()});

(async()=>{
  $('#demo').hidden=!DEMO;
  try{store=DEMO?demoStore():await supaStore();signed=await store.session()}catch(e){loaded=true;render();$('#lcount').textContent='לא ניתן לטעון את הדירות כרגע. נסו לרענן בעוד רגע.';return}
  gate();await refresh();if(location.hash==='#admin')openAdmin();else if(location.hash.startsWith('#l-'))openDetail(location.hash.slice(3));
})();
}
