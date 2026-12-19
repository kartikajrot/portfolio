"""Turn one long recording of all the tape scripts into note-1..N.m4a plus captions.js.

usage: python import_recording.py <site dir> <recording> <work dir> [backup dir]

The script is read from <site dir>/script/tapes.json, or from tapes.json next to this file.
The notes being replaced are copied to [backup dir] (default: <work dir>/previous-voice) unless already there.

1. Transcribe the recording locally with faster-whisper (small.en) and voice-activity detection, keeping a time for every word.
2. Find where each tape starts by matching the first eight words of each script in tapes.json.
   A tape's first word that the transcriber placed before a long pause is moved up to the speech after it,
   and each cut is widened to where the voice actually starts and stops.
3. Align every script word to the spoken words (difflib), so the captions keep the script's spelling
   but follow the speaker's timing; words the transcriber missed get times interpolated from their neighbours.
4. Cut each tape, remove room echo (WPE, best with a stereo recording), clean it (rumble cut, less boom at 280 Hz,
   more presence at 4 kHz and up, gentle denoise, de-ess, light compression, loudness to -16 LUFS)
   and write assets/audio/note-N.m4a. The previous notes are copied to the backup dir first.
"""
import difflib, json, os, re, shutil, subprocess, sys

import numpy as np

root, rec, work = sys.argv[1:4]
backup = sys.argv[4] if len(sys.argv) > 4 else f"{work}/previous-voice"
os.makedirs(work, exist_ok=True)
script = f"{root}/script/tapes.json"
if not os.path.exists(script):
    script = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tapes.json")
tapes = json.load(open(script))

def dereverb(begin, end):
    """Cut [begin, end] from the recording and remove room echo with WPE (nara_wpe) on all its channels,
    returning the path of a mono wav. Falls back to the plain cut when nara_wpe is not installed."""
    seg = f"{work}/segment.wav"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{begin:.2f}", "-to", f"{end:.2f}", "-i", rec,
                    "-ar", "48000", "-c:a", "pcm_f32le", seg], check=True)
    try:
        import soundfile as sf
        from nara_wpe.utils import istft, stft
        from nara_wpe.wpe import wpe
    except ImportError:
        return seg
    x, sr = sf.read(seg, dtype="float64", always_2d=True)
    spec = stft(x.T, size=1024, shift=256).transpose(2, 0, 1)
    clean = np.zeros_like(spec)
    for f0 in range(0, spec.shape[0], 32):
        clean[f0:f0 + 32] = wpe(spec[f0:f0 + 32], taps=10, delay=3, iterations=3, statistics_mode="full")
    out = istft(clean.transpose(1, 2, 0), size=1024, shift=256)[:, :x.shape[0]].mean(axis=0)
    sf.write(f"{work}/segment-wpe.wav", out.astype(np.float32), sr, subtype="FLOAT")
    return f"{work}/segment-wpe.wav"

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
    segs, _ = model.transcribe(np.fromfile(pcm, dtype=np.float32), language="en", word_timestamps=True, initial_prompt=vocab, beam_size=5,
                              vad_filter=True, vad_parameters={"min_silence_duration_ms": 700})
    words = [[w.start, w.end, w.word] for s in segs for w in s.words]
    json.dump({"words": words}, open(cache, "w"))
spoken = [norm(w[2]) for w in words]

audio = np.fromfile(pcm, dtype=np.float32)
level = np.array([20 * np.log10(np.sqrt(np.mean(audio[i:i + 160] ** 2)) + 1e-9) for i in range(0, len(audio) - 160, 160)])
voiced = level > np.percentile(level, 10) + 12


def speech_edge(t, step):
    """Walk from time t (seconds) backwards (step=-1) or forwards (step=1) to where the voiced run around it ends,
    bridging gaps of up to 0.3 s, and return that time. Recovers words the transcriber dropped at a tape's edges."""
    i, last, gap = int(t * 100), int(t * 100), 0
    while 0 < i < len(voiced) - 1 and gap <= 30:
        i += step
        if voiced[i]:
            last, gap = i, 0
        else:
            gap += 1
    return last / 100


def find_start(first_words, after):
    """Index of the spoken word where a tape's opening words best match, searching from `after`."""
    best, at = -1.0, after
    for i in range(after, len(spoken) - len(first_words)):
        r = difflib.SequenceMatcher(None, first_words, spoken[i:i + len(first_words)]).ratio() + (0.2 if spoken[i] in first_words[:2] else 0)
        if r > best + 1e-9:
            best, at = r, i
        if r >= 1.15:
            break
    return at


script_words = [[norm(w) for line in t for w in line.split(" ")] for t in tapes]
starts, pos = [], 0
for sw in script_words:
    pos = find_start(sw[:8], pos)
    starts.append(pos)
    pos += 3
starts.append(len(words))
for i in starts[:-1]:
    if i + 1 < len(words) and words[i + 1][0] - words[i][0] > 2.0:
        words[i] = [words[i + 1][0] - 0.45, words[i + 1][0], words[i][2]]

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
    begin = max(0.0, speech_edge(seg_words[0][0] + 0.1, -1) - 0.3)
    last_end = max(seg_words[-1][1], speech_edge(seg_words[-1][1] - 0.1, 1))
    end = last_end + 0.5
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
    chain = (f"adelay={int(lead * 1000)},highpass=f=90,equalizer=f=280:t=q:w=1.1:g=-3,"
             "equalizer=f=4200:t=q:w=1.2:g=2.5,highshelf=f=9000:g=2,afftdn=nr=12:nf=-42,deesser=i=0.35,"
             "acompressor=threshold=-21dB:ratio=2.5:attack=8:release=160:makeup=2,"
             f"afade=t=in:st=0:d=0.08,afade=t=out:st={end - begin + lead - 0.25:.2f}:d=0.25,"
             "loudnorm=I=-16:TP=-1.5:LRA=9,aresample=44100")
    src = dereverb(begin, end)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src,
                    "-af", chain, "-ac", "1", "-c:a", "aac", "-b:a", "128k", dst], check=True)
    print(f"{name}: {begin:.1f}s to {end:.1f}s ({end - begin:.1f}s), {len(known)}/{len(sw)} words matched")

with open(f"{root}/captions.js", "w") as fh:
    fh.write("// What is said in each voice note, as [start in seconds, line, when each word starts within the line].\n")
    fh.write("// Timed to Kartik's own recording by tools/import_recording.py.\n")
    fh.write("window.CAPTIONS = [\n" + ",\n".join("  " + json.dumps(c, ensure_ascii=False) for c in caps) + ",\n];\n")
