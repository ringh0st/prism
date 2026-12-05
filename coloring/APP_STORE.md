# My Pals Coloring Book on the App Store

The coloring book as an iPhone and iPad app: the same book as lumipals.app/coloring, packaged with Capacitor
(`coloring/ios`, its own small `coloring/package.json` for the Capacitor tools; the packages come from the repository
root). Everything works offline and nothing leaves the device, so it fits Apple's **Kids** category.

- App name on the store: **My Pals: Coloring for Kids** (30 characters at most)
- Name under the icon: **My Pals**
- Bundle id: `app.lumipals.coloring`
- Built and uploaded to TestFlight by GitHub (Actions → **Coloring book iOS** → Run workflow)

## 1. One-time setup (about 15 minutes)

1. **Register the app's id.** developer.apple.com → Certificates, Identifiers & Profiles → **Identifiers** → **+** →
   App IDs → App → Description `My Pals Coloring`, Bundle ID **Explicit** `app.lumipals.coloring` → Continue → Register.
   No capabilities need ticking.
2. **Create the app in App Store Connect.** Apps → **+** → New App:
   - Platform **iOS**, Name **My Pals: Coloring for Kids**, Primary language English (U.S.)
   - Bundle ID **app.lumipals.coloring**, SKU `mypals-coloring`, User Access **Full Access**
3. **Add the four GitHub secrets to the `prism` repository** (Settings → Secrets and variables → Actions →
   New repository secret). Use exactly the same values as in the `slime-merge` repository:
   `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`.
4. **Build:** GitHub → `prism` → Actions → **Coloring book iOS** → Run workflow (Mac: `macos-15` if `macos-latest`
   waits too long). The build appears in TestFlight after Apple processes it (5–30 minutes).

## 2. The store page

**Subtitle** (30): `Color, draw and bring Pals alive`

**Promotional text:**
Color cute Pals with a tap, draw with real-feeling crayons, and watch your Pal jump off the page when it's done!

**Description:**
```
A cozy coloring book for little artists, ages 3 and up.

COLOR WITH A TAP
Pick a crayon and tap: the color spreads right inside the lines, with a soft scribble and a little musical note. Little fingers can slide across the picture to color as they go.

YOUR PAL COMES ALIVE
Finish a page and your Pal jumps off the paper, spins with joy and lands with hearts and sparkles. Then it stays alive on the page, blinking and breathing.

A REAL BOOK
Flip through a spiral book of 60 Pals: puppies, foxes, dragons, unicorns, a baby kraken and many more. Older kids get the Big Pals book with tiny details and mandalas, a paint mode and three crayon sizes.

DRAW ANYTHING
A blank pad with waxy crayons, glitter, a bucket fill, shapes, picture stickers and Pal stickers. Try the magic mirror: draw on one side and it appears on the other, perfect for butterflies and faces.

MADE FOR iPAD AND APPLE PENCIL
Press harder for a thicker, darker crayon line, and rest your hand on the screen while you draw.

HANG YOUR ART
Every picture goes up on the wall in your room: My Drawings and My Pals. A drawing replays itself when you open it again.

CALM AND SAFE
- No ads, no accounts, no in-app purchases
- Nothing leaves the device; works offline
- Gentle sounds, a quiet lullaby and a night mode
- Saving or sharing a picture asks a grown-up first

From Rinimini Games, the makers of Lumipals.
```

**Keywords** (100): `coloring,kids,toddler,drawing,crayon,paint,preschool,cute,animals,book,art,doodle,glitter,ipad,pencil`

**Support URL:** `https://lumipals.app/coloring/` · **Marketing URL:** `https://lumipals.app/` ·
**Privacy Policy URL:** `https://lumipals.app/coloring-privacy.html`

**Category:** Primary **Education**, secondary **Entertainment**. Then, under App Information → **Kids**: tick
**Made for Kids**, age band **Ages 5 and Under** (or 6–8; choose one). Apple reviews kids' apps more strictly; this app
follows the rules: no ads, no tracking, no links out without the grown-ups question, no purchases.

**Copyright:** `2026 Rinimini Games`

## 3. Answers Apple asks for

**Age rating:** answer **None / No** to everything (no violence, no mature themes, no web access, no user-generated
content shared with others, no messaging, no gambling, no contests). Result: **4+**.

**App Privacy:** **Data Not Collected.** The app stores pictures only on the device and sends nothing anywhere.

**Encryption:** already answered in the app (`ITSAppUsesNonExemptEncryption` = NO).

**App Review notes:**
```
A coloring book for young children. No account, no purchases, no ads, no network use: everything stays on the device.
Saving or sharing a picture (the share button on a page or drawing) first asks a grown-up a times-table question (parental gate), then opens the iOS share sheet.
Try: tap the little book on the desk, choose a Pal, pick a crayon and tap the picture. Color every part to see the Pal come alive.
```

## 4. Screenshots

Ready-made in `coloring/store/` (JPEG): `iphone-6.9/` (1320×2868), `iphone-6.3/` (1206×2622) and `ipad-13/` (2064×2752), plus the icon `app-icon-1024.png` (drawn in `app-icon.svg`).
Upload each folder to its size under **Previews and Screenshots** (the iPad size is needed because the app runs on iPad).
