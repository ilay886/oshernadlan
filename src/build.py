"""Builds the site: home page, a page per city, a page per property type and deal, sitemap."""
import html, json, os, re, sys
from urllib.parse import quote
sys.path.insert(0, os.path.dirname(__file__))
from cities import DISTRICTS, TYPES
from south_villages import SOUTH_VILLAGES

DOMAIN = "https://oshernadlan.com/"
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = open(os.path.join(ROOT_DIR, "src", "template.html"), encoding="utf-8").read()
E = html.escape
PH = '<bdi dir="ltr" style="white-space:nowrap">050-8277721</bdi>'
DEALS = ["למכירה", "להשכרה"]

def city_title(n):
    """Page title for a city, kept to 60 characters so Google shows it whole."""
    for t in (f'נדל"ן ב{n} | דירות ובתים למכירה ולהשכרה | אושר נדל"ן',
              f'נדל"ן ב{n} | דירות ובתים למכירה ולהשכרה',
              f'נדל"ן ב{n} | למכירה ולהשכרה'):
        if len(t) <= 60:
            return t
    return t


def slug(name):
    return re.sub(r"\s+", "-", re.sub(r"[\"'׳״]", "", name)).strip("-")

# unique places, first district wins
PLACES, seen, COUNCIL = [], set(), {}
for dist, g in DISTRICTS.items():
    for n in g["cities"] + g["regional"]:
        if n not in seen:
            seen.add(n); PLACES.append((n, dist))
for council, vs in SOUTH_VILLAGES.items():
    for v in vs:
        if v not in seen:
            seen.add(v); PLACES.append((v, "הדרום")); COUNCIL[v] = council

AGENT = {
    "@type": "RealEstateAgent", "name": "אושר נדל\"ן", "slogan": "ייעוץ ושיווק נכסים ופרויקטים", "telephone": "+972-50-827-7721", "url": DOMAIN, "logo": DOMAIN + "assets/img/logo.png", "image": DOMAIN + "assets/img/roei-card.jpg",
    "employee": {"@type": "Person", "name": "רועי סבח", "telephone": "+972-50-827-7721"},
    "sameAs": ["https://www.instagram.com/oshernadlan1/", "https://www.facebook.com/oshernadlanrealestate"],
    "address": [
        {"@type": "PostalAddress", "streetAddress": "רחוב סמילו", "addressLocality": "נתיבות", "addressCountry": "IL"},
        {"@type": "PostalAddress", "addressLocality": "אופקים", "addressCountry": "IL"}],
}

def ld(obj):
    return json.dumps({"@context": "https://schema.org", **obj}, ensure_ascii=False).replace("<", "\\u003c")

