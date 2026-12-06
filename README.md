# אושר נדל"ן – oshernadlan.com

אתר סטטי (GitHub Pages) עם עמוד ניהול לטלפון. הדירות, התמונות והטקסטים נשמרים ב-Supabase (חינם).
כל עוד `config.js` ריק, האתר עובד **במצב דמו** (דירות לדוגמה, שמירה רק בדפדפן).

## 1. חיבור מאגר הנתונים (פעם אחת, כ-10 דקות)
1. נרשמים ב-https://supabase.com ויוצרים פרויקט חדש (Region: Frankfurt). שומרים את סיסמת המאגר.
2. **SQL Editor** → מדביקים את `supabase/setup.sql`, מחליפים את `OWNER@EXAMPLE.COM` במייל של בעל האתר → **Run**.
3. **Authentication → Sign In / Providers**: מכבים **Allow new users to sign up** (אף אחד לא יוכל להירשם).
4. **Authentication → Users → Add user**: אותו מייל, סיסמה חזקה (16+ תווים), מסמנים Auto Confirm.
5. **Authentication → URL Configuration**: Site URL = `https://oshernadlan.com`.
6. **Project Settings → API**: מעתיקים את Project URL ואת מפתח **anon public** לתוך `config.js`.
   ⚠️ לעולם לא את מפתח `service_role`.

## 2. העלאת דירה מהטלפון
נכנסים ל-`https://oshernadlan.com/#admin` (או "כניסת מנהל" בתחתית האתר), מתחברים פעם אחת, ושומרים את הדף במסך הבית.
"דירה חדשה" → ממלאים → מוסיפים תמונות וסרטונים מהגלריה או מהמצלמה → "פרסום באתר". תמונות מוקטנות אוטומטית; סרטון עד 50MB (כדקה ב-HD; ב-4K רק כ-15 שניות).
"הדירות באתר" → עריכה / סימון נמכרה / מחיקה. "טקסטים" → כותרת, פתיחה, הודעה בפס הצהוב, אודות, שעות.

## 2א. פרסום אוטומטי בפייסבוק, אינסטגרם ושאר הרשתות
כשמפרסמים נכס חדש עם הסימון "לפרסם אוטומטית", האתר שומר פוסט מוכן (`caption`), קישור לנכס (`link`) והתמונות.
המאגר שולח את הנכס לשירות האוטומציה Make.com, וזה מפרסם בכל הרשתות. הקמה חד-פעמית:

**דרישות מוקדמות:** עמוד עסקי בפייסבוק, וחשבון אינסטגרם מסוג **Business** שמחובר לעמוד הזה (אינסטגרם → הגדרות → סוג חשבון).

1. נרשמים ל-https://www.make.com (יש מסלול חינמי) → **Create a new scenario**.
2. מודול ראשון: **Webhooks → Custom webhook** → Add → מעתיקים את כתובת ה-webhook.
3. ב-Supabase: **Database → Webhooks → Create a new hook**: טבלה `listings`, אירוע **Insert**, סוג HTTP Request, Method POST, URL = כתובת ה-webhook. שומרים.
4. מפרסמים נכס ניסיון מהאתר כדי ש-Make "יכיר" את המבנה, ואז ב-Make:
   - **Filter**: `record.share` = true.
   - **Facebook Pages → Create a Post with Photos**: Message = `record.caption`, Photos = `record.photos[].url`.
   - **Instagram for Business → Create a Carousel Post** (או Photo Post לתמונה אחת, Reel לסרטון): Caption = `record.caption`, Media = `record.photos[].url`.
   - אפשר להוסיף עוד מודולים באותו תרחיש: TikTok, LinkedIn, X, Google Business Profile, ערוץ טלגרם ועוד.
5. מפעילים את התרחיש (ON). מעכשיו כל נכס חדש עם הסימון מתפרסם לבד.

הערות: באינסטגרם חייבת להיות לפחות תמונה אחת, אז נכס בלי תמונות יתפרסם רק בפייסבוק. אחרי השמירה, עמוד הניהול מציג את הפוסט עם כפתור "העתקת הטקסט", לשימוש בסטטוס וואטסאפ או בקבוצות.

## 3. הדומיין ב-GoDaddy
GoDaddy → Domain → **DNS** → מוחקים רשומות A/CNAME קיימות של `@` ו-`www` (כולל Parked), ומוסיפים:

| Type | Name | Value |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | ilay886.github.io |

ב-GitHub: Settings → Pages → Source: `main` / root, Custom domain: `oshernadlan.com`, ואחרי שהתעודה מוכנה מסמנים **Enforce HTTPS**.

## 4. אבטחה
- ניהול רק לבעל האתר: הרשמה סגורה, וכל כתיבה נבדקת בשרת מול טבלת `admins` (Row Level Security). גם מי שמשיג את קוד האתר לא יכול לשנות כלום.
- האתר סטטי: אין שרת לפרוץ אליו. Content-Security-Policy מגביל טעינת קוד רק מהאתר עצמו, כל התוכן מוצג כטקסט (הגנה מ-XSS), HTTPS בלבד.
- להפעיל **אימות דו-שלבי (2FA)** ב-GitHub, ב-GoDaddy וב-Supabase. זה החשוב מכולם.
- ב-GoDaddy להפעיל **Domain Lock**.

## 5. קידום בגוגל (SEO)
- עמוד לכל עיר ויישוב (`city/`), עמוד לכל סוג נכס ועסקה (`type/`), עמוד ריכוז `areas.html`, `sitemap.xml`, נתונים מובנים (schema.org).
- אחרי העלייה: https://search.google.com/search-console → מוסיפים את `oshernadlan.com` → מגישים `sitemap.xml`.
- פותחים **Google Business Profile** לכל משרד (נתיבות, אופקים) ומבקשים ביקורות מלקוחות. זה הגורם החזק ביותר לחיפוש מקומי.
- מעדכנים דירות באופן קבוע: תוכן חדש ואמיתי הוא מה שמקדם.

## עריכת מבנה האתר
העיצוב ב-`src/template.html`, רשימת הערים ב-`src/cities.py`, הקוד ב-`assets/app.js`. אחרי שינוי: `python3 src/build.py`.
