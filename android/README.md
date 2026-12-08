# Poker for Android

The Poker games as a real Android app. They run fully offline, and settings, saved games and results stay on the phone.

## Install or update
GitHub builds the app every time the game or this folder changes.

1. On your phone, open **https://github.com/mtyoung99/Poker/releases/latest**.
2. Tap **Poker.apk** to download it, then open it.
3. The first time, Android asks you to allow installs from your browser. Allow it, then tap **Install**.

Later builds install over the old one and keep your progress.

## How it works
The game is the web app at the top of the repo. The build copies `index.html`, `js/` and `fonts/` into the app (`build/generated/web/www`), and `MainActivity.kt` shows it in a WebView with the back button and long-press shortcuts for each game.

The signing key (`app/poker.keystore`) is kept in the repo so that every build can update the installed app. That's fine for a personal app. It would need to move to a private GitHub secret before publishing on the Play Store.