def page(path, *, title, desc, h1, sub, lh, seo, ld_obj, kind, city="", fcat="", fdeal=""):
    depth = path.count("/")
    root = "../" * depth
    canon = DOMAIN + ("" if path == "index.html" else quote(path.removesuffix(".html")))
    out = T
    for k, v in {"TITLE": E(title), "DESC": E(desc), "CANON": E(canon), "LD": ld(ld_obj), "PAGE": kind,
                 "CITY": E(city), "FCAT": E(fcat), "FDEAL": E(fdeal), "H1": E(h1), "SUB": E(sub).replace("050-8277721", PH),
                 "ROBOTS": '<meta name="robots" content="noindex,nofollow">' if kind == "admin" else "", "LH": E(lh), "SEO": seo.replace("050-8277721", PH), "ROOT": root, "HOME": root or "./"}.items():
        out = out.replace("{{" + k + "}}", v)
    assert "{{" not in out, path
    full = os.path.join(ROOT_DIR, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w", encoding="utf-8").write(out)
    return canon

SEO_CSS = """<style>
.seo{background:var(--soft)}.seo h2{margin-bottom:8px}.seo .lead{font-size:17px;max-width:70ch}
.tgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px;margin:22px 0}
.tbox{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px}.tbox h3{font-size:19px;margin-bottom:6px}.tbox p{margin:0 0 8px}
.tbox a{font-weight:700;color:var(--teal2)}.chips{display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:10px 0 0;list-style:none}
.chips a{display:inline-block;padding:6px 12px;border-radius:99px;background:var(--card);border:1px solid var(--line);text-decoration:none;font-size:15px}
.faq details{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin-top:10px}.faq summary{font-weight:700;cursor:pointer}
</style>"""

TYPE_TXT = {
    "דירות": "מחפשים דירה למכירה או להשכרה ב{c}? כאן מתפרסמות דירות 3, 4 ו-5 חדרים, דירות להשקעה ודירות לזוגות צעירים ב{c} ובאזור {d}.",
    "וילות ובתים פרטיים": "וילות, קוטג'ים ובתים פרטיים למכירה ולהשכרה ב{c}, לבעלי בתים שרוצים למכור ולמשפחות שמחפשות מרחב.",
    "דירות גן ודירות קרקע": "דירות גן ודירות קרקע ב{c}, עם כניסה פרטית וחצר, למכירה ולהשכרה.",
    "מגרשים ושטחים": "מגרשים לבנייה, שטחים וקרקעות להשקעה ב{c} ובסביבה, למכירה ולהשכרה.",
    "משקים ונחלות": "משקים, נחלות ומשקי עזר למכירה ולעסקה באזור {c} ובכל אזור {d}.",
    "עסקים, חנויות ומבני תעשייה": "חנויות, משרדים, מחסנים ומבני תעשייה למכירה ולהשכרה ב{c}.",
}

def city_url(n, root): return f"{root}city/{slug(n)}"
def type_url(t, deal, root): return f"{root}type/{t[2]}-{deal}"

urls = []
# ---- home
home_seo = SEO_CSS + '<section class="band seo"><div class="wrap"><h2>נדל"ן למכירה ולהשכרה בכל הארץ</h2><p class="lead">אושר נדל"ן מטפלת בדירות, וילות, דירות גן, מגרשים, משקים ונכסים מסחריים בכל רחבי ישראל, עם משרדים בנתיבות ובאופקים.</p><div class="tgrid">' + "".join(
    f'<div class="tbox"><h3>{E(t[0])}</h3><a href="{type_url(t,"למכירה","")}">{E(t[0])} למכירה</a> · <a href="{type_url(t,"להשכרה","")}">{E(t[0])} להשכרה</a></div>' for t in TYPES
) + '</div><h3>ערים מובילות</h3><ul class="chips">' + "".join(
    f'<li><a href="{city_url(n,"")}">נדל"ן ב{E(n)}</a></li>' for n in ["נתיבות","אופקים","באר שבע","שדרות","אשקלון","אשדוד","קריית גת","תל אביב יפו","ירושלים","חיפה","ראשון לציון","נתניה"]
) + '<li><a href="areas"><b>כל הערים והיישובים ←</b></a></li></ul></div></section>'
urls.append(page("index.html", title='אושר נדל"ן | דירות, וילות, מגרשים ומשקים למכירה ולהשכרה',
    desc='אושר נדל"ן: דירות, וילות, דירות גן, מגרשים, משקים ועסקים למכירה ולהשכרה בכל ישראל. משרדים בנתיבות ובאופקים. 050-8277721',
    h1="נכסים למכירה ולהשכרה בכל רחבי הארץ",
    sub='אושר נדל"ן, ייעוץ ושיווק נכסים ופרויקטים. ברשותנו מאגר גדול של נכסים בדרום, עם משרדים בנתיבות ובאופקים. מוכרים? קונים? משכירים? שוכרים? דברו עם רועי סבח, 050-8277721.',
    lh="נכסים זמינים", seo=home_seo, ld_obj={**AGENT, "areaServed": {"@type": "Country", "name": "ישראל"}}, kind="home"))

# ---- areas hub
hub = SEO_CSS + '<section class="band seo"><div class="wrap"><h2>נדל"ן בכל הערים והיישובים</h2>' + "".join(
    f'<h3 style="margin-top:22px">מחוז {E(d)}</h3><ul class="chips">' + "".join(f'<li><a href="{city_url(n,"")}">{E(n)}</a></li>' for n, dd in PLACES if dd == d and n not in COUNCIL) + "</ul>"
    for d in DISTRICTS) + '<h2 style="margin-top:34px">מושבים, קיבוצים ויישובים במועצות האזוריות בדרום</h2>' + "".join(
    f'<h3 style="margin-top:18px"><a href="{city_url(c,"")}">{E(c)}</a></h3><ul class="chips">' + "".join(f'<li><a href="{city_url(v,"")}">{E(v)}</a></li>' for v in vs) + "</ul>"
    for c, vs in SOUTH_VILLAGES.items()) + "</div></section>"
urls.append(page("areas.html", title='נדל"ן בכל הערים בישראל | אושר נדל"ן', desc='דירות, וילות, מגרשים, משקים ועסקים למכירה ולהשכרה בכל הערים והיישובים בישראל. אושר נדל"ן 050-8277721',
    h1='נדל"ן למכירה ולהשכרה בכל ישראל', sub="בחרו עיר או יישוב וצפו בנכסים, או התקשרו ונמצא לכם נכס מתאים.", lh="כל הנכסים",
    seo=hub, ld_obj={**AGENT, "areaServed": {"@type": "Country", "name": "ישראל"}}, kind="areas"))

# ---- city pages
for n, d in PLACES:
    cn = COUNCIL.get(n)
    kids = SOUTH_VILLAGES.get(n, [])
    near = [m for m in SOUTH_VILLAGES[cn] if m != n] + [cn] if cn else [m for m, dd in PLACES if dd == d and m != n and m not in COUNCIL][:14]
    cx = cn.replace("מועצה אזורית ", "") if cn else ""
    where = f"{n} שבמועצה האזורית {cx}" if cn else n
    area = f"המועצה האזורית {cx}" if cn else f"אזור {d}"
    boxes = "".join(
        f'<div class="tbox"><h3>{E(t[0])} למכירה ולהשכרה ב{E(n)}</h3><p>{E(TYPE_TXT[t[0]].format(c=n, d=d))}</p>'
        f'<a href="{type_url(t,"למכירה","../")}">{E(t[0])} למכירה</a> · <a href="{type_url(t,"להשכרה","../")}">{E(t[0])} להשכרה</a></div>' for t in TYPES)
    faq = [(f"איך מפרסמים נכס למכירה או להשכרה ב{n}?", f'מתקשרים לאושר נדל"ן ב-050-8277721 או שולחים הודעה בוואטסאפ. נתאם פגישה, נצלם את הנכס ונפרסם אותו באתר.'),
           (f"מחפשים נכס ב{n} שעדיין לא מופיע באתר?", "ספרו לנו מה אתם מחפשים, ונעדכן אתכם כשנכס מתאים יגיע.")]
    seo = SEO_CSS + f'<section class="band seo"><div class="wrap"><h2>נדל"ן ב{E(n)}</h2><p class="lead">אושר נדל"ן מתווכת בתים, משקים ונחלות, מגרשים, דירות ונכסים מסחריים ב{E(where)} ובכל {E(area)}. רוצים למכור, לקנות, לשכור או להשכיר ב{E(n)}? התקשרו 050-8277721.</p><div class="tgrid">{boxes}</div>' \
        f'<div class="faq"><h3>שאלות נפוצות</h3>' + "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in faq) + "</div>" + \
        (f'<h3 style="margin-top:22px">כל היישובים ב{E(n)}</h3><ul class="chips">' + "".join(f'<li><a href="{city_url(m,"../")}">{E(m)}</a></li>' for m in kids) + "</ul>" if kids else "") + \
        f'<h3 style="margin-top:22px">{"יישובים נוספים ב" + E(cn) if cn else "יישובים נוספים באזור " + E(d)}</h3><ul class="chips">' + "".join(f'<li><a href="{city_url(m,"../")}">{E(m)}</a></li>' for m in near) + '<li><a href="../areas"><b>כל הערים ←</b></a></li></ul></div></section>'
    ldo = {"@graph": [{**AGENT, "areaServed": {"@type": "Place", "name": n}},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "ראשי", "item": DOMAIN},
            {"@type": "ListItem", "position": 2, "name": n, "item": DOMAIN + quote("city/" + slug(n))}]}]}
    urls.append(page(f"city/{slug(n)}.html", title=city_title(n),
        desc=f'דירות, וילות, דירות גן, מגרשים, משקים ועסקים למכירה ולהשכרה ב{n}. אושר נדל"ן, 050-8277721.',
        h1=f'נדל"ן למכירה ולהשכרה ב{n}', sub=(f"בתים, משקים ונחלות, מגרשים ודירות ב{n} ({cn}). התקשרו 050-8277721." if cn else f"דירות, וילות, דירות גן, מגרשים, משקים ונכסים מסחריים ב{n} ובאזור {d}. התקשרו 050-8277721."),
        lh=f"נכסים ב{n}", seo=seo, ld_obj=ldo, kind="city", city=n))

