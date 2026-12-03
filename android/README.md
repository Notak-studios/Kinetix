# Kinetix for Android

This repo turns the Kinetix mobile web app (`www/index.html`, a copy of `mobile.html`) into an Android app.
GitHub builds the APK for you automatically, so you do not need Android Studio.

## Get your APK

1. Create a new empty repository on GitHub (for example `kinetix-android`).
2. In this folder, run:

   ```
   git init
   git add .
   git commit -m "Kinetix Android"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/kinetix-android.git
   git push -u origin main
   ```
3. Open the **Actions** tab on GitHub and wait for **Build Android APK** to finish (about 5 minutes).
4. Open the **Releases** section of your repo and download `kinetix.apk`.
5. Copy it to an Android phone, open it, and allow "install unknown apps" when asked.

You can also run the build by hand any time: **Actions > Build Android APK > Run workflow**.

## Updating the app

The workflow copies `website/mobile.html` into `www/index.html` automatically, so you only edit the website copy. A new build and release are created.
If you publish a forced update from the Kinetix admin panel, set `const BUILD=` in `www/index.html`
to the new version number first, or people will stay stuck on the update screen.

## Notes

- The app needs an internet connection (it talks to Supabase).
- This builds a debug APK, which installs fine on phones. Publishing to the Play Store needs a signed release build.
