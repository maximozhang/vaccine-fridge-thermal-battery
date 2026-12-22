"""
Assemble the silent pitch-video cut (no voiceover, no music) from:
  - three free stock clips in the project root (Pixabay/Pexels downloads),
  - our own 3D renders and model figures (symposium/figures),
  - text cards rendered with headless Chrome.

The three downloaded news / organisation videos in the project root are NOT used
(copyrighted; burned-in broadcaster logos; identifiable patients).

Output: symposium/video/tbm_pitch_silent.mp4 (1920x1080, 30 fps, H.264, no audio)
        symposium/video/vo-timing.md (voiceover lines with timestamps)
Run from the project root:
  python "vaccine-fridge-thermal-battery/symposium/src/build_video.py"
"""
import os
import subprocess

ROOT = os.getcwd()
SYMP = os.path.join(ROOT, "vaccine-fridge-thermal-battery", "symposium")
FIG = os.path.join(SYMP, "figures")
OUT = os.path.join(SYMP, "video")
WORK = os.path.join(OUT, "_build")
FF = os.path.expandvars(r"%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe"
                        r"\ffmpeg-9.0.2-full_build\bin\ffmpeg.exe")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
FPS = 30

CLIP_PYLON = os.path.join(ROOT, "205625-927347898_medium.mp4")      # 9.0 s, 2560x1440
CLIP_FRIDGE = os.path.join(ROOT, "382848_medium.mp4")              # 5.2 s, 2578x1440
CLIP_VIAL = os.path.join(ROOT, "5883931-hd_1920_1080_25fps.mp4")    # 9.6 s, 1280x720

