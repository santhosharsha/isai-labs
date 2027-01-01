// Sarali and Janta Varisai, Isai Labs Chennai, Karthikeyan, pp. 2–15.
// Each group is one eight-slot line. Ṡ is upper Sa and a comma extends the previous note.
const sarali = [
  'SRGMPDNṠ ṠNDPMGRS',
  'SRSRSRGM SRGMPDNṠ ṠNṠNṠNDP ṠNDPMGRS',
  'SRGSRGSR SRGMPDNṠ ṠNDṠNDṠN ṠNDPMGRS',
  'SRGMSRGM SRGMPDNṠ ṠNDPṠNDP ṠNDPMGRS',
  'SRGMP,SR SRGMPDNṠ ṠNDPM,ṠN ṠNDPMGRS',
  'SRGMPDSR SRGMPDNṠ ṠNDPMGṠN ṠNDPMGRS',
  'SRGMPDN, SRGMPDNṠ ṠNDPMGR, ṠNDPMGRS',
  'SRGMPMGR SRGMPDNṠ ṠNDPMPDN ṠNDPMGRS',
  'SRGMPMDP SRGMPDNṠ ṠNDPMPGM ṠNDPMGRS',
  'SRGMP,GM P,,,P,,, GMPDNDPM GMPGMGRS',
  'Ṡ,NDN,DP D,PMP,P, GMPDNDPM GMPGMGRS',
  'ṠṠNDNNDP DDPMP,P, GMPDNDPM GMPGMGRS',
  'SRGRG,GM PMP,DPD, MPDPDNDP MPDPMGRS',
  'SRGMP,P, DDP,MMP, DNṠ,ṠNDP ṠNDPMGRS',
];

const alphabet = 'SRGMPDNṠ';
const paired = 'SSRRGGMM';
// Each Janta pattern moves through five ascending and five descending four-note groups.
function jantaLines(pattern: string): string {
  const lines: string[] = [];
  for (const direction of [alphabet, [...alphabet].reverse().join('')]) {
    for (let start = 0; start < 5; start++) {
      const transpose = (line: string) =>
        line.replace(/[SRGM]/g, (symbol) => direction[start + alphabet.indexOf(symbol)]);
      if (pattern) lines.push(transpose(pattern));
      lines.push(transpose(paired));
    }
  }
  return lines.join(' ');
}

const janta = [
  'SSRRGGMM PPDDNNṠṠ ṠṠNNDDPP MMGGRRSS',
  ...[
    '',
    'SSRRGGRR',
    'SSRSSRSR',
    'SSRRGSRG',
    'SS,RR,GG',
    'S,SR,RGG',
    'SSSRRRGG',
    'S,RG,SRG',
    'SR,G,SRG',
    'S,R,GSRG',
    'SSMMGGRR',
  ].map(jantaLines),
];

function exercise(name: string, score: string, pairedNotes: boolean) {
  const slots = [...score.replaceAll(' ', '')];
  const degrees: number[] = [];
  const events: { start: number; length: number; accent: boolean }[] = [];
  slots.forEach((symbol, index) => {
    if (symbol === ',') {
      degrees.push(degrees[index - 1]);
      events[events.length - 1].length++;
    } else {
      degrees.push(alphabet.indexOf(symbol));
      events.push({
        start: index,
        length: 1,
        accent: pairedNotes && index % 2 === 1 && slots[index - 1] === symbol,
      });
    }
  });
  return { name, slots, degrees, events };
}

export const exercises = [
  ...sarali.map((score, i) => exercise('Sarali Varisai ' + (i + 1), score, false)),
  ...janta.map((score, i) => exercise('Janta Varisai ' + (i + 1), score, true)),
];
