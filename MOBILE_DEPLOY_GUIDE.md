# Spotty — Android App & Cloud Production Deployment Guide

## 1. Deploy the Backend with Cloud PostgreSQL (Vercel / Railway / Render)

1. Provision a PostgreSQL database (Vercel Postgres / Prisma Postgres / Neon / Supabase / Railway).
2. Set environment variables on your host (see [.env.example](.env.example)):
   - `DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/spotty?sslmode=require"`
   - `CRON_SECRET="<random-secret>"`
   - `FIREBASE_SERVICE_ACCOUNT_JSON="<single-line-firebase-admin-json>"`
3. Generate the PostgreSQL Prisma Client and push the schema:
   ```bash
   npx prisma generate --schema=prisma/schema.postgres.prisma
   npx prisma db push --schema=prisma/schema.postgres.prisma
   ```
4. Deploy with `npm run build:cloud` as your build command. `vercel.json` automatically configures `/api/cron/monitor` to run every 5 minutes in the background.

---

## 2. Enable Background FCM Push Notifications (Android)

1. Open [Firebase Console](https://console.firebase.google.com/) → Create/Select a project → Add an **Android app** with package name `com.spotty.cinema`.
2. Download `google-services.json` and place it at:
   - `android/app/google-services.json`
   *(Note: `android/app/build.gradle` already detects `google-services.json` automatically and applies `com.google.gms.google-services`.)*
3. In Firebase Console → **Project Settings → Service Accounts → Generate new private key**, minify the downloaded JSON to a single line, and set it as `FIREBASE_SERVICE_ACCOUNT_JSON` on your backend host.

---

## 3. Connect Your Hosted URL & Build APK / Play Store Bundle (`.aab`)

Point Capacitor at your deployed HTTPS backend URL (or local LAN IP while testing) and sync Android:

```powershell
$env:CAPACITOR_SERVER_URL="https://your-spotty-domain.vercel.app"
npx cap sync android
```

Then build the signed Android App Bundle (`.aab` for Google Play Console) and installable APK:

```powershell
$env:JAVA_HOME="C:\Program Files\Java\jdk-21.0.11"
cd android
.\gradlew.bat assembleDebug assembleRelease bundleRelease
```

### Build Outputs
- **Installable Debug APK:** `android/app/build/outputs/apk/debug/app-debug.apk`
- **Signed Release APK:** `android/app/build/outputs/apk/release/app-release.apk`
- **Google Play App Bundle (`.aab`):** `android/app/build/outputs/bundle/release/app-release.aab`

> **Release Signing Note:** Replace `android/spotty-upload-key.jks` and `android/keystore.properties` (see `android/keystore.properties.example`) with your own private production upload keystore password before publishing to Google Play.
