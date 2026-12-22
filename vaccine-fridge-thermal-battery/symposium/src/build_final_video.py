"""
Final pitch video: picture re-cut to the recorded voiceover (pt1 + pt2), with soft generated music.

Inputs (project root):
  "GSC pt1 voice over (1).m4a"   lines 1-8  (Nearly one billion ... tracks vaccine temperature)
  "Part 2 audio.m4a"             lines 9-15 (When power is available ... partner clinics)
  stock clips + figures as in build_video.py
Music: generated here (ambient pad, numpy), so it is royalty-free by construction.

Cue times = start of each spoken line, found with ffmpeg silencedetect and checked against a
Windows speech-recognition transcript. Each shot starts LEAD seconds before its line.

Output: symposium/video/tbm_pitch_final.mp4 (+ music_soft_pad.wav, final-cut-notes.md)
Run from the project root:
  python "vaccine-fridge-thermal-battery/symposium/src/build_final_video.py"
"""
import os
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_video as bv  # noqa: E402

VO1 = os.path.join(bv.ROOT, "GSC pt1 voice over (1).m4a")
VO2 = os.path.join(bv.ROOT, "Part 2 audio.m4a")
PT1_IN, PT1_OUT = 0.40, 60.80          # trim window in part 1 (s)
PT2_IN, PT2_OUT = 1.60, 38.60          # trim window in part 2 (s)
GAP = 0.45                             # silence between the parts
PT2_OFF = PT1_OUT + GAP - PT2_IN       # part-2 time -> final time
PT1_CUES = [0.76, 6.54, 13.28, 20.24, 32.32, 38.04, 45.20, 53.47]
PT2_CUES = [1.96, 6.39, 12.03, 15.46, 22.53, 27.92, 34.72]
VO_END = 38.17 + PT2_OFF
LEAD, TAIL, END_CARD = 0.35, 1.3, 5.0
SR = 48000


def cues():
    return PT1_CUES + [c + PT2_OFF for c in PT2_CUES]


