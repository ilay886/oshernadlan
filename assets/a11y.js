/* תפריט נגישות + הודעת פרטיות/עוגיות. ללא שירותים חיצוניים. */
{
const ROOT=(document.currentScript&&document.currentScript.src||'').replace(/assets\/a11y\.js.*$/,'');
const K='osher-a11y',C='osher-consent';
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const OPTS=[['contrast','ניגודיות גבוהה'],['mono','גווני אפור'],['links','הדגשת קישורים'],['font','גופן קריא'],['spacing','ריווח טקסט'],['still','עצירת אנימציות'],['cursor','סמן גדול']];
let st=get(K)||{size:0};
function apply(){const r=document.documentElement;r.style.fontSize=st.size?(100+st.size*12.5)+'%':'';
  for(const [k] of OPTS)r.classList.toggle('a-'+k,!!st[k]);
  document.querySelectorAll('[data-a]').forEach(b=>b.setAttribute('aria-pressed',!!st[b.dataset.a]));
  const s=document.getElementById('a-size');if(s)s.textContent=st.size?(st.size>0?'+':'')+st.size:'רגיל'}
const box=document.createElement('div');
box.innerHTML=`<button id="a-open" class="a-btn" aria-expanded="false" aria-controls="a-panel" aria-label="תפריט נגישות"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><circle cx="12" cy="4" r="2.2" fill="currentColor"/><path d="M4 8.5l8 1.5 8-1.5M12 10v5l-3.5 6.5M12 15l3.5 6.5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg></button>
<div id="a-panel" class="a-panel" role="dialog" aria-label="הגדרות נגישות" hidden>
 <div class="a-top"><b>נגישות</b><button class="a-x" id="a-close" aria-label="סגירת תפריט הנגישות">×</button></div>
 <div class="a-row"><span>גודל טקסט</span><button data-z="-1" aria-label="הקטנת טקסט">א−</button><span id="a-size" aria-live="polite"></span><button data-z="1" aria-label="הגדלת טקסט">א+</button></div>
 <div class="a-grid">${OPTS.map(([k,t])=>`<button data-a="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
 <button class="a-reset" id="a-reset">איפוס הגדרות</button>
 <a class="a-link" href="${ROOT}accessibility.html">הצהרת נגישות</a>
</div>
<div id="c-bar" class="c-bar" role="region" aria-label="הודעת פרטיות" hidden>
 <p>האתר משתמש באחסון מקומי בדפדפן לצורך תפעול בסיסי בלבד (שמירת הגדרות נגישות, בחירה זו וכניסת מנהל). איננו משתמשים בעוגיות פרסום או מעקב. <a href="${ROOT}privacy.html">מדיניות פרטיות</a></p>
 <div><button class="btn sun" id="c-yes">אישור</button><button class="btn ghost" id="c-no">חיוניים בלבד</button></div>
</div>`;
document.body.append(box);
const P=document.getElementById('a-panel'),O=document.getElementById('a-open');
const show=v=>{P.hidden=!v;O.setAttribute('aria-expanded',v);if(v)P.querySelector('button').focus();else O.focus()};
O.onclick=()=>show(P.hidden);document.getElementById('a-close').onclick=()=>show(false);
P.addEventListener('keydown',e=>{if(e.key==='Escape')show(false)});
P.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.z){st.size=Math.max(-2,Math.min(5,(st.size||0)+ +b.dataset.z))}
  else if(b.dataset.a){st[b.dataset.a]=!st[b.dataset.a]}
  else if(b.id==='a-reset'){st={size:0}}else return;put(K,st);apply()});
apply();
/* הסכמה: נשמרת לשנה. window.osherConsent() מחזיר 'all' / 'essential' / null (לשימוש עתידי בכלי סטטיסטיקה). */
const c=get(C);const valid=c&&c.t&&Date.now()-c.t<365*864e5;
window.osherConsent=()=>{const x=get(C);return x&&x.v||null};
const bar=document.getElementById('c-bar');if(!valid)bar.hidden=false;
const choose=v=>{put(C,{v,t:Date.now()});bar.hidden=true};
document.getElementById('c-yes').onclick=()=>choose('all');document.getElementById('c-no').onclick=()=>choose('essential');
}
