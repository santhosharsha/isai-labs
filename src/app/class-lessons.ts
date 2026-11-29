import type { Lesson } from './lesson';

// From the isaiLabs Google Sheet, Sheet1!A2:E6.
export const classLessons: readonly Lesson[] = [
  {
    day: 1,
    date: '2026-11-14',
    recordingUrl: 'https://drive.google.com/file/d/10NX9mAu0U77Sz-Lz1B519QfVHuIkSvef/view',
    recap: 'Voice Production\nFrequency, Amplitude, Semitone\nSpeech vs Singing',
    homework: 'Listen to Mosquito frequency and understand\nBalloon',
  },
  {
    day: 2,
    date: '2026-11-15',
    recordingUrl: 'https://drive.google.com/file/d/1BeiJbj2uqZbGpbuS7SXBdyzDh-iy2HOm/view',
    recap:
      'Types of instruments\nShruthi & Thalam\nHome notes & Root notes\nSa Pa Sa\nTanpura droid\nSaptaswaram - 7 notes',
    homework: 'Listen to Tanpura droid for 15-20 mins daily',
  },
  {
    day: 3,
    date: '2026-11-21',
    recordingUrl: 'https://drive.google.com/file/d/1hugYyvKOjVz__sGs8HNge-gUViLhW66O/view',
  },
  {
    day: 4,
    date: '2026-11-22',
    recordingUrl: 'https://drive.google.com/file/d/1hmITa-hmhTQPymrCsg0raA_ttZ2ClJB8/view',
    recap: 'guitar tuna app',
    homework: 'use guitar tuna CDE\nPitch blending',
  },
  {
    day: 5,
    date: '2026-11-28',
    recordingUrl: 'https://drive.google.com/file/d/1QE8xMC7CALky8_Z0FgAwLH_mH2MVy1no/view',
    recap: 'Discussed about breathing',
    homework:
      '1. Cheast breahthing or abdoman breathing\n2. Sing and sustain notes - to be in bell shape\n3. Do run or claim steps and sustain a note',
  },
];