def make_music(path, dur):
    """Soft ambient pad: slow chords (Dmaj9 - Bm9 - Gmaj9 - Asus2), gentle bell notes, synthetic reverb."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    f = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    chords = [[50, 57, 62, 64, 66], [47, 54, 59, 61, 62], [43, 50, 55, 57, 59], [45, 52, 57, 59, 64]]
    bar = 8.0
    rng = np.random.default_rng(7)
    k = 0
    start = 0.0
    while start < dur:
        ch = chords[k % 4]
        s0, s1 = int(start * SR), min(n, int((start + bar + 3.0) * SR))
        tt = t[s0:s1] - start
        env = np.clip(tt / 2.5, 0, 1) * np.clip((bar + 3.0 - tt) / 3.0, 0, 1)
        env = env ** 1.5
        for i, m in enumerate(ch):
            for side, det in ((0, -0.0015), (1, 0.0015)):
                fr = f(m) * (1 + det)
                w = np.sin(2 * np.pi * fr * tt) + 0.18 * np.sin(4 * np.pi * fr * tt) + 0.06 * np.sin(6 * np.pi * fr * tt)
                out[side, s0:s1] += 0.10 * env * w * (0.9 if i == 0 else 0.55)
        # two soft bell notes per bar from the D-major pentatonic
        for _ in range(2):
            bt = start + rng.uniform(1.5, bar - 1.0)
            m = int(rng.choice([74, 76, 78, 81, 83, 86]))
            b0, b1 = int(bt * SR), min(n, int((bt + 4.0) * SR))
            tb = t[b0:b1] - bt
            be = np.exp(-tb * 1.4) * np.clip(tb / 0.02, 0, 1)
            pan = rng.uniform(0.3, 0.7)
            bell = 0.05 * be * (np.sin(2 * np.pi * f(m) * tb) + 0.2 * np.sin(2 * np.pi * 2.01 * f(m) * tb))
            out[0, b0:b1] += bell * (1 - pan)
            out[1, b0:b1] += bell * pan
        start += bar
        k += 1
    # synthetic reverb: exponentially decaying noise impulse response (FFT convolution)
    ir_len = int(2.8 * SR)
    ir_t = np.arange(ir_len) / SR
    wet = np.zeros_like(out)
    size = 1 << int(np.ceil(np.log2(n + ir_len)))
    for c in (0, 1):
        ir = rng.standard_normal(ir_len) * np.exp(-ir_t * 2.4)
        ir /= np.sqrt(np.sum(ir ** 2))
        wet[c] = np.fft.irfft(np.fft.rfft(out[c], size) * np.fft.rfft(ir, size), size)[:n]
    mix = 0.55 * out + 0.45 * wet
    # gentle low-pass (one-pole, ~3 kHz) via FFT mask, fades, normalise to -18 dBFS RMS
    spec = np.fft.rfft(mix, axis=1)
    fr = np.fft.rfftfreq(n, 1 / SR)
    spec *= 1 / np.sqrt(1 + (fr / 3000.0) ** 2)
    mix = np.fft.irfft(spec, n, axis=1)
    fade = np.clip(t / 3.0, 0, 1) * np.clip((dur - t) / 5.0, 0, 1)
    mix *= fade
    mix *= 10 ** (-18 / 20) / (np.sqrt(np.mean(mix ** 2)) + 1e-12)
    mix = np.clip(mix, -0.98, 0.98)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix.T * 32767).astype(np.int16).tobytes())


def main():
    os.makedirs(bv.WORK, exist_ok=True)
    c = cues()
    b = [0.0] + [x - LEAD for x in c[1:]] + [VO_END + TAIL]
    d = [round(b[i + 1] - b[i], 3) for i in range(len(c))]
    rh, sc, sp = bv.render_html, bv.seg_clip, bv.seg_still
    FIG = bv.FIG
    lines = ["Nearly one billion people rely on health facilities with unreliable electricity.",
             "A typical clinic fridge leaves the safe range within three hours of an outage.",
             "Vaccines must stay between two and eight degrees to remain effective.",
             "Current backup options are costly: batteries from five hundred dollars, new vaccine fridges from eight hundred.",
             "We asked whether an existing fridge could store its own cold.",
             "Our design is a plug-in kit: a smart controller and one to three cold cassettes.",
             "Each cassette is an insulated six-kilogram water store, switched by two small fans.",
             "The controller operates the fridge's own compressor, using a probe that tracks vaccine temperature.",
             "When power is available, spare compressor capacity freezes the cassettes.",
             "During an outage, the controller runs on battery and releases stored cold to hold the cabinet in range.",
             "The same kit fits chest vaccine fridges.",
             "In simulation, three cassettes kept a chest vaccine fridge between two and eight degrees through a 72-hour outage.",
             "The estimated kit cost is one hundred twenty to one hundred eighty dollars per fridge.",
             "Next steps are a bench prototype and a paired clinic pilot. Connected kits could later charge from solar microgrids.",
             "We are seeking test fridges, a climate chamber, and partner clinics."]
    segs = []
    o = rh("f_ov1", bv.lower_third("Close to 1 billion people rely on health facilities with unreliable or no electricity.",
                                    "WHO, World Bank, IRENA, SEforALL · Energizing Health (2023)"), True)
    segs.append(sc("f01_pylon", bv.CLIP_PYLON, 0.0, d[0], o, grade="eq=brightness=-0.04:saturation=0.85"))
    o = rh("f_ov2", bv.lower_third("A typical clinic fridge leaves the safe range<br>within about 3 hours of an outage.", "Model estimate"), True)
    segs.append(sc("f02_fridge", bv.CLIP_FRIDGE, 0.0, d[1], o, speed=min(1.0, 5.1 / d[1])))
    segs.append(bv.seg_thermo("f03_thermo", d[2]))
    o = rh("f_ov4", bv.lower_third("Backup batteries from ~$500<br>New vaccine fridges from ~$800",
                                    "UNICEF 2025–26 prices (fridges, before installation); battery: model estimate"), True)
    segs.append(sc("f04_vial", bv.CLIP_VIAL, 0.2, d[3], o, speed=min(1.0, 9.2 / d[3])))
    segs.append(sp("f05_question", rh("f_card5", bv.card("Can an existing fridge<br>store its own <span style='color:#6da7ec'>cold</span>?")),
                   d[4], 1.03))
    for i, (name, fig, z) in enumerate([("f06_hero", "3d-hero.png", 1.08), ("f07_cassette", "3d-cassette.png", 1.06),
                                        ("f08_controller", "3d-controller.png", 1.06), ("f09_charge", "3d-charge.png", 1.06),
                                        ("f10_outage", "3d-outage.png", 1.07), ("f11_chest", "3d-chest.png", 1.05)]):
        segs.append(sp(name, os.path.join(FIG, fig), d[5 + i], z))
    segs.append(bv.seg_reveal("f12_proof", os.path.join(FIG, "fig02_outage_72h.png"), d[11], x0=200, x1=1780, y0=200, h=730,
                              reveal=min(5.0, d[11] - 1.5)))
    segs.append(sp("f13_cost", os.path.join(FIG, "fig09_design_point.png"), d[12], 1.04))
    segs.append(sp("f14_next", os.path.join(FIG, "fig16_microgrid_roadmap.png"), d[13], 1.04))
    o = rh("f_ov15", bv.lower_third("Seeking: test fridges · a climate chamber · partner clinics"), True)
    segs.append(sc("f15_ask", bv.CLIP_PYLON, 2.9, d[14], o, grade="eq=brightness=0.02:saturation=1.05"))
    segs.append(sp("f16_end", rh("f_card16", bv.card("A Plug-in Thermal Battery<br>for Vaccine-Safe Fridges",
                                                     "Concept in development · results from simulation")), END_CARD, 1.0))
    total = sum(d) + END_CARD

    lst = os.path.join(bv.WORK, "final_concat.txt")
    with open(lst, "w") as fh:
        for p in segs:
            fh.write(f"file '{p.replace(os.sep, '/')}'\n")
    picture = os.path.join(bv.WORK, "final_picture.mp4")
    bv.sh([bv.FF, "-y", "-f", "concat", "-safe", "0", "-i", lst] + bv.ENC + [picture])

    music = os.path.join(bv.OUT, "music_soft_pad.wav")
    make_music(music, total)

    vo_fc = (f"[0:a]atrim={PT1_IN}:{PT1_OUT},asetpts=PTS-STARTPTS,pan=mono|c0=c0,highpass=f=80,"
             f"loudnorm=I=-16:TP=-1.5:LRA=7,aresample={SR},adelay={int(PT1_IN*1000)}[a1];"
             f"[1:a]atrim={PT2_IN}:{PT2_OUT},asetpts=PTS-STARTPTS,pan=mono|c0=0.5*c0+0.5*c1,highpass=f=80,"
             f"loudnorm=I=-16:TP=-1.5:LRA=7,aresample={SR},adelay={int((PT2_IN + PT2_OFF)*1000)}[a2];"
             f"[a1][a2]amix=inputs=2:normalize=0:duration=longest,apad=whole_dur={total},atrim=0:{total},"
             f"pan=stereo|c0=c0|c1=c0,asplit=2[vo][sc];"
             f"[2:a]volume=0.32[mus];[mus][sc]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=700[duck];"
             f"[vo][duck]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[aout]")
    final = os.path.join(bv.OUT, "tbm_pitch_final.mp4")
    bv.sh([bv.FF, "-y", "-i", VO1, "-i", VO2, "-i", music, "-i", picture, "-filter_complex", vo_fc,
           "-map", "3:v", "-map", "[aout]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", str(total),
           "-movflags", "+faststart", final])

    shots = ["Pylon timelapse + statistic", "Fridge in a dark room", "Temperature counter", "Vaccine ampoules + costs",
             "Title card", "3D: kit on a domestic fridge", "3D: exploded cassette", "3D: controller", "3D: charging",
             "3D: outage", "3D: chest fridge", "Chart: 72 h outage (model)", "Design-point tiles", "Microgrid roadmap",
             "Pylon + the ask"]
    rows = []
    for i in range(len(c)):
        a, e = b[i], b[i + 1]
        rows.append(f"[{int(a // 60)}:{a % 60:04.1f}–{int(e // 60)}:{e % 60:04.1f}] {shots[i]}\n{lines[i]}\n")
    rows.append(f"[{int(b[-1] // 60)}:{b[-1] % 60:04.1f}–{int(total // 60)}:{total % 60:04.1f}] End card\n(music out)\n")
    with open(os.path.join(bv.OUT, "final-cut-notes.md"), "w", encoding="utf-8") as fh:
        fh.write(f"Final cut: tbm_pitch_final.mp4 ({total:.1f} s, 1920x1080, voiceover + music)\n\n" + "\n".join(rows) +
                 "\nVoiceover: your recordings (pt1 + pt2), trimmed, loudness-matched to -16 LUFS, high-passed at 80 Hz.\n"
                 "Music: music_soft_pad.wav, generated in code for this video (royalty-free); ducked under the voice.\n"
                 "Footage: Pixabay and Pexels free-licence clips; 3D renders and charts are our own (model results).\n")
    print("wrote", final, f"({total:.1f} s)")


if __name__ == "__main__":
    main()
