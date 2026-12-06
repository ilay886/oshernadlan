-- אושר נדל"ן: מבנה מאגר הנתונים ב-Cloudflare D1. מריצים פעם אחת בקונסולה של המאגר.
CREATE TABLE IF NOT EXISTS listings (id TEXT PRIMARY KEY, created INTEGER NOT NULL, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS listings_created ON listings (created DESC);
CREATE TABLE IF NOT EXISTS site (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL);
