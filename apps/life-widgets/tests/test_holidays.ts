// Holidays: only Jewish and Israeli days show. holidays_israel.json = Google's public "Holidays in Israel", Dec 2026 to Dec 2027, all 132 days.
process.env.TZ = "Asia/Jerusalem"
import { readFileSync } from "node:fs"
const store: Record<string, any> = {}
;(globalThis as any).Storage = { get: (k: string) => store[k] ?? null, set: (k: string, v: any) => { store[k] = v }, remove: (k: string) => { delete store[k] } }
;(globalThis as any).Keychain = { get: () => null }
let phone: any[] = [], down = false
;(globalThis as any).CalendarEvent = { getAll: async () => { if (down) throw new Error("no access"); return phone } }
;(globalThis as any).fetch = async () => { throw new Error("offline") }
const L = await import("../lib.ts")
let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++ }
const eq = (a: any, b: any, m: string) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? "" : `: ${JSON.stringify(a)}`))
const all: [string, string][] = JSON.parse(readFileSync(new URL("./holidays_israel.json", import.meta.url), "utf8"))
// D1 the year in English: the exact list that stays, so nothing Jewish can be lost and nothing else can slip in
const names = (from: string, to: string) => [...new Set(all.filter(([d, n]) => d >= from && d < to && !L.notOurs(n)).map(([, n]) => n.replace(/ \(Day \d\)| Eve$/g, "")))]
eq(names("2026-12-01", "2027-06-01"), ["Hanukkah", "Hanukkah / Rosh Chodesh Tevet", "Asarah B'Tevet (Tenth of Tevet)", "Purim", "Fast of Esther", "Shushan Purim", "Passover", "Mimouna Day", "Yom HaShoah", "Yom HaZikaron", "Yom HaAtzmaut", "Lag BaOmer"], "D1 December to May")
eq(names("2027-06-01", "2027-12-20"), ["Memorial Day for Ethiopian Jews", "Jerusalem Day", "Shavuot", "17th of Tammuz", "Tisha B'Av", "First Day of School Year", "Rosh Hashana", "Gedaliah Fast", "Yom Kippur", "Sukkot", "Sukkot / Hoshanah Rabah", "Shemini Atzeret / Simchat Torah", "Aliyah Day School Observance", "Sigd"], "D1 June to December")
ok(all.length === 132 && all.filter(([, n]) => L.notOurs(n)).length === 74, `D1 of ${all.length} days ${all.filter(([, n]) => L.notOurs(n)).length} are left out`)
// D2 the same days in Hebrew, as Google, Apple and Notion spell them
const drop = ["ערב חג המולד", "חג המולד", "ערב חג המולד הקתולי/פרוטסטנטי", "חג המולד האורתודוקסי", "חג המולד הארמני", "ערב השנה האזרחית", "ראש השנה האזרחית", "השנה האזרחית החדשה", "סילבסטר", "יום בוקסינג", "ערב חג ההתגלות", "אפיפניה", "ראש השנה האורתודוכסי", "אל-אסראא ואל-מעראג' (משוער)", "עיד אל-ח'דר", "חג אל-ח׳דר", "תחילת הרמדאן", "רמדאן", "יום האישה הבינלאומי", "יום האשה הבינלאומי", "ערב עיד אל-פיטר", "עיד אל-פיטר (משוער)", "עיד אל-אדחא", "חג הקורבן", "יום ראשון של הדקלים", "חג הבשורה", "יום חמישי הקדוש", "יום שישי הטוב", "השבת הקדושה", "חג הפסחא", "יום שני של הפסחא", "ערב חג הנביא שועייב", "נבי שועייב", "חג הנביא סבלאן", "חג העלייה השמיימה", "פנטקוסט", "האחד במאי", "יום הניצחון על גרמניה הנאצית", "ראש השנה המוסלמי", "מוחרם", "יום הולדת הנביא", "מולד א-נבי", "ראש השנה ההיג'רי", "יום ולנטיין", "ליל כל הקדושים", "ערב השנה החדשה", "השנה החדשה", "נובי גוד", "ראש השנה הלועזי", "ראש שנה אזרחי", "חג הפועלים", "1 למאי", "יום הנשים", "ליל אל-קדר", "חג הקרבן", "ראש השנה האסלאמי", "ראש השנה ההג'רי", "כריסטמס", "יום שישי הקדוש", "עליית ישו", "חג השבועות הנוצרי", "שבועות (פנטקוסט)"]
eq(drop.filter(x => !L.notOurs(x)), [], `D2 ${drop.length} Hebrew names left out`)
const keep = ["חנוכה", "חנוכה (יום 1)", "ערב חנוכה", "ראש חודש טבת", "עשרה בטבת", "ט\"ו בשבט", "תענית אסתר", "ערב פורים", "פורים", "שושן פורים", "ערב פסח", "פסח", "חול המועד פסח", "שביעי של פסח", "אסרו חג", "מימונה", "יום השואה", "יום הזיכרון לשואה ולגבורה", "יום הזיכרון", "יום הזיכרון לחללי מערכות ישראל", "יום העצמאות", "פסח שני", "ל\"ג בעומר", "יום ירושלים", "יום הזיכרון ליהודי אתיופיה", "ערב שבועות", "שבועות", "חג השבועות", "י\"ז בתמוז", "ערב תשעה באב", "תשעה באב", "ט\"ו באב", "חג האהבה", "תחילת שנת הלימודים", "ערב ראש השנה", "ראש השנה", "ראש השנה (יום 2)", "ראש השנה לאילנות", "צום גדליה", "ערב יום כיפור", "יום כיפור", "סוכות", "חול המועד סוכות", "הושענא רבה", "שמיני עצרת", "שמחת תורה", "יום העלייה", "סיגד", "יום רבין", "יום הזיכרון ליצחק רבין", "יום המשפחה", "יום העלייה בבתי הספר", "מולד חודש שבט", "מולד הלבנה", "ראש השנה (New Year)"]
eq(keep.filter(L.notOurs), [], `D2 ${keep.length} Hebrew names stay`)
eq(["Tu Bishvat (New Year for Trees)", "Rosh Hashanah (Jewish New Year)", "Yom Yerushalayim", "Tu B'Av", "Pesach Sheni", "Family Day", "Isru Chag", "New Year for Trees", "New Year (Rosh Hashana)", "Shavuot (Pentecost)"].filter(L.notOurs), [], "D2 other English spellings stay")
eq(["New Year’s Eve", "✦ New Year's Day", "International Women’s Day", "Ramadan begins", "Id al-Fitr", "Laylat al-Qadr", "Ashoura", "Labour Day", "All Saints' Day", "Holy Friday", "Whit Monday", "Old New Year"].filter(x => !L.notOurs(x)), [], "D2 curly quotes and signs in front")
// D3 from the phone: only the holiday calendar is filtered; an event of your own with the same words shows, as an event
const day = L.todayKey(), at = new Date(day + "T00:00:00").toISOString(), ev = (title: string, cal: string, o = {}) => ({ title, startDate: at, isAllDay: true, calendar: { title: cal }, ...o })
phone = [ev("חג המולד", "חגים בישראל"), ev("Boxing Day", "Holidays in Israel"), ev("חנוכה", "חגים בישראל"), ev("Christmas dinner at Noa's", "Home"), ev("חדר כושר, האחד במאי", "me@example.com"), ev("Easter trip", "Israel Cohen"), ev("New year plan", "חגים בישראל", { isAllDay: false })]
eq((await L.loadEvents(day, 3)).map(e => [e.title, e.hol]).sort(), [["Christmas dinner at Noa's", false], ["חדר כושר, האחד במאי", false], ["Easter trip", false], ["New year plan", false], ["חנוכה", true]].sort(), "D3 only holiday calendars are filtered")
// D4 right after the update: the list 1.7 made a minute ago is made again, and offline the days it saved are filtered too
const old = [{ day, title: "חג המולד", tm: "", hol: true, ic: "✦", src: "phone" }, { day, title: "חנוכה", tm: "", hol: true, ic: "✦", src: "phone" }], key = day + "|3"
delete store.evRule; store.evc = { [key]: { at: Date.now(), list: old } }; store.evSrc_phone = { [key]: old }; down = true
eq((await L.loadEvents(day, 3)).map(e => e.title), ["חנוכה"], "D4 days saved by an older version are filtered, even when the calendar can't be read")
down = false; eq((await L.loadEvents(day, 4)).filter(e => e.hol).map(e => e.title), ["חנוכה"], "D4 and once it can")
console.log(fails ? `${fails} FAILED` : "ALL PASS"); process.exit(fails ? 1 : 0)
