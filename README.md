# Poker

Texas Hold'em, Omaha, Five-Card Draw and Seven-Card Stud for my phone, against computer players. Cash games or tournaments, no limit, pot limit or fixed limit, three difficulty levels, a coach that suggests a move and explains why, practice hands, sound, styles and results tracking. Works offline.

Play: https://mtyoung99.github.io/Poker/

Android app: https://github.com/mtyoung99/Poker/releases/latest (download Poker.apk on the phone and open it).

## How it's organised
```
index.html          page and styles
js/cards.js         cards, hand ranking, win chances
js/engine.js        the table: blinds, antes, betting rounds, the draw, side pots, showdown
js/bots.js          computer players (six personalities, three skill levels)
js/coach.js         the coach and the scripted practice hands
js/app.js           screens: home, setup, table, menu, rules, style, results
js/settings.js      saved settings and small helpers
js/sound.js         sound effects and music (generated, no audio files)
sw.js               offline support (bump CACHE with every update)
android/            the Android app: shows the web app from inside the APK
test/               node test/cards.test.js, engine.test.js, lessons.test.js (rules); ui.js (screenshots, needs Playwright)
tools/icons.js      draws the icons
```