ENC = ["-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS), "-an"]
FIT = "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1"

CSS = """
html,body{margin:0;width:1920px;height:1080px;font-family:'Segoe UI',Inter,Arial,sans-serif;overflow:hidden}
.card{position:absolute;inset:0;background:#0f151b;color:#f4f5f2;display:flex;flex-direction:column;justify-content:center;padding:0 180px}
.bar{width:90px;height:8px;background:#2a78d6;border-radius:4px;margin-bottom:40px}
.big{font-size:92px;font-weight:750;line-height:1.08;letter-spacing:-1px}
.mid{font-size:44px;font-weight:450;color:#c9d2da;margin-top:28px;line-height:1.3}
.src{position:absolute;left:180px;bottom:70px;font-size:24px;color:#8a96a1}
.lower{position:absolute;left:0;right:0;bottom:0;height:420px;
  background:linear-gradient(to top,rgba(5,9,13,.86),rgba(5,9,13,0));}
.lt{position:absolute;left:120px;bottom:110px;color:#fff;max-width:1500px}
.lt .t{font-size:62px;font-weight:720;line-height:1.12;text-shadow:0 2px 12px rgba(0,0,0,.5)}
.lt .s{font-size:30px;color:#dfe5ea;margin-top:16px}
.lt .bar{margin-bottom:26px}
.tag{position:absolute;right:60px;top:50px;font-size:24px;color:#fff;background:rgba(0,0,0,.45);padding:8px 16px;border-radius:6px}
.thermo{font-size:300px;font-weight:300;letter-spacing:-6px;font-variant-numeric:tabular-nums}
"""


def sh(args):
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def render_html(name, body, transparent=False):
    html = os.path.join(WORK, name + ".html")
    png = os.path.join(WORK, name + ".png")
    bg = "transparent" if transparent else "#0f151b"
    with open(html, "w", encoding="utf-8") as f:
        f.write(f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS} html,body{{background:{bg}}}</style>"
                f"</head><body>{body}</body></html>")
    args = [CHROME, "--headless=new", "--hide-scrollbars", "--window-size=1920,1080",
            "--force-device-scale-factor=1", f"--screenshot={png}", "file:///" + html.replace("\\", "/")]
    if transparent:
        args.insert(2, "--default-background-color=00000000")
    subprocess.run(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return png


def lower_third(title, sub="", tag=""):
    t = f"<div class='tag'>{tag}</div>" if tag else ""
    s = f"<div class='s'>{sub}</div>" if sub else ""
    return f"<div class='lower'></div><div class='lt'><div class='bar'></div><div class='t'>{title}</div>{s}</div>{t}"


def card(big, mid="", src=""):
    m = f"<div class='mid'>{mid}</div>" if mid else ""
    s = f"<div class='src'>{src}</div>" if src else ""
    return f"<div class='card'><div class='bar'></div><div class='big'>{big}</div>{m}{s}</div>"


def seg_clip(name, src, start, dur, overlay_png=None, speed=1.0, grade=""):
    out = os.path.join(WORK, name + ".mp4")
    vf = f"setpts=PTS/{speed},{FIT}" + (f",{grade}" if grade else "") + f",fps={FPS}"
    fade = f"fade=t=in:st=0:d=0.5,fade=t=out:st={dur-0.5}:d=0.5"
    if overlay_png:
        fc = (f"[0:v]{vf}[b];[1:v]format=rgba,fade=t=in:st=0.4:d=0.6:alpha=1[o];"
              f"[b][o]overlay=0:0,{fade}[v]")
        sh([FF, "-y", "-ss", str(start), "-t", str(dur * speed), "-i", src, "-loop", "1", "-t", str(dur), "-i", overlay_png,
            "-filter_complex", fc, "-map", "[v]", "-t", str(dur)] + ENC + [out])
    else:
        sh([FF, "-y", "-ss", str(start), "-t", str(dur * speed), "-i", src, "-vf", f"{vf},{fade}", "-t", str(dur)] + ENC + [out])
    return out


def seg_still(name, png, dur, zoom_to=1.06, fade_in=True):
    """Slow push-in on a still (Ken Burns)."""
    out = os.path.join(WORK, name + ".mp4")
    n = int(dur * FPS)
    vf = (f"scale=3840:2160,zoompan=z='1+({zoom_to}-1)*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
          f":d={n}:s=1920x1080:fps={FPS},setsar=1,"
          f"fade=t=in:st=0:d={0.5 if fade_in else 0.01},fade=t=out:st={dur-0.5}:d=0.5")
    sh([FF, "-y", "-loop", "1", "-i", png, "-vf", vf, "-frames:v", str(n)] + ENC + [out])
    return out


def seg_reveal(name, png, dur, x0=170, x1=1785, y0=200, h=760, reveal=5.0):
    """Reveal a chart left to right by sliding a surface-coloured mask off the plot area."""
    out = os.path.join(WORK, name + ".mp4")
    w = x1 - x0 + 10
    fc = (f"[0:v]scale=1920:1080,setsar=1[b];color=c=0xfcfcfb:s={w}x{h}:r={FPS}[m];"
          f"[b][m]overlay=x='{x0}+{w}*min(t/{reveal}\\,1)':y={y0}:shortest=1,"
          f"fade=t=in:st=0:d=0.5,fade=t=out:st={dur-0.5}:d=0.5[v]")
    sh([FF, "-y", "-loop", "1", "-t", str(dur), "-i", png, "-filter_complex", fc, "-map", "[v]", "-t", str(dur)] + ENC + [out])
    return out


def seg_thermo(name, dur=5.0):
    """Cabinet temperature counting up past +8 C."""
    vals = [5.0, 5.4, 5.9, 6.3, 6.8, 7.2, 7.6, 8.1, 8.5, 9.0, 9.4, 9.8]
    pngs = []
    for i, v in enumerate(vals):
        col = "#f4f5f2" if v <= 8 else "#e66767"
        note = "Safe range +2 to +8 °C" if v <= 8 else "Out of range: vaccines at risk"
        body = (f"<div class='card' style='align-items:center;text-align:center;padding:0'>"
                f"<div style='font-size:30px;color:#8a96a1;letter-spacing:4px'>CABINET TEMPERATURE</div>"
                f"<div class='thermo' style='color:{col}'>+{v:.1f}°C</div>"
                f"<div style='font-size:40px;color:{col if v > 8 else '#9fb7cc'}'>{note}</div></div>")
        pngs.append(render_html(f"thermo_{i:02d}", body))
    lst = os.path.join(WORK, "thermo.txt")
    step = dur / len(vals)
    with open(lst, "w") as f:
        for p in pngs:
            f.write(f"file '{p.replace(os.sep, '/')}'\nduration {step:.3f}\n")
        f.write(f"file '{pngs[-1].replace(os.sep, '/')}'\n")
    out = os.path.join(WORK, name + ".mp4")
    sh([FF, "-y", "-f", "concat", "-safe", "0", "-i", lst,
        "-vf", f"fps={FPS},scale=1920:1080,setsar=1,fade=t=in:st=0:d=0.4,fade=t=out:st={dur-0.4}:d=0.4",
        "-t", str(dur)] + ENC + [out])
    return out


def main():
    os.makedirs(WORK, exist_ok=True)
    plan = []   # (segment path, duration, voiceover line, on-screen description)

    o1 = render_html("ov_open", lower_third("Close to 1 billion people rely on health facilities with unreliable or no electricity.",
                                            "WHO, World Bank, IRENA, SEforALL · Energizing Health (2023)"), True)
    plan.append((seg_clip("s01_pylon", CLIP_PYLON, 0.0, 6.0, o1, grade="eq=brightness=-0.04:saturation=0.85"), 6.0,
                 "(music only, or:) Close to one billion people rely on health facilities with unreliable power.",
                 "Pylon timelapse + statistic"))

    o2 = render_html("ov_fridge", lower_third("When the power goes out, a fridge has hours, not days."), True)
    plan.append((seg_clip("s02_fridge", CLIP_FRIDGE, 0.0, 5.2, o2), 5.2,
                 "When the power goes out, a vaccine fridge has hours, not days.", "Fridge glowing in a dark room"))

    plan.append((seg_thermo("s03_thermo", 5.0), 5.0,
                 "Above eight degrees, vaccines can spoil.", "Temperature counter climbing past +8 °C"))

    o4 = render_html("ov_vial", lower_third("Above +8 °C, vaccines can spoil.", "The next delivery may be weeks away."), True)
    plan.append((seg_clip("s04_vial", CLIP_VIAL, 0.3, 6.5, o4), 6.5,
                 "And the next delivery may be weeks away.", "Gloved hands holding vaccine ampoules"))

    c5 = render_html("card_question", card("What if an ordinary fridge<br>could store its own <span style='color:#6da7ec'>cold</span>?"))
    plan.append((seg_still("s05_question", c5, 5.0, 1.03), 5.0,
                 "We asked a simple question. What if an ordinary fridge could store its own cold?", "Title card"))

    plan.append((seg_still("s06_hero", os.path.join(FIG, "3d-hero.png"), 6.5, 1.08), 6.5,
                 "Our plug-in kit turns the fridge a clinic already has into a vaccine-safe fridge.", "3D: kit on a domestic fridge"))
    plan.append((seg_still("s06b_cassette", os.path.join(FIG, "3d-cassette.png"), 6.0, 1.06), 6.0,
                 "Each cassette holds six kilograms of water, with two small fans that switch its cold on and off.",
                 "3D: exploded cassette"))
    plan.append((seg_still("s07_controller", os.path.join(FIG, "3d-controller.png"), 5.5, 1.06), 5.5,
                 "A smart controller runs the fridge's own compressor, guided by a probe that reads like a vaccine vial.",
                 "3D: smart controller"))
    plan.append((seg_still("s08_charge", os.path.join(FIG, "3d-charge.png"), 6.5, 1.06), 6.5,
                 "When there's power, the fridge freezes water inside insulated cold cassettes.", "3D: charging"))
    plan.append((seg_still("s09_outage", os.path.join(FIG, "3d-outage.png"), 7.5, 1.07), 7.5,
                 "When the power cuts, a small fan meters that cold back in. Never cold enough to freeze.", "3D: outage"))
    plan.append((seg_still("s09b_chest", os.path.join(FIG, "3d-chest.png"), 4.5, 1.05), 4.5,
                 "The same kit fits chest vaccine fridges too.", "3D: chest-fridge variant"))
    plan.append((seg_reveal("s10_proof", os.path.join(FIG, "fig02_outage_72h.png"), 8.5, x0=200, x1=1780, y0=200, h=730), 8.5,
                 "In our simulation, three cassettes held a vaccine fridge in range through a three-day outage.",
                 "Chart reveal: 72 h outage (model result)"))
    plan.append((seg_still("s11_design", os.path.join(FIG, "fig09_design_point.png"), 6.0, 1.04), 6.0,
                 "An estimated hundred and twenty dollars. No batteries to replace. No freezing.", "Design-point tiles"))
    plan.append((seg_still("s11b_microgrid", os.path.join(FIG, "fig16_microgrid_roadmap.png"), 7.0, 1.04), 7.0,
                 "And because every kit is a small thermal battery, a fleet could one day charge from the sun on a community microgrid.",
                 "Future: renewable thermal microgrid roadmap"))

    o11 = render_html("ov_close", lower_third("Keep the fridge. Keep the cold.<br>Keep the clinic open."), True)
    plan.append((seg_clip("s12_close", CLIP_PYLON, 3.0, 6.0, o11, grade="eq=brightness=0.02:saturation=1.05"), 6.0,
                 "Keep the fridge. Keep the cold. Keep the clinic open.", "Pylon timelapse + closing line"))

    c12 = render_html("card_end", card("A Plug-in Thermal Battery<br>for Vaccine-Safe Fridges",
                                       "Concept in development · results from simulation", ""))
    plan.append((seg_still("s13_end", c12, 5.0, 1.0), 5.0, "(silence or music out)", "End card"))

    lst = os.path.join(WORK, "concat.txt")
    with open(lst, "w") as f:
        for p, *_ in plan:
            f.write(f"file '{p.replace(os.sep, '/')}'\n")
    final = os.path.join(OUT, "tbm_pitch_silent.mp4")
    sh([FF, "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", final])

    # voiceover timing sheet
    t = 0.0
    rows = []
    for p, d, vo, desc in plan:
        rows.append(f"| {int(t//60)}:{t%60:04.1f} – {int((t+d)//60)}:{(t+d)%60:04.1f} | {desc} | {vo} |")
        t += d
    with open(os.path.join(OUT, "vo-timing.md"), "w", encoding="utf-8") as f:
        f.write("# Voiceover timing for tbm_pitch_silent.mp4\n\n"
                f"Total length {t:.1f} s. 1920×1080, 30 fps, no audio track. Read each line inside its window; "
                "pauses are fine.\n\n| Time | On screen | Voiceover line |\n|---|---|---|\n" + "\n".join(rows) + "\n\n"
                "Footage: Pixabay (pylon timelapse, fridge) and Pexels (vaccine ampoules) free-licence clips; "
                "3D renders and charts are our own. Charts are model results, not measured data.\n")
    print("wrote", final, f"({t:.1f} s)")


if __name__ == "__main__":
    main()
