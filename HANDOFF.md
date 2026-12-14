<div dir="rtl">

# מסמך העברה: Camera Collector

מסמך זה מיועד לסוכן שממשיך את הפרויקט (הרמס). הוא מסכם את כל הבקשות של עמי, מה בוצע, מה פתוח, ואיך הקוד בנוי, כך שאפשר להמשיך מהנקודה שבה העבודה נעצרה.

עודכן: 14 בדצמבר 2026. מצב הקוד: קומיט `b0cfd1c` בענף `claude/project-thread-im1b10`.

---

## 1. תקציר מצב

- נבנתה אפליקציית דסקטופ ל-Windows (Electron + go2rtc מצורף) שמציגה שידור חי ממספר מצלמות בתצוגות (layouts) לבחירה.
- קובץ התקנה וגרסה ניידת נבנו ב-GitHub Actions והועתקו למחשב של עמי, לתיקייה `C:\Users\emanu\Documents\camera-collector`.
- **שום דבר לא נבדק מול המצלמות האמיתיות של עמי.** הבדיקות היו מול מצלמות בדיקה בלבד. עמי עוד לא דיווח אם האפליקציה עובדת אצלו.
- הזזת השיומי (PTZ) והחיבור לשיומי מרשת אחרת מבוססים על תיקונים לא רשמיים ל-go2rtc, שנבדקו על דגמים אחרים של שיומי.

---

## 2. כל הבקשות של עמי (לפי סדר כרונולוגי)

| תאריך (UTC) | בקשה |
|---|---|
| 2026-12-09 12:09 | "צור עבורי אפליקציית דסקטופ שתציג שידור חי של מספר מצלמות שקיימות ברשותי במספר מוקדים שונים, מחוברים לכתובות וי-פיי שונות. יש לי 4 מצלמות שמחוברות ל-NVR של חברת ריולינק. יש לי מצלמה נוספת שמחוברת לווי-פיי והיא אלחוטית. ויש לי מצלמה כפולה של שיומי שניתן להזיז את החלק העליון שלה מרחוק ימינה, שמאלה ולמעלה ולמטה, ואת החלק התחתון שלה בלתי ניתן להזיז. האפליקציה צריכה להיות מאוד מאוד פשוטה, ולאפשר למשתמש להציג את השידורים באיזה layout שיבחר. כרגע התוכנה מיועדת עבורי בלבד ותהיה על המחשב שלי." |
| 2026-12-09 12:49 | תשובה לשאלות על מיקום המצלמות: "מצלמת שיאומי היא היחידה שיושבת על WIFI אחר. יש 4 מצלמות של ריאולינק שמחוברות בכבל רשת ל-NVR שדלוק כל הזמן. יש עוד מצלמה אחת של ריאולינק שהיא אלחוטית ולא מתחברת ל-NVR, אבל יושבת על אותה רשת רק דרך ה-WIFI, ויש אחת של שיאומי שמחוברת בבית אחר עם WIFI אחר." ועל מחשב דולק באתרים האחרים: "בבית המרוחק עם השיאומי לא בהכרח. אבל המצלמה עובדת כל הזמן וניתן להתחבר אליה מרחוק." |
| 2026-12-09 12:50 | "אני מצפה ממך לייצר קובץ ולהניח אותו על המחשב בתיקייה ייעודית." (תיקייה: `C:\Users\emanu\Documents\camera-collector`) |
| 2026-12-14 14:08 | העברת הפרויקט להרמס: ליצור קובץ עם כל הבקשות, המשימות שבוצעו ושלא בוצעו, המנגנונים והקוד (המסמך הזה). |

### עובדות על הסביבה של עמי

- **אתר א' (הבית עם ה-NVR):** 4 מצלמות ריולינק חוטיות על NVR של ריולינק שדולק תמיד, ועוד מצלמת ריולינק אלחוטית אחת שלא מחוברת ל-NVR אבל נמצאת באותה רשת (Wi-Fi).
- **אתר ב' (בית אחר):** מצלמת שיומי כפולה. העדשה העליונה זזה (ימינה/שמאלה/למעלה/למטה), התחתונה קבועה. אין שם בהכרח מחשב שדולק כל הזמן. עמי מתחבר אליה מרחוק דרך Mi Home.
- **מיקום המחשב של עמי לא נאמר במפורש.** סביר שהוא באתר א', אבל זה לא אושר. מכונת Windows של עמי: `DESKTOP-ETN4A20`.
- דגם מדויק של מצלמת השיומי ושל ה-NVR לא ידועים.

