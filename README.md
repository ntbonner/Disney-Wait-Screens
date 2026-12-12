# Resort Wait Sign (DIY)
Single-file TV display: index.html (plain ES5 + -webkit- CSS, no dependencies) - built to run on Android 4.4 WebView (Chromium 30/33).
Data: https://api.themeparks.wiki/v1 ("Powered by ThemeParks.wiki" credit is on screen, as their terms require).

Params: parks=mk,epcot,hs,ak  rotate=25  refresh=5  sort=wait|name  closed=1|0  nowait=0|1  meets=0|1
        cols=2-4  clock=12|24  tz=eastern|central|mountain|pacific  title=Text  fx=1|0  api=URL
Remote: Left/Right = prev/next park, OK/Enter = pause.
Example: index.html?parks=mk,epcot&rotate=30&fx=0

Tested: acorn ecmaVersion 5 parse OK; rendered live in Chromium 31.0.1600.0 (r217378, 2013 build, same era as KitKat WebView)
and in current Chrome. Eastern-time math checked hour-by-hour 2025-2030 against Intl (0 mismatches).

TLS on Android 4.4 (checked against AOSP android-4.4.4_r1 cacerts):
  api.themeparks.wiki  -> GTS WE1 -> GTS Root R4 -> GlobalSign Root CA  : trusted
  *.github.io          -> Let's Encrypt -> ISRG Root X1                 : NOT trusted
  *.netlify.app        -> DigiCert Global Root G2                       : NOT trusted
  *.vercel.app, *.web.app/firebaseapp.com, *.workers.dev, raw(cdn).githack.com : trusted
  *.pages.dev          -> varies per project (Let's Encrypt or Google)  : unreliable

Files: screenshot.png (MK, current Chrome), shot_*.png, shot_chromium31_*.png (old-Chromium renders), sample API JSON.
