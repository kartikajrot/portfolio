import json, subprocess, sys, os
"""Speak each tape line by line with macOS `say`, join the lines with short pauses, and write captions.js
with per-word start times spread over each line by character length."""
root = sys.argv[1]
tapes = json.load(open(f"{root}/script/tapes.json"))
tmp = sys.argv[2]; os.makedirs(tmp, exist_ok=True)
GAP, LEAD = 0.45, 0.3
caps = []
def dur(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())
for t, lines in enumerate(tapes):
    parts, at, cap = [], LEAD, []
    for k, line in enumerate(lines):
        f = f"{tmp}/t{t}_{k}.aiff"
        subprocess.run(["say", "-v", "Aman", "-r", "178", "-o", f, line], check=True)
        d = dur(f)
        words = line.split(" ")
        w = [len(x) + 1.5 for x in words]; tot = sum(w); acc = 0; times = []
        span = d - 0.25
        for x in w:
            times.append(round(acc / tot * span, 2)); acc += x
        cap.append([round(at, 2), line, times])
        parts.append(f); at += d + GAP
    lst = f"{tmp}/t{t}.txt"
    sil = f"{tmp}/sil.aiff"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r=22050:cl=mono", "-t", str(GAP), sil], check=True)
    lead = f"{tmp}/lead.aiff"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r=22050:cl=mono", "-t", str(LEAD), lead], check=True)
    with open(lst, "w") as fh:
        fh.write(f"file '{lead}'\n")
        for p in parts: fh.write(f"file '{p}'\nfile '{sil}'\n")
    name = f"note-{t + 1}"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-af", "aresample=44100,loudnorm=I=-16:TP=-1.5", "-c:a", "aac", "-b:a", "96k", f"{root}/assets/audio/{name}.m4a"], check=True)
    caps.append(cap)
    print(name, round(at, 1), "s")
with open(f"{root}/captions.js", "w") as fh:
    fh.write("// What is said in each voice note, as [start in seconds, line, when each word starts within the line].\n")
    fh.write("// Placeholder voice: re-time these after recording your own notes.\n")
    fh.write("window.CAPTIONS = [\n" + ",\n".join("  " + json.dumps(c, ensure_ascii=False) for c in caps) + ",\n];\n")
