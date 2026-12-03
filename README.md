# Kinetix 2

Everything for the Kinetix 2 update, ready for kinetixonline.space.

| Folder | What it is |
|---|---|
| `website/` | Upload this folder as the website. `index.html` is the homepage (Home, Download, About), `app.html` is the desktop app, `mobile.html` is the phone app. |
| `supabase/kinetix-update.sql` | Database update. **Already applied** to the kinetix Supabase project; kept for reference. |
| `android/` | The Android app (Capacitor). GitHub Actions builds `kinetix.apk` on every push that changes `android/` or `website/mobile.html` and publishes it under **Releases**. |
| `source/` | The code split into parts. Edit files in `src/`, then run `python3 build.py` to rebuild `app.html` and `mobile.html` together. |

## What's new

- **Server customization**: owners open the server name menu, then **Server settings**. There you can change the icon, banner image or color, description, welcome message and accent color, and mark the server public. You can also rename, reorder, re-categorize and delete channels and categories; create colored roles and give them to members; set nicknames and kick people; and list, copy and revoke invites. Members can **Leave server** from the same menu.
- **Roles in chat**: names take their top role's color, and the member list is grouped by role, then Online, then Offline.
- **Staff panel v2**: live overview with animated counters and a "Needs attention" list, Ctrl+K search, bulk select on Users (review, ban and unban in one go), CSV export (users, servers, audit log), report filters and search, sortable servers, a new **Badges** tab to award a badge to many usernames at once, and a searchable audit log.
- **Kinetix Mods** (🧩 button in the server rail): 18 built-in plugins: Markdown, Spoilers, Clickable links, Image previews, Big emoji, Emoji shortcodes, Double-click to quote, Character counter, Confetti, Keyboard sounds, Rainbow mentions, Lava lamp, Hide avatars, Focus mode, Night shift, 24-hour clock, Unread count in tab and Desktop notifications. There's also **QuickCSS** for your own styles. Pasting in outside JavaScript is left out on purpose, because that's the classic "paste this to get a free badge" account-stealing trick.
- **Messages**: tighter spacing within a group. Rest the mouse on a message for 2.5 seconds and a row of quick reactions plus **+** slides open; move away and it folds back. The message box now does multiple lines (Shift+Enter) and has a send button.
- **Animations** almost everywhere: server icons, channel switching, member list, dialogs opening *and* closing, reactions popping, the settings save bar, staff tables and cards, the login card and the voice speaking ring. "Reduce motion" in Appearance switches them all off.
- **Mobile build** (`mobile.html`): swipe right for servers and channels, swipe left for members, long-press a message for reactions, copy, quote and report. Dialogs open as bottom sheets and the Android back button works. Phones that open `app.html` are sent to `mobile.html` automatically (add `?desktop=1` to stay on desktop).
- **Homepage** with Home, Download and About tabs, in a Discord-style layout with Kinetix's own branding and text.

## Going live (about 15 minutes)

1. **Database**: already done (migration `kinetix2_server_customization` on the kinetix project). Sign-up checks passwords against the free HaveIBeenPwned leak list in the app itself (only the first 5 characters of the password's hash are sent, never the password). Also set **Authentication > Providers > Email > Minimum password length** to 8 in Supabase, which is free.
2. **Login links**: Supabase, then **Authentication > URL Configuration**. Set **Site URL** to `https://kinetixonline.space/app.html` and add `https://kinetixonline.space/**` under Redirect URLs. Otherwise sign-up confirmation emails point to the wrong place.
3. **Website** (free, no VPS needed): in Cloudflare, go to **Workers & Pages**, then **Create**, then **Pages**, then **Connect to Git**, pick this repo, leave the build command empty and set the output directory to `website`. Every push then updates the site automatically. Then use **Custom domains** to add `kinetixonline.space` and follow the DNS steps it shows at your domain registrar. Netlify and GitHub Pages work the same way.
4. **APK**: the build runs by itself (**Actions** tab). The homepage download button points to the latest release. Release downloads only work for everyone if this repo is **public**; if it stays private, upload `kinetix.apk` into `website/` and change `const APK_URL=` in `website/index.html` to `kinetix.apk`.
5. **Tell everyone**: these files are build **2**. Open the staff panel, then **Updates**, and publish an update titled for example "Kinetix 2". Leave *Force* off unless you want everyone refreshed right away.

## Voice calls

Voice uses free STUN servers only. Most calls connect, but people on strict networks (some mobile data, school or office Wi-Fi) may need a TURN relay: either a paid service (Cloudflare Calls, Metered, Twilio) or a small VPS running coturn. Add it to `const ICE=` in `source/src/core.js` and rebuild.