# ---- type pages
for t in TYPES:
    for deal in DEALS:
        seo = SEO_CSS + f'<section class="band seo"><div class="wrap"><h2>{E(t[0])} {deal} לפי עיר</h2>' + "".join(
            f'<h3 style="margin-top:18px">מחוז {E(d)}</h3><ul class="chips">' + "".join(f'<li><a href="{city_url(n,"../")}">{E(t[0])} {deal} ב{E(n)}</a></li>' for n, dd in PLACES if dd == d and n not in COUNCIL) + "</ul>"
            for d in DISTRICTS) + "</div></section>"
        urls.append(page(f"type/{t[2]}-{deal}.html", title=f'{t[0]} {deal} בכל הארץ | אושר נדל"ן',
            desc=f'{t[0]} {deal} בכל ישראל: נתיבות, אופקים, באר שבע, הדרום והמרכז. אושר נדל"ן 050-8277721.',
            h1=f"{t[0]} {deal}", sub=f'{t[0]} {deal} בכל רחבי הארץ. בחרו עיר או התקשרו 050-8277721.', lh=f"{t[0]} {deal}",
            seo=seo, ld_obj={**AGENT, "areaServed": {"@type": "Country", "name": "ישראל"}}, kind="type", fcat=t[1], fdeal=deal[1:]))

