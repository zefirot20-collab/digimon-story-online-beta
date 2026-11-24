"""Extract selected original battle effects from Dawn's SE00 SWAR bank."""
from __future__ import annotations

import struct
import wave
from pathlib import Path

import ndspy.rom
import ndspy.soundArchive

ROOT = Path(__file__).resolve().parents[1]
ROM = ROOT / "Digimon World - Dawn (USA).nds"
OUTPUT = ROOT / "assets" / "sfx"

# The SE00 bank maps these instrument programs directly to SWAR sample IDs.
# se003 uses program 3 (SWAV 2), se004 uses program 4 (SWAV 3), and se000
# uses program 0 (SWAV 0) in the ROM's sound-effect test sequences.
EFFECTS = {"combat-hit": 2, "combat-critical": 3, "combat-guard": 0}
STEP_TABLE = [
    7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31,
    34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130,
    143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449,
    494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411,
    1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026,
    4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442,
    11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623,
    27086, 29794, 32767,
]
INDEX_TABLE = [-1, -1, -1, -1, 2, 4, 6, 8]


def decode_adpcm(data: bytes) -> list[int]:
    if len(data) < 4:
        return []
    predictor = struct.unpack_from("<h", data, 0)[0]
    step_index = min(88, data[2])
    samples = [predictor]
    for packed in data[4:]:
        for nibble in (packed & 0x0F, packed >> 4):
            step = STEP_TABLE[step_index]
            delta = step >> 3
            if nibble & 1:
                delta += step >> 2
            if nibble & 2:
                delta += step >> 1
            if nibble & 4:
                delta += step
            predictor += -delta if nibble & 8 else delta
            predictor = max(-32768, min(32767, predictor))
            step_index = max(0, min(88, step_index + INDEX_TABLE[nibble & 7]))
            samples.append(predictor)
    return samples


def write_wav(path: Path, samples: list[int], rate: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(rate)
        output.writeframes(struct.pack(f"<{len(samples)}h", *samples))


def main() -> None:
    rom = ndspy.rom.NintendoDSRom.fromFile(str(ROM))
    sdat = ndspy.soundArchive.SDAT(bytes(rom.getFileByName("dat/snd/sound_data.sdat")))
    archives = {name: archive for name, archive in sdat.waveArchives if name and archive}
    se00 = archives["WAVE_SE00"]
    for name, sample_id in EFFECTS.items():
        sample = se00.waves[sample_id]
        if sample.waveType.name != "ADPCM":
            raise ValueError(f"Expected ADPCM SWAV {sample_id}, found {sample.waveType}")
        samples = decode_adpcm(sample.data)
        target = OUTPUT / f"{name}.wav"
        write_wav(target, samples, sample.sampleRate)
        print(f"{name}: WAVE_SE00[{sample_id}] · {len(samples) / sample.sampleRate:.3f}s -> {target}")


if __name__ == "__main__":
    main()
