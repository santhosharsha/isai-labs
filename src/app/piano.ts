const samples = ['C3', 'Fs3', 'C4', 'Fs4', 'C5'];
let buffers: Promise<AudioBuffer[]> | undefined;

export function loadSamples(audio: AudioContext): Promise<AudioBuffer[]> {
  return (buffers ??= Promise.all(
    samples.map(async (name) => {
      const response = await fetch(new URL(`piano/${name}.mp3`, document.baseURI));
      if (!response.ok) throw new Error('Piano sample unavailable');
      return audio.decodeAudioData(await response.arrayBuffer());
    }),
  ).catch((error) => {
    buffers = undefined;
    throw error;
  }));
}

// Pitch is the number of semitones above C3.
export function soundNote(
  audio: AudioContext,
  buffers: AudioBuffer[],
  pitch: number,
  start: number,
  end: number,
  volume = 1,
): void {
  const sample = Math.max(0, Math.min(buffers.length - 1, Math.round(pitch / 6)));
  const source = audio.createBufferSource();
  source.buffer = buffers[sample];
  source.playbackRate.value = 2 ** ((pitch - sample * 6) / 12);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.setValueAtTime(volume, Math.max(start, end - 0.08));
  gain.gain.linearRampToValueAtTime(0, end);
  source.connect(gain).connect(audio.destination);
  source.start(start);
  source.stop(end);
}
