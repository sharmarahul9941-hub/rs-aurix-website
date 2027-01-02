# RS AURIX website

The public website of RS AURIX: home page, privacy policy and account deletion page.

## Changing the videos

Open `videos.txt`, tap the pencil, change the lines, then Commit changes. One video in each line:

    YouTube link | Title | Length

The website updates in 1 to 10 minutes.

## Changing the website from the phone

In the Admin app open More, then Website. What is saved there is kept in Firebase and `web.js` puts it into the page. The text in `index.html` is the original, shown when nothing is changed or Firebase cannot be reached. Videos set in the app are used instead of `videos.txt`.

## AURIX Studio

`studio/app` is made from the Android app, do not edit it by hand. After a new Studio version: `python3 tools/make-studio.py <app/src/main/assets of the aurix-studio branch>`. The script stops if a line it changes is no longer there.

`web.js` is on every page, with the name of the page in `data-page`. It can change any words, picture, colour and the order of the sections. A changed line is found by its original words, so when the original in the HTML is rewritten, that change no longer applies. Keep `SKIP` in `web.js` the same as `WSKIP` in `site.js` of the Admin app.

## Student login (learn/)

`learn` is the student app in the browser, made from the Android app. Do not edit it by hand. After a new student app: `python3 tools/make-learn.py <app/src of the rs-aurix branch>`. What only the website has is in `tools/learn-web.js` and `tools/learn.css`.
