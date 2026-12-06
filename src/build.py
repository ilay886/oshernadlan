"""Builds the site: home page, a page per city, a page per property type and deal, sitemap."""
import html, json, os, re, sys
from urllib.parse import quote
sys.path.insert(0, os.path.dirname(__file__))
from cities import DISTRICTS, TYPES

DOMAIN = "https://oshernadlan.com/"
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = open(os.path.join(ROOT_DIR, "src", "template.html"), encoding="utf-8").read()
E = html.escape
PH = "\u2066050-8277721\u2069"
DEALS = ["למכירה", "להשכרה"]

def slug(name):
    return re.sub(r"\s+", "-", re.sub(r"[\"'׳״]", "", name)).strip("-")

# unique places, first district wins
PLACES, seen = [], set()
for dist, g in DISTRICTS.items():
    for n in g["cities"] + g["regional"]:
        if n not in seen:
            seen.add(n); PLACES.append((n, dist))

AGENT = {
    "@type": "RealEstateAgent", "name": "אושר נדל\"ן", "telephone": "+972-50-827-7721", "url": DOMAIN,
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
                 "LH": E(lh), "SEO": seo.replace("050-8277721", PH), "ROOT": root}.items():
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

def city_url(n, root): return f"{root}city/{slug(n)}.html"
def type_url(t, deal, root): return f"{root}type/{t[2]}-{deal}.html"

urls = []
# ---- home
home_seo = SEO_CSS + '<section class="band seo"><div class="wrap"><h2>נדל"ן למכירה ולהשכרה בכל הארץ</h2><p class="lead">אושר נדל"ן מטפלת בדירות, וילות, דירות גן, מגרשים, משקים ונכסים מסחריים בכל רחבי ישראל, עם משרדים בנתיבות ובאופקים.</p><div class="tgrid">' + "".join(
    f'<div class="tbox"><h3>{E(t[0])}</h3><a href="{type_url(t,"למכירה","")}">{E(t[0])} למכירה</a> · <a href="{type_url(t,"להשכרה","")}">{E(t[0])} להשכרה</a></div>' for t in TYPES
) + '</div><h3>ערים מובילות</h3><ul class="chips">' + "".join(
    f'<li><a href="{city_url(n,"")}">נדל"ן ב{E(n)}</a></li>' for n in ["נתיבות","אופקים","באר שבע","שדרות","אשקלון","אשדוד","קריית גת","תל אביב יפו","ירושלים","חיפה","ראשון לציון","נתניה"]
) + '<li><a href="areas.html"><b>כל הערים והיישובים ←</b></a></li></ul></div></section>'
urls.append(page("index.html", title='אושר נדל"ן | דירות, וילות, מגרשים ומשקים למכירה ולהשכרה',
    desc='אושר נדל"ן: דירות, וילות, דירות גן, מגרשים, משקים ועסקים למכירה ולהשכרה בכל ישראל. משרדים בנתיבות ובאופקים. 050-8277721',
    h1="דירות למכירה ולהשכרה בכל רחבי הארץ",
    sub='אושר נדל"ן — משרד תיווך עם סניפים בנתיבות ובאופקים. מוכרים, משכירים ומלווים אתכם עד החתימה, מהשיחה הראשונה ועד קבלת המפתח.',
    lh="נכסים זמינים", seo=home_seo, ld_obj={**AGENT, "areaServed": {"@type": "Country", "name": "ישראל"}}, kind="home"))

# ---- areas hub
hub = SEO_CSS + '<section class="band seo"><div class="wrap"><h2>נדל"ן בכל הערים והיישובים</h2>' + "".join(
    f'<h3 style="margin-top:22px">מחוז {E(d)}</h3><ul class="chips">' + "".join(f'<li><a href="{city_url(n,"")}">{E(n)}</a></li>' for n, dd in PLACES if dd == d) + "</ul>"
    for d in DISTRICTS) + "</div></section>"
urls.append(page("areas.html", title='נדל"ן בכל הערים בישראל | אושר נדל"ן', desc='דירות, וילות, מגרשים, משקים ועסקים למכירה ולהשכרה בכל הערים והיישובים בישראל. אושר נדל"ן 050-8277721',
    h1='נדל"ן למכירה ולהשכרה בכל ישראל', sub="בחרו עיר או יישוב וצפו בנכסים, או התקשרו ונמצא לכם נכס מתאים.", lh="כל הנכסים",
    seo=hub, ld_obj={**AGENT, "areaServed": {"@type": "Country", "name": "ישראל"}}, kind="areas"))

