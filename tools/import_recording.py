"""Turn one long recording of all the tape scripts into note-1..N.m4a plus captions.js.

usage: python import_recording.py <project dir> <recording> <work dir>

1. Transcribe the recording locally with faster-whisper (small.en), keeping a time for every word.
2. Find where each tape starts by matching the first words of each script in script/tapes.json.
3. Align every script word to the spoken words (difflib), so the captions keep the script's spelling
   but follow the speaker's timing; words the transcriber missed get times interpolated from their neighbours.
4. Cut each tape, clean it (rumble cut, gentle denoise, de-ess, light compression, loudness to -16 LUFS)
   and write assets/audio/note-N.m4a. The previous notes are moved to ../kartik-story-source/recording/previous-voice/.
"""
import difflib, json, os, re, shutil, subprocess, sys

import numpy as np

root, rec, work = sys.argv[1:4]
os.makedirs(work, exist_ok=True)
tapes = json.load(open(f"{root}/script/tapes.json"))
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())

pcm = f"{work}/rec16.f32"
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", rec, "-ac", "1", "-ar", "16000", "-f", "f32le", pcm], check=True)
cache = f"{work}/transcript.json"
if os.path.exists(cache):
    words = json.load(open(cache))["words"]
else:
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    vocab = " ".join(sorted({w for t in tapes for l in t for w in re.findall(r"[A-Z][A-Za-z0-9]+", l)}))
    segs, _ = model.transcribe(np.fromfile(pcm, dtype=np.float32), language="en", word_timestamps=True, initial_prompt=vocab, beam_size=5)
    words = [[w.start, w.end, w.word] for s in segs for w in s.words]
    json.dump({"words": words}, open(cache, "w"))
spoken = [norm(w[2]) for w in words]


def find_start(first_words, after):
    """Index of the spoken word where a tape's opening words best match, searching from `after`."""
    best, at = -1.0, after
    for i in range(after, len(spoken) - len(first_words)):
        r = difflib.SequenceMatcher(None, first_words, spoken[i:i + len(first_words)]).ratio() + (0.5 if spoken[i] == first_words[0] else 0)
        if r > best + 1e-9:
            best, at = r, i
        if r >= 1.5:
            break
    return at


script_words = [[norm(w) for line in t for w in line.split(" ")] for t in tapes]
starts, pos = [], 0
for sw in script_words:
    pos = find_start(sw[:5], pos)
    starts.append(pos)
    pos += 3
starts.append(len(words))

backup = f"{root}/../kartik-story-source/recording/previous-voice"
os.makedirs(backup, exist_ok=True)
caps = []
for t, lines in enumerate(tapes):
    a, b = starts[t], starts[t + 1]
    seg_words = words[a:b]
    sw = script_words[t]
    sm = difflib.SequenceMatcher(None, sw, spoken[a:b], autojunk=False)
    times = [None] * len(sw)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = seg_words[blk.b + k][0]
    known = [i for i, x in enumerate(times) if x is not None]
    for i in range(len(sw)):
        if times[i] is None:
            lo = max([k for k in known if k < i], default=None)
            hi = min([k for k in known if k > i], default=None)
            if lo is not None and hi is not None:
                times[i] = times[lo] + (times[hi] - times[lo]) * (i - lo) / (hi - lo)
            else:
                times[i] = times[lo] + 0.3 * (i - lo) if lo is not None else times[hi] - 0.3 * (hi - i)
    begin = max(0.0, seg_words[0][0] - 0.35)
    last_end = seg_words[-1][1]
    end = last_end + 0.6
    lead = 0.3
    cap, k = [], 0
    for line in lines:
        n = len(line.split(" "))
        ws = times[k:k + n]
        k += n
        s0 = ws[0] - begin + lead
        cap.append([round(s0, 2), line, [round(max(0.0, x - ws[0]), 2) for x in ws]])
    caps.append(cap)
    name = f"note-{t + 1}.m4a"
    dst = f"{root}/assets/audio/{name}"
    if os.path.exists(dst) and not os.path.exists(f"{backup}/{name}"):
        shutil.copy(dst, f"{backup}/{name}")
    chain = (f"adelay={int(lead * 1000)},highpass=f=80,afftdn=nr=10:nf=-40,deesser=i=0.35,"
             "acompressor=threshold=-21dB:ratio=2.5:attack=8:release=160:makeup=2,"
             f"afade=t=in:st=0:d=0.08,afade=t=out:st={end - begin + lead - 0.25:.2f}:d=0.25,"
             "loudnorm=I=-16:TP=-1.5:LRA=9,aresample=44100")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{begin:.2f}", "-to", f"{end:.2f}", "-i", rec,
                    "-af", chain, "-ac", "1", "-c:a", "aac", "-b:a", "128k", dst], check=True)
    print(f"{name}: {begin:.1f}s to {end:.1f}s ({end - begin:.1f}s), {len(known)}/{len(sw)} words matched")

with open(f"{root}/captions.js", "w") as fh:
    fh.write("// What is said in each voice note, as [start in seconds, line, when each word starts within the line].\n")
    fh.write("// Timed to Kartik's own recording by script/import_recording.py.\n")
    fh.write("window.CAPTIONS = [\n" + ",\n".join("  " + json.dumps(c, ensure_ascii=False) for c in caps) + ",\n];\n")