# ---- legal pages
def docpage(path, title, h1, body):
    return page(path, title=f'{title} | אושר נדל"ן', desc=f'{title} של אתר אושר נדל"ן.', h1=h1, sub="", lh="",
        seo=f'<section class="band"><div class="wrap doc">{body}</div></section>', ld_obj={**AGENT}, kind="doc")
BLANK = '<span class="blank">להשלמה</span>'
UPDATED = "6 בדצמבר 2026"
urls.append(docpage("accessibility.html", "הצהרת נגישות", "הצהרת נגישות", f"""
<p>אושר נדל"ן רואה חשיבות בהנגשת האתר לאנשים עם מוגבלות, כדי שכל אחד יוכל לצפות בנכסים וליצור איתנו קשר בקלות.</p>
<h2>רמת הנגישות באתר</h2>
<p>האתר נבנה בהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013, ולתקן הישראלי ת"י 5568, המבוסס על הנחיות WCAG 2.0 ברמה AA.</p>
<h2>מה עשינו באתר</h2>
<ul><li>האתר מותאם לקוראי מסך, לניווט במקלדת (Tab, Enter, Esc) ולתצוגה בטלפון.</li><li>קישור "דלג לתוכן הראשי" בתחילת כל עמוד, ומסגרת מודגשת סביב הרכיב שבפוקוס.</li><li>לתמונות יש טקסט חלופי, ולכל שדה בטופס יש תווית.</li><li>ניגודיות צבעים תקינה, וגודל טקסט שאפשר להגדיל בלי לשבור את העמוד.</li><li>האתר מכבד את ההגדרה "הפחתת תנועה" של מערכת ההפעלה.</li></ul>
<h2>תפריט הנגישות</h2>
<p>בצד המסך יש כפתור נגישות כחול. דרכו אפשר להגדיל או להקטין את הטקסט, להפעיל ניגודיות גבוהה, גווני אפור, הדגשת קישורים, גופן קריא, ריווח טקסט, עצירת אנימציות וסמן גדול. ההגדרות נשמרות בדפדפן שלכם.</p>
<h2>מגבלות ידועות</h2>
<p>ייתכן שסרטונים ותמונות שמעלים לנכסים לא יכללו כתוביות או תיאור מלא. אם נתקלתם בתוכן שאינו נגיש, נשמח שתפנו אלינו ונמסור לכם את המידע בדרך אחרת.</p>
<h2>נגישות המשרדים</h2>
<p>משרד נתיבות (רחוב סמילו): {BLANK}<br>משרד אופקים: {BLANK}</p>
<h2>פניות בנושא נגישות</h2>
<p>רכז/ת נגישות: {BLANK}<br>טלפון: <a href="tel:0508277721">050-8277721</a><br>דוא"ל: {BLANK}</p>
<p>הצהרה זו עודכנה לאחרונה ב-{UPDATED}.</p>"""))
urls.append(docpage("privacy.html", "מדיניות פרטיות", "מדיניות פרטיות ועוגיות", f"""
<p>מדיניות זו מסבירה איזה מידע נאסף באתר אושר נדל"ן (oshernadlan.com) ומה נעשה בו.</p>
<h2>מידע שאנחנו אוספים</h2>
<p>גלישה באתר אינה דורשת הרשמה, ואין באתר טפסים שאוספים פרטים אישיים מגולשים. כשאתם פונים אלינו בטלפון או בוואטסאפ, אנחנו מקבלים את הפרטים שאתם מוסרים, ומשתמשים בהם רק כדי לטפל בפנייה שלכם.</p>
<h2>עוגיות ואחסון מקומי</h2>
<p>האתר אינו משתמש בעוגיות פרסום, מעקב או סטטיסטיקה. הוא שומר בדפדפן שלכם רק מידע חיוני: הגדרות הנגישות, הבחירה שלכם בהודעת הפרטיות, ולמנהל האתר בלבד, את הכניסה לעמוד הניהול. אפשר למחוק את המידע הזה בכל עת דרך הגדרות הדפדפן.</p>
<p>אם בעתיד נוסיף כלי סטטיסטיקה, נפעיל אותו רק אחרי שתאשרו זאת בהודעת הפרטיות, ונעדכן את המדיניות.</p>
<h2>שירותים חיצוניים</h2>
<ul><li>האתר מאוחסן ב-GitHub Pages, שעשוי לשמור רישומי גישה טכניים (כגון כתובת IP) לצורכי אבטחה.</li><li>פרטי הנכסים, התמונות והסרטונים נשמרים בשירות Supabase.</li><li>לחיצה על "וואטסאפ" או "ניווט" מעבירה אתכם לאתרים של WhatsApp ו-Google, שחלה עליהם מדיניות הפרטיות שלהם.</li></ul>
<h2>אבטחת מידע</h2>
<p>האתר פועל ב-HTTPS בלבד. רק בעל האתר יכול לערוך תוכן, באמצעות כניסה מאובטחת.</p>
<h2>הזכויות שלכם</h2>
<p>לפי חוק הגנת הפרטיות, התשמ"א-1981, אתם רשאים לעיין במידע שנשמר עליכם ולבקש לתקן או למחוק אותו. לפניות: <a href="tel:0508277721">050-8277721</a>, דוא"ל: {BLANK}.</p>
<p>מדיניות זו עודכנה לאחרונה ב-{UPDATED}.</p>"""))

# ---- admin page (protected by Cloudflare Access), not in the sitemap
page("admin/index.html", title='ניהול האתר | אושר נדל"ן', desc="ניהול", h1="ניהול האתר", sub="", lh="נכסים באתר", seo="", ld_obj={**AGENT}, kind="admin")

open(os.path.join(ROOT_DIR, "sitemap.xml"), "w", encoding="utf-8").write(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    "".join(f"<url><loc>{E(u)}</loc></url>\n" for u in urls) + "</urlset>\n")
json.dump([n for n, _ in PLACES if not n.startswith("מועצה אזורית")], open(os.path.join(ROOT_DIR, "assets", "places.json"), "w", encoding="utf-8"), ensure_ascii=False)
open(os.path.join(ROOT_DIR, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: {DOMAIN}sitemap.xml\n")
open(os.path.join(ROOT_DIR, "CNAME"), "w").write("oshernadlan.com\n")
print(len(urls), "pages")
