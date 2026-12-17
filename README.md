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

The [isaiLabs Google Sheet](https://docs.google.com/spreadsheets/d/1FOyjHsbZ1Xf_pgLooHjTWGKchwrTHloonSHV2c9OXms/edit#gid=0) is read on each page load. Keep the five required column headings and use a date cell and a unique `Day N` for each class. Add a Drive smart chip, a hyperlink, or a plain HTTPS URL to the Link column. The app reads the OpenDocument spreadsheet export on refresh to retrieve the link stored in that cell. The bundled lessons are an offline fallback.

Recording, Recap, and Homework always appear. Give any extra sheet column a unique header and select it using the **Configure columns** icon in the table header. Each browser remembers its own choices. Use the **Refresh classes** icon beside it to reload the sheet.

`src/app/lesson.ts` defines the lesson model and date formatting. `src/app/lesson.service.ts` supplies the lessons, sorts them by date, and searches the day, date, recap, homework, and recording availability.