---

## 3. משימות שבוצעו

1. **מחקר חיבור למצלמות** (ריולינק RTSP, שיומי דרך go2rtc, גישה מרחוק).
2. **בניית האפליקציה** (קומיט `4f89fa6`): Electron, 7 תצוגות, בחירת מצלמה לכל משבצת, גרירה להחלפה, הגדלה באיכות גבוהה, חלון הגדרות, התחברות לחשבון שיומי, חיצי PTZ.
3. **תיקון בנייה ב-Windows** (קומיט `bd451ca`): `.gitattributes` עם `*.patch -text`, כי המרת CRLF שברה את `git apply`. הריצה הראשונה של ה-workflow (`48300224196`) נכשלה בגלל זה.
4. **קובץ התקנה ראשון:** ריצת Actions [`48300364474`](https://github.com/amischreibman/camera-collector/actions/runs/48300364474) (הצליחה).
5. **הורדת הקבצים למחשב של עמי** (דרך Remote Control) לתיקייה `C:\Users\emanu\Documents\camera-collector`:
   - `Camera Collector Setup 0.1.0.exe` (קובץ התקנה, כ-121MB)
   - `Camera Collector 0.1.0.exe` (גרסה ניידת, כ-111MB)
6. **חיבור לשיומי מבית אחר בלי מחשב שם** (קומיט `b0cfd1c`): תיקון `go2rtc-xiaomi-remote.patch` שמתחבר דרך שרתי CS2 של שיומי (כמו Mi Home), ותיבת סימון "המצלמה נמצאת ברשת אחרת".
7. **קובץ התקנה שני:** ריצת Actions [`48306068281`](https://github.com/amischreibman/camera-collector/actions/runs/48306068281) (הצליחה). הקבצים בתיקייה במחשב של עמי הוחלפו בגרסה הזו, תחת אותם שמות.
8. עדכון README בעברית עם הוראות שימוש, הגדרה וגישה מרחוק.
9. מסמך ההעברה הזה.

---

## 4. משימות פתוחות / לא בוצעו

1. **בדיקה מול המצלמות האמיתיות.** צריך שעמי יתקין, יגדיר את המצלמות וידווח. עד עכשיו לא התקבל ממנו משוב.
2. **אימות הזזת השיומי על הדגם של עמי.** קודי הפעולה (1 שמאלה, 2 ימינה, 3 למעלה, 4 למטה, פקודה `0x112`) נבדקו על `chuangmi.camera.026c02` בלבד. ייתכן שבדגם של עמי זה לא יעבוד, או שהכיוונים יתהפכו (יש תיבות היפוך בהגדרות).
3. **אימות החיבור לשיומי מרשת אחרת (`p2p=server`).** לא נבדק על חומרה אמיתית. אם לא עובד: לבקש מעמי את "יומן חיבורים" (`go2rtc.log`) מחלון ההגדרות. החלופה: מחשב קטן דולק תמיד בבית השני עם go2rtc + Tailscale, וסוג מצלמה "אתר מרוחק" באפליקציה.
4. **בירור מיקום המחשב של עמי.** אם המחשב לא באתר ה-NVR, צריך Tailscale עם subnet router באתר ה-NVR (או מחשב/Raspberry Pi שם).
5. **הגדרת RTSP ב-NVR של ריולינק** (נעשה על ידי עמי): הגדרות ← רשת ← שירותי רשת ← RTSP. מצלמת הריולינק האלחוטית: חלק מהדגמים האלחוטיים (בעיקר על סוללה) לא תומכים ב-RTSP בכלל. לא נבדק איזה דגם יש לעמי.
6. **אין ענף `main` ואין PR מיזוג.** המאגר היה ריק, ולכן הענף `claude/project-thread-im1b10` הפך לענף ברירת המחדל. אפשר לשקול ליצור `main` ממנו.
7. **הקובץ לא חתום דיגיטלית.** Windows SmartScreen מציג אזהרה ("More info" ← "Run anyway").
8. **ה-Artifacts של GitHub Actions פגים אחרי 90 יום** (ברירת מחדל). אם צריך קובץ חדש, להריץ שוב את ה-workflow.

---

## 5. ארכיטקטורה ומנגנונים

```
┌───────────────── Electron (Windows) ─────────────────┐
│ main.js  ── IPC ──  preload.js  ──  renderer (UI)    │
│   │                                     │            │
│   │ spawn + HTTP API                    │ WebSocket  │
│   ▼                                     ▼  (MSE)     │
│ go2rtc.exe (127.0.0.1:11984)  ◄─────────┘            │
└───┬──────────────┬──────────────┬─────────────────────┘
    │ RTSP         │ MISS/CS2     │ RTSP
    ▼              ▼              ▼
 Reolink NVR    Xiaomi cam     go2rtc באתר מרוחק (אופציונלי, דרך Tailscale)
 / RTSP cam     (LAN או דרך שרתי CS2)
```

### עקרונות

- **go2rtc** (v1.9.14, בנוי עם שני תיקונים) הוא שמתחבר למצלמות. האפליקציה מריצה אותו כתהליך בן, מאזין רק ל-`127.0.0.1:11984` (API + WebSocket). RTSP/WebRTC/SRTP כבויים.
- **לכל מצלמה שני זרמים ב-go2rtc:** `<id>` (איכות נמוכה, לרשת) ו-`<id>_hd` (איכות גבוהה, כשמגדילים משבצת).
- **הנגן** בחלון הוא `VideoRTC` של go2rtc (`video-rtc.js`) במצב MSE, דרך `ws://127.0.0.1:11984/api/ws?src=<stream>`.
- **הגדרות וסיסמאות** נשמרות רק במחשב, ב-`%APPDATA%\Camera Collector`:
  - `config.json`: רשימת המצלמות (כולל סיסמאות ריולינק/RTSP), ה-layout, והשיבוץ של מצלמות למשבצות.
  - `go2rtc-streams.yaml`: נכתב מחדש בכל הפעלה מתוך `config.json`.
  - `go2rtc-auth.yaml`: go2rtc כותב לכאן את טוקן ההתחברות לחשבון שיומי. נשמר בין הפעלות.
  - `go2rtc.log`: יומן go2rtc (נפתח מהקישור "יומן חיבורים").
  - **אין סיסמאות או טוקנים במאגר.** `.gitignore` חוסם `config.json` ו-`go2rtc*.yaml`.
- **שמירה:** שינוי layout/שיבוץ נשמר מיד בלי חיבור מחדש (`config:saveView`). שינוי ברשימת המצלמות מפעיל מחדש את go2rtc (`config:saveCameras`).

### סוגי מצלמות

| סוג | שדות ב-config | כתובת שנבנית |
|---|---|---|
| `reolink` | `host`, `port` (554), `channel` (1-16), `username`, `password`, `pathPrefix` (`h264Preview`) | `rtsp://user:pass@host:554/h264Preview_0N_sub` ו-`..._main` |
| `xiaomi` | `url` (`xiaomi://...` מ-go2rtc), `lens` (1/2), `remote`, `ptz`, `ptzSwapPan`, `ptzSwapTilt` | ה-URL עם `subtype=sd/hd`, `channel=2` לעדשה 2, `p2p=server` כש-`remote` |
| `rtsp` | `url`, `urlHd` | כמו שהוזן |
| `remote` | `server` (go2rtc מרוחק, למשל `http://100.64.0.10:1984`), `stream`, `streamHd`, `rtspPort` (8554), `username`, `password`, `ptz`… | `rtsp://user:pass@<server-host>:8554/<stream>` |

המצלמה הכפולה של שיומי מוגדרת **כשתי מצלמות** מאותו מכשיר: עדשה 1 עם PTZ, עדשה 2 בלי.

### התחברות לשיומי

1. בחלון ההגדרות ← מצלמת שיומי ← "בחר מצלמה מחשבון שיומי".
2. `POST /api/xiaomi` של go2rtc עם שם משתמש/סיסמה. ייתכן שלב captcha (תמונה) או קוד אימות (מייל/טלפון), והממשק מטפל בשניהם.
3. `GET /api/xiaomi?id=<user>&region=<de|cn|i2|ru|sg|us>` מחזיר את רשימת המכשירים, ובחירה ממלאת את `url`.
4. אזור השרת של עמי לא ידוע (ישראל בדרך כלל על `de`).

### הזזת PTZ (שיומי)

- `POST /api/xiaomi/command?src=<stream>&cmd=0x112&data={"operation":N}`, נקודת קצה שמוסיף `go2rtc-xiaomi-control.patch`.
- הפקודה עוברת על חיבור הווידאו, ולכן נשלחת לזרם שמנוגן כרגע (`<id>` או `<id>_hd` לפי `playingHd`).
- לחיצה = צעד אחד, החזקה = צעד כל 350ms.
- עבור סוג `remote` הפקודה נשלחת ל-go2rtc המרוחק (עם Basic Auth אם הוגדר).

### חיבור לשיומי מרשת אחרת

- `go2rtc-xiaomi-remote.patch`: כש-`vendor=cs2` ו-`p2p=server`, go2rtc מתחבר דרך שרתי CS2 של שיומי (UDP hole punching) עם ה-`uid` של המצלמה, כמו Mi Home. בלי `p2p=server`, אם החיבור ב-LAN נכשל ויש `uid`, הוא מנסה אוטומטית דרך השרתים.
- `pkg/xiaomi/miss/cs2/server.go` לקוח מ-[xiaomi-pc-view](https://github.com/genosajd/xiaomi-pc-view) (MIT). רשימת שרתי ברירת המחדל היא לאזור EU. אפשר לעקוף עם `servers=a,b` ב-URL.
- **הגבלה:** עובד רק עם מצלמות שיומי מסוג `cs2`. מצלמות `tutk` לא מקבלות את המסלול הזה.

### חלופה לאתר מרוחק

`site-server/go2rtc.example.yaml`: הגדרת go2rtc למחשב דולק תמיד באתר המרוחק (API על 1984, RTSP על 8554, עם שם משתמש וסיסמה). באפליקציה מוסיפים "מצלמה מאתר מרוחק" עם כתובת ה-Tailscale של המחשב הזה.

---

## 6. תיאור הקוד, קובץ אחר קובץ

| קובץ | תיאור |
|---|---|
| `package.json` | Electron 45, electron-builder 26, `yaml`. סקריפטים: `start`, `test` (`node --test`), `build:go2rtc`, `dist`. electron-builder אורז את `bin/go2rtc*` ואת `third_party/` כ-extraResources. יעדים: NSIS (עם בחירת תיקייה) ו-portable. |
| `src/main.js` | תהליך ראשי. טוען/שומר `config.json` (כתיבה אטומית דרך `.tmp`), מאתר את `go2rtc.exe` (`resources/bin` כשארוז, `<repo>/bin` בפיתוח), מריץ את go2rtc על פורט 11984, יוצר חלון 1400x860 בלי תפריט (F11 מסך מלא, F12 DevTools). רושם IPC: `status`, `config:get`, `config:saveView`, `config:saveCameras`, `ptz`, `xiaomi:login`, `xiaomi:users`, `xiaomi:devices`, `openLog`, `openDataDir`. מופע יחיד (single instance lock). עוצר את go2rtc לפני יציאה. |
| `src/preload.js` | חושף `window.api` עם הפונקציות של ה-IPC בלבד (contextIsolation פעיל, בלי nodeIntegration). |
| `src/go2rtc.js` | מחלקת `Go2rtc`: כותבת את `go2rtc-auth.yaml` (אם חסר) ואת `go2rtc-streams.yaml`, מריצה `go2rtc -c auth -c streams`, מעבירה stdout/stderr ליומן, ממתינה עד ש-`/api` עונה (10 שניות), עוצרת (kill ואחרי 3 שניות SIGKILL). כוללת לקוח HTTP מינימלי עם Basic Auth מתוך ה-URL. |
| `src/streams.js` | פונקציות טהורות: `sourcesFor(cam)` בונה כתובות sd/hd לכל סוג, `isComplete` מסנן מצלמות חסרות, `buildStreams` מחזיר `{id, id_hd}` ומדלג על מצלמה שבורה בלי להפיל את האחרות, `buildGo2rtcConfig` בונה את קובץ ההגדרות (API רק על localhost). |
| `src/ptz.js` | `ptzRequest(cam, direction, playingHd, localBaseUrl)` מחזיר `{baseUrl, path}` לפקודת ההזזה, כולל היפוך כיוונים ותמיכה בסוג `remote`. |
| `src/renderer/index.html` | RTL בעברית. סרגל עליון (תצוגות, מסך מלא, "הגדרות מצלמות"), `#grid`, חלון הגדרות, חלון התחברות לשיומי. CSP מגביל חיבורים ל-127.0.0.1. |
| `src/renderer/app.js` | כל הממשק. `LAYOUTS`: `1`, `1x2`, `2x2`, `1+3`, `1+5`, `2x3`, `3x3` (שטחים כ-`[row, col, rowSpan, colSpan]`). רינדור הרשת, משבצת עם נגן, שם, שורת מצב, בחירת מצלמה, כפתור הגדלה, גרירה להחלפה, לחיצה כפולה להגדלה, Esc לחזרה. חיצי PTZ. חלון הגדרות עם `FIELDS` לכל סוג, הוספה/מחיקה/סידור מצלמות. זרימת ההתחברות לשיומי (login/captcha/verify, טעינת מכשירים לפי אזור). |
| `src/renderer/player.js` | רכיב `<cam-player>` שיורש מ-`VideoRTC`, במצב MSE, מושתק, ושולח אירועי `cam-status` (loading/playing/error). |
| `src/renderer/vendor/video-rtc.js` | הנגן של go2rtc, ללא שינוי (MIT). |
| `src/renderer/styles.css` | עיצוב כהה. הרשת ב-`direction: ltr` כדי שסדר המשבצות יתאים לאייקונים. סרגל המשבצת וחיצי ה-PTZ מופיעים רק במעבר עכבר. |
| `test/streams.test.js` | 9 בדיקות (`npm test`): כתובות ריולינק עם קידוד סיסמה, עדשה 2 של שיומי, `p2p=server`, אתר מרוחק, דילוג על מצלמה חסרה, API רק על localhost, PTZ מקומי/מרוחק/מושבת והיפוך. |
| `scripts/build-go2rtc.sh` | משכפל go2rtc v1.9.14, מחיל את שני ה-patches (`git apply --check` ואז `git apply`), ובונה `bin/go2rtc.exe` ל-Windows x64 (או `TARGET=native` למערכת הנוכחית). דורש Go 1.24. |
| `third_party/go2rtc/go2rtc-xiaomi-control.patch` | מ-homebridge-xiaomi-go2rtc. מוסיף `POST /api/xiaomi/command` (נוגע ב-`internal/streams/stream.go`, `internal/xiaomi/xiaomi.go`, `main.go`, `pkg/xiaomi/cloud.go`, `pkg/xiaomi/miss/*`). |
| `third_party/go2rtc/go2rtc-xiaomi-remote.patch` | חיבור דרך שרתי CS2 (`internal/xiaomi/xiaomi.go`, `pkg/xiaomi/miss/client.go`, קובץ חדש `pkg/xiaomi/miss/cs2/server.go`). |
| `third_party/go2rtc/README.md`, `LICENSE.*` | מקור התיקונים ורישיונות (כולם MIT). |
| `site-server/go2rtc.example.yaml` | דוגמת הגדרה ל-go2rtc באתר מרוחק. |
| `.github/workflows/build-windows.yml` | "Build Windows app": ידני (`workflow_dispatch`) או על תגית `v*`. על `windows-latest`: Go 1.24, Node 22, בניית go2rtc, `npm ci`, `npm test`, electron-builder, העלאת `dist/*.exe` כ-artifact בשם `camera-collector-windows`. |
| `.gitattributes` | `* text=auto eol=lf` ו-`*.patch -text`. **חובה** כדי שה-patches לא יישברו ב-Windows. |
| `.gitignore` | `node_modules/`, `dist/`, `bin/`, יומנים, וקבצי הגדרות מקומיים. |
| `README.md` | הוראות למשתמש בעברית. |

---

## 7. בנייה, התקנה והרצה

### דרך GitHub Actions (מומלץ)

1. GitHub ← Actions ← "Build Windows app" ← Run workflow (על `claude/project-thread-im1b10`).
2. בסיום מורידים את ה-artifact `camera-collector-windows`: קובץ התקנה וגרסה ניידת.

### בנייה ידנית (Node.js 22, Go 1.24, Git Bash)

```bash
npm install
bash scripts/build-go2rtc.sh        # bin/go2rtc.exe עם שני התיקונים
npm start                           # הרצה בפיתוח
npm test
npm run dist                        # dist/*.exe
```

בפיתוח על Linux/macOS: `TARGET=native bash scripts/build-go2rtc.sh`.

### אצל עמי

- הקבצים כבר בתיקייה `C:\Users\emanu\Documents\camera-collector` (גרסה 0.1.0 מריצה `48306068281`).
- בהפעלה ראשונה: SmartScreen ← "More info" ← "Run anyway". חומת האש של Windows תשאל על go2rtc: לאשר (נדרש לחיבור CS2).
- התיקייה הזו מאושרת לגישה מהמחשב של עמי. כדי להעתיק לשם בנייה חדשה צריך Remote Control (כך זה נעשה בפעם הקודמת).

### הגדרה ראשונית (בתוך האפליקציה)

1. "הגדרות מצלמות" ← "+ ריולינק" ארבע פעמים (ערוצים 1-4 של ה-NVR, אותה כתובת IP).
2. "+ ריולינק" למצלמה האלחוטית: כתובת ה-IP שלה, ערוץ 1.
3. "+ שיומי" ← "בחר מצלמה מחשבון שיומי" ← התחברות ← אזור `de` ← בחירת המצלמה. לסמן "ברשת אחרת", עדשה 1, "הצג חיצי הזזה".
4. "+ שיומי" שוב לאותו מכשיר: עדשה 2, "ברשת אחרת", בלי חיצים.
5. "שמור והתחבר מחדש" ← לבחור תצוגה (למשל 1+5 או 6).

---

## 8. היכן מוגדרים פרטי גישה (בלי ערכים)

- סיסמאות ריולינק/RTSP/אתר מרוחק: `%APPDATA%\Camera Collector\config.json` במחשב של עמי.
- טוקן חשבון שיומי: `%APPDATA%\Camera Collector\go2rtc-auth.yaml`.
- go2rtc באתר מרוחק (אם יוקם): `go2rtc.yaml` על אותו מחשב (שם משתמש וסיסמה ל-API ול-RTSP).
- במאגר ובמסמך הזה אין שום סיסמה. אין secrets ב-GitHub Actions.

---

## 9. בעיות ידועות וסיכונים

- PTZ ו-CS2 לא נבדקו על הדגם של עמי (ראה סעיף 4).
- הקוד של ריולינק מניח שמות נתיב `h264Preview_0N_sub/main`. במצלמות 4K/H.265 ייתכן שזרם ה-main ב-H.265 לא יתנגן ב-MSE של Chromium. במקרה כזה אפשר לנסות `pathPrefix` אחר או להוסיף `#video=h264` (המרה ב-go2rtc, דורש ffmpeg שלא מצורף כרגע).
- `video-rtc.js` משתמש ב-MSE בלבד. אין fallback ל-WebRTC.
- אין עדכון אוטומטי. כל גרסה חדשה דורשת בנייה והחלפת קבצים.
- ה-Artifacts ב-GitHub פגים אחרי 90 יום.
- go2rtc לא מופעל מחדש אוטומטית אם הוא קורס באמצע. רק שמירה בהגדרות או הפעלה מחדש של האפליקציה מעלים אותו שוב.

---

## 10. צעדים הבאים מומלצים

1. לבקש מעמי להתקין, להגדיר לפי סעיף 7, ולדווח מה עובד. אם משהו לא עובד, לבקש את `go2rtc.log` (קישור "יומן חיבורים").
2. לברר את דגם מצלמת השיומי, דגם ה-NVR ודגם הריולינק האלחוטית, ואיפה המחשב נמצא.
3. לפי התוצאות: לתקן כיווני PTZ, לטפל ב-CS2 (או להקים go2rtc + Tailscale בבית השני), ולהוסיף Tailscale אם המחשב לא באתר ה-NVR.
4. שיפורים אפשריים: הפעלה מחדש אוטומטית של go2rtc כשהוא קורס, ענף `main`, מספר גרסה עולה (`package.json`) בכל בנייה.

---

## 11. מקורות ומידע תפעולי

- מאגר: https://github.com/amischreibman/camera-collector (ענף ברירת מחדל `claude/project-thread-im1b10`, אין `main`, לא היו PRs לפני המסמך הזה).
- קומיטים: `4f89fa6` (האפליקציה), `bd451ca` (gitattributes), `b0cfd1c` (חיבור CS2).
- ריצות Actions: `48300224196` (נכשלה, CRLF), `48300364474` (גרסה 1), `48306068281` (גרסה 2, הנוכחית).
- go2rtc: https://github.com/AlexxIT/go2rtc (v1.9.14)
- תיקון PTZ: https://github.com/moguennouni/homebridge-xiaomi-go2rtc
- תיקון CS2: https://github.com/genosajd/xiaomi-pc-view
- העדפות עבודה של עמי: לענות בעברית, לפנות אליו בלשון זכר, הערות בקוד באנגלית, תשובות ענייניות בלי תוספות.

</div>