# ---- city pages
for n, d in PLACES:
    near = [m for m, dd in PLACES if dd == d and m != n][:14]
    boxes = "".join(
        f'<div class="tbox"><h3>{E(t[0])} למכירה ולהשכרה ב{E(n)}</h3><p>{E(TYPE_TXT[t[0]].format(c=n, d=d))}</p>'
        f'<a href="{type_url(t,"למכירה","../")}">{E(t[0])} למכירה</a> · <a href="{type_url(t,"להשכרה","../")}">{E(t[0])} להשכרה</a></div>' for t in TYPES)
    faq = [(f"איך מפרסמים נכס למכירה או להשכרה ב{n}?", f'מתקשרים לאושר נדל"ן ב-050-8277721 או שולחים הודעה בוואטסאפ. נתאם פגישה, נצלם את הנכס ונפרסם אותו באתר.'),
           (f"מחפשים נכס ב{n} שעדיין לא מופיע באתר?", "ספרו לנו מה אתם מחפשים, ונעדכן אתכם כשנכס מתאים יגיע.")]
    seo = SEO_CSS + f'<section class="band seo"><div class="wrap"><h2>נדל"ן ב{E(n)}</h2><p class="lead">אושר נדל"ן מתווכת דירות, וילות, דירות גן, מגרשים, משקים ונכסים מסחריים ב{E(n)} ובכל אזור {E(d)}. רוצים למכור, לקנות, לשכור או להשכיר ב{E(n)}? התקשרו 050-8277721.</p><div class="tgrid">{boxes}</div>' \
        f'<div class="faq"><h3>שאלות נפוצות</h3>' + "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in faq) + "</div>" \
        f'<h3 style="margin-top:22px">יישובים נוספים באזור {E(d)}</h3><ul class="chips">' + "".join(f'<li><a href="{city_url(m,"../")}">{E(m)}</a></li>' for m in near) + '<li><a href="../areas.html"><b>כל הערים ←</b></a></li></ul></div></section>'
    ldo = {"@graph": [{**AGENT, "areaServed": {"@type": "Place", "name": n}},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "ראשי", "item": DOMAIN},
            {"@type": "ListItem", "position": 2, "name": n, "item": DOMAIN + quote("city/" + slug(n))}]}]}
    urls.append(page(f"city/{slug(n)}.html", title=f'נדל"ן ב{n} | דירות, וילות ומגרשים למכירה ולהשכרה | אושר נדל"ן',
        desc=f'דירות, וילות, דירות גן, מגרשים, משקים ועסקים למכירה ולהשכרה ב{n}. אושר נדל"ן, 050-8277721.',
        h1=f'נדל"ן למכירה ולהשכרה ב{n}', sub=f"דירות, וילות, דירות גן, מגרשים, משקים ונכסים מסחריים ב{n} ובאזור {d}. התקשרו 050-8277721.",
        lh=f"נכסים ב{n}", seo=seo, ld_obj=ldo, kind="city", city=n))

# ---- type pages
for t in TYPES:
    for deal in DEALS:
        seo = SEO_CSS + f'<section class="band seo"><div class="wrap"><h2>{E(t[0])} {deal} לפי עיר</h2>' + "".join(
            f'<h3 style="margin-top:18px">מחוז {E(d)}</h3><ul class="chips">' + "".join(f'<li><a href="{city_url(n,"../")}">{E(t[0])} {deal} ב{E(n)}</a></li>' for n, dd in PLACES if dd == d) + "</ul>"
            for d in DISTRICTS) + "</div></section>"
        urls.append(page(f"type/{t[2]}-{deal}.html", title=f'{t[0]} {deal} בכל הארץ | אושר נדל"ן',
            desc=f'{t[0]} {deal} בכל ישראל: נתיבות, אופקים, באר שבע, הדרום והמרכז. אושר נדל"ן 050-8277721.',
            h1=f"{t[0]} {deal}", sub=f'{t[0]} {deal} בכל רחבי הארץ. בחרו עיר או התקשרו 050-8277721.', lh=f"{t[0]} {deal}",
            seo=seo, ld_obj={**AGENT, "areaServed": {"@type": "Country", "name": "ישראל"}}, kind="type", fcat=t[1], fdeal=deal[1:]))

open(os.path.join(ROOT_DIR, "sitemap.xml"), "w", encoding="utf-8").write(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    "".join(f"<url><loc>{E(u)}</loc></url>\n" for u in urls) + "</urlset>\n")
open(os.path.join(ROOT_DIR, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nSitemap: {DOMAIN}sitemap.xml\n")
open(os.path.join(ROOT_DIR, "CNAME"), "w").write("oshernadlan.com\n")
print(len(urls), "pages")
