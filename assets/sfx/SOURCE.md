# Combat sound effects

These mono PCM WAV files were decoded from the Nintendo DS ADPCM samples in
`dat/snd/sound_data.sdat` from `Digimon World - Dawn (USA).nds`, bank
`WAVE_SE00`. They can be regenerated with `npm run extract:combat-sfx`.

| File | Source sample | Use |
| --- | --- | --- |
| `combat-hit.wav` | SWAV 2, played by SE00 program 3 (`se003`) | Normal impact |
| `combat-critical.wav` | SWAV 3, played by SE00 program 4 (`se004`) | Critical impact |
| `combat-guard.wav` | SWAV 0, played by SE00 program 0 (`se000`) | Guard/block |

`music-sfx.js` plays these effects independently from the music tracks.
