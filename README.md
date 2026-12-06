# אושר נדל"ן – oshernadlan.com

האתר רץ על **Cloudflare Pages**: העמודים, השרת (`functions/`), מאגר הנכסים **D1**, התמונות והסרטונים ב-**R2**,
והכניסה לניהול דרך **Cloudflare Access** (קוד חד-פעמי למייל של בעל האתר, בלי סיסמה).
אם השרת לא מחובר (למשל באירוח אחר), האתר עובר לבד **למצב דמו**.

## 1. הקמה ב-Cloudflare (פעם אחת)
1. **דומיין:** Cloudflare → Add a site → `oshernadlan.com` (Free). ב-GoDaddy → Nameservers → מחליפים לשני השרתים ש-Cloudflare נותן.
2. **מאגר:** Workers & Pages → D1 → Create → שם `osher-db` → Console → מדביקים את `cloudflare/schema.sql` → Execute.
3. **אחסון קבצים:** Workers KV → Create → שם `osher-media` (חינם, עד 25MB לקובץ). שדרוג: R2 bucket `osher-media` (עד 95MB לקובץ, 10GB חינם, דורש אמצעי תשלום); מחברים אותו בשם `MEDIA` ואז הוא נבחר אוטומטית.
4. **האתר:** Workers & Pages → Create → Pages → Connect to Git → `ilay886/oshernadlan`, בלי build command, Output directory: `/`.
   - Settings → Bindings: D1 בשם `DB` → `osher-db`; KV בשם `MEDIA_KV` → `osher-media` (או R2 בשם `MEDIA`).
   - Custom domains: `oshernadlan.com` ו-`www.oshernadlan.com`.
5. **כניסה לניהול:** Zero Trust → Access → Applications → Self-hosted:
   - Domains: `oshernadlan.com/admin` ו-`oshernadlan.com/api/admin`. Session: חודש.
   - Policy: Allow → Emails → המייל של בעל האתר. Login method: One-time PIN.
   - מעתיקים את **Application Audience (AUD) Tag**.
6. **משתנים לאתר** (Pages → Settings → Variables, סוג Secret):
   `ACCESS_TEAM_DOMAIN` = `<הצוות>.cloudflareaccess.com`, `ACCESS_AUD` = התג מסעיף 5, `ADMIN_EMAILS` = המייל (אפשר כמה, מופרדים בפסיק).
   אופציונלי: `SOCIAL_WEBHOOK_URL` לפרסום ברשתות (סעיף 2א).

## 2. העלאת דירה מהטלפון
נכנסים ל-`https://oshernadlan.com/admin/` (או "כניסת מנהל" בתחתית האתר), מקלידים את המייל, מקבלים קוד למייל, ושומרים את הדף במסך הבית. ההתחברות נשמרת לחודש.
"דירה חדשה" → ממלאים → מוסיפים תמונות וסרטונים מהגלריה או מהמצלמה → "פרסום באתר". תמונות מוקטנות אוטומטית; סרטון עד 95MB (כשתי דקות ב-HD).
"הדירות באתר" → עריכה / סימון נמכרה / מחיקה. "טקסטים" → כותרת, פתיחה, הודעה בפס הצהוב, אודות, שעות.

## 2א. פרסום אוטומטי בפייסבוק, אינסטגרם ושאר הרשתות
כשמפרסמים נכס חדש עם הסימון "לפרסם אוטומטית", השרת שולח את הנכס (`record.caption`, `record.link`, `record.photos[].url`) לכתובת ב-`SOCIAL_WEBHOOK_URL`.

**דרישות מוקדמות:** עמוד עסקי בפייסבוק, וחשבון אינסטגרם מסוג **Business** שמחובר אליו.
1. ב-Make.com: Create scenario → **Webhooks → Custom webhook** → מעתיקים את הכתובת ושמים אותה ב-`SOCIAL_WEBHOOK_URL` ב-Cloudflare.
2. מפרסמים נכס ניסיון, ואז מוסיפים ב-Make: **Facebook Pages → Create a Post with Photos** ו-**Instagram for Business → Carousel/Photo/Reel**, עם `record.caption` ו-`record.photos[].url`. אפשר להוסיף גם TikTok, LinkedIn, טלגרם ועוד.
3. מפעילים את התרחיש. באינסטגרם חובה לפחות תמונה אחת.

## 4. אבטחה
- ניהול רק לבעל האתר: Cloudflare Access חוסם כל מי שאינו המייל המורשה, והשרת בודק שוב את החתימה של Access בכל פעולה.
- כל שדה נבדק ומנוקה בשרת; רק תמונות וסרטונים מסוגים מותרים, עד 95MB.
- כותרות אבטחה (`_headers`): CSP קפדני, HSTS, חסימת הטמעה באתרים אחרים. כל התוכן מוצג כטקסט (הגנה מ-XSS).
- להפעיל **אימות דו-שלבי (2FA)** ב-GitHub, ב-GoDaddy וב-Cloudflare, ו-**Domain Lock** ב-GoDaddy.

## 5. קידום בגוגל (SEO)
- עמוד לכל עיר ויישוב (`city/`), עמוד לכל סוג נכס ועסקה (`type/`), עמוד ריכוז `areas.html`, `sitemap.xml`, נתונים מובנים (schema.org).
- אחרי העלייה: https://search.google.com/search-console → מוסיפים את `oshernadlan.com` → מגישים `sitemap.xml`.
- פותחים **Google Business Profile** לכל משרד (נתיבות, אופקים) ומבקשים ביקורות מלקוחות. זה הגורם החזק ביותר לחיפוש מקומי.
- מעדכנים דירות באופן קבוע: תוכן חדש ואמיתי הוא מה שמקדם.

## עריכת מבנה האתר
העיצוב ב-`src/template.html`, רשימת הערים ב-`src/cities.py`, הקוד ב-`assets/app.js`. אחרי שינוי: `python3 src/build.py`.
