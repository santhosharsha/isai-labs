# isaiLabs

A local music class archive built with Angular 21 and Tailwind CSS 4. The standalone application runs in the browser without a sign-in. Recording links open the original videos in Google Drive, which controls each video’s access.

## Run locally

Use Node.js 22.12.0 or another Angular 21-compatible version and npm. The npm scripts use the project-local Angular CLI.

```sh
npm ci
npm start
npm test
npm run build
```

Open http://localhost:4200 after starting the app. Tests run once in a simulated browser. The production build is in `dist/isai-labs/browser`.

## Lesson data

The [isaiLabs Google Sheet](https://docs.google.com/spreadsheets/d/1FOyjHsbZ1Xf_pgLooHjTWGKchwrTHloonSHV2c9OXms/edit#gid=0) is read on each page load. Keep the five required column headings and use a date cell and a unique `Day N` for each class. Paste a full HTTPS recording URL as plain text in the Link column for new recordings. Google's public sheet feed exposes the display text of smart chips without their underlying URLs, so `src/app/class-lessons.ts` preserves the existing Drive links and supplies saved lessons when the sheet is unavailable.

Recording, Recap, and Homework always appear. Give any extra sheet column a unique header and select it using the **Configure columns** icon in the table header. Each browser remembers its own choices. Use the **Refresh classes** icon beside it to reload the sheet.

`src/app/lesson.ts` defines the lesson model and date formatting. `src/app/lesson.service.ts` supplies the lessons, sorts them by date, and searches the day, date, recap, homework, and recording availability.
