#!/usr/bin/env python3
"""Render the portfolio's one-page résumé PDF using only the Python standard library."""

from pathlib import Path
import sys
import textwrap

PAGE_W, PAGE_H = 595, 842  # A4, points
LEFT, RIGHT = 42, 553
GREEN = (0.28, 0.37, 0.24)
INK = (0.12, 0.14, 0.12)
MUTED = (0.31, 0.34, 0.31)
ops = []
y = 0


def color(rgb, stroke=False):
    op = "RG" if stroke else "rg"
    ops.append(f"{rgb[0]:.3f} {rgb[1]:.3f} {rgb[2]:.3f} {op}")


def text(value, x, top, size=8.5, bold=False, rgb=INK):
    color(rgb)
    font = "/F2" if bold else "/F1"
    encoded = value.encode("cp1252", "replace").hex().upper()
    ops.append(f"BT {font} {size:.2f} Tf 1 0 0 1 {x:.2f} {PAGE_H-top-size:.2f} Tm <{encoded}> Tj ET")


def rule(top, rgb=(0.79, 0.81, 0.77), width=0.55):
    color(rgb, stroke=True)
    ops.append(f"{width:.2f} w {LEFT} {PAGE_H-top:.2f} m {RIGHT} {PAGE_H-top:.2f} l S")


def wrapped(value, top, size=8.6, max_chars=108, leading=11.2, x=LEFT):
    lines = textwrap.wrap(value, width=max_chars, break_long_words=False, break_on_hyphens=False)
    for line in lines:
        text(line, x, top, size)
        top += leading
    return top


def section(title):
    global y
    y += 5
    text(title.upper(), LEFT, y, 9.4, True, GREEN)
    y += 14
    rule(y)
    y += 5


def entry(title, tech, bullets, link=""):
    global y
    text(title, LEFT, y, 9.1, True)
    # Keep the tech label on the right, with a modest gap from the title.
    approx_width = len(tech) * 4.05
    text(tech, max(LEFT + len(title) * 4.1 + 12, RIGHT - approx_width), y + 0.6, 7.4, False, GREEN)
    y += 14
    for bullet in bullets:
        y = wrapped("•  " + bullet, y, size=8.6, max_chars=108, leading=11.2, x=LEFT + 2)
    if link:
        text(link, LEFT + 2, y, 7.2, False, MUTED)
        y += 10
    y += 3


def build():
    global y
    ops.append("q 1 1 1 rg 0 0 595 842 re f Q")
    text("SHUBHAM MEGHANI", LEFT, 30, 20, True)
    text("SOFTWARE  ·  APPLIED MACHINE LEARNING  ·  DATA", LEFT, 57, 8.6, True, GREEN)
    text("Pune, India  ·  6265280847  ·  shubham.meghani.work@gmail.com", LEFT, 73, 8.1, False, MUTED)
    text("linkedin.com/in/shubham-meghani  ·  github.com/damnsunnyy  ·  damnsunnyy.github.io/Portfolio", LEFT, 86, 8.1, False, MUTED)
    rule(104, GREEN, 1.15)
    y = 112

    section("Summary")
    y = wrapped("MCA candidate building practical software and machine-learning workflows. Hands-on experience with leakage-safe model evaluation, computer vision, full-stack applications, APIs, and responsive WordPress delivery. Focused on clear implementation, careful validation, and useful results.", y, size=8.8, max_chars=110, leading=11.5)

    section("Technical skills")
    for line in [
        "Programming: Python, JavaScript, SQL, Java, C++",
        "Data / ML: pandas, scikit-learn, PyTorch, NumPy, classification, regression, model evaluation",
        "Web / APIs: React, Django, FastAPI, Node.js, REST, HTML, CSS",
        "Tools: Git, GitHub Actions, Supabase, MongoDB, Ollama, Power BI",
    ]:
        text(line, LEFT, y, 8.5)
        y += 11.4

    section("Selected projects")
    entry("Stanford Dog Breed Recognition", "Python · PyTorch · EfficientNet-B0", [
        "Trained an ImageNet-pretrained model for 120 breeds; reached 82.26% top-1 accuracy and 81.22% macro F1 on the official 8,580-image test split (single seed).",
        "Documented the evaluation protocol and saved per-breed metrics, a confusion matrix, and a prediction workflow.",
    ], "github.com/damnsunnyy/stanford-dog-breed-recognition")
    entry("ModelBench — Tabular ML Experiments", "Python · scikit-learn", [
        "Built a local-first workflow for classification and regression with preprocessing inside training pipelines to reduce leakage.",
        "Added cross-validation, model comparison, and portable HTML/JSON experiment reports.",
    ], "github.com/damnsunnyy/ModelBench")
    entry("Apply Desk — Job Search and Application Tracker", "JavaScript · Supabase", [
        "Built job discovery, résumé preparation, and application tracking with account-scoped records and optional Gmail integration.",
    ], "github.com/damnsunnyy/ApplyDesk")
    entry("SANA / Echo — Local Voice Assistant Prototype", "FastAPI · Ollama · React / Electron", [
        "Connected speech recognition, local LLM support, and a desktop dashboard through a Python/FastAPI service.",
    ], "github.com/damnsunnyy/Echo")
    entry("SiteSentry — Website Quality Scanner", "Python · Web auditing", [
        "Built a website auditing workflow that produces explainable findings and portable reports.",
    ], "github.com/damnsunnyy/SiteSentry")

    section("Experience")
    entry("Web Design Intern · Poho", "2 months", [
        "Customized WordPress pages to client requirements, improved responsive layouts, checked behavior across screen sizes, and coordinated website updates and issue resolution with teammates.",
    ])

    section("Education")
    text("Master of Computer Applications  —  MIT World Peace University, Pune  ·  2025–2027", LEFT, y, 8.8)
    y += 13
    text("Bachelor of Computer Applications  —  LNCT Group of Colleges, Bhopal  ·  2022–2025", LEFT, y, 8.8)
    y += 14
    text("More projects: github.com/damnsunnyy  ·  damnsunnyy.github.io/Portfolio", LEFT, y + 3, 7.7, False, MUTED)
    y += 3
    return "\n".join(ops).encode("ascii")


def pdf_bytes(content):
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
        b"<< /Length " + str(len(content)).encode() + b" >>\nstream\n" + content + b"\nendstream",
    ]
    result = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0]
    for index, obj in enumerate(objects, start=1):
        offsets.append(len(result))
        result.extend(f"{index} 0 obj\n".encode() + obj + b"\nendobj\n")
    xref = len(result)
    result.extend(f"xref\n0 {len(offsets)}\n0000000000 65535 f \n".encode())
    for offset in offsets[1:]:
        result.extend(f"{offset:010d} 00000 n \n".encode())
    result.extend(f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    return bytes(result)


if __name__ == "__main__":
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("assets/Shubham-Meghani-Resume-2026.pdf")
    data = pdf_bytes(build())
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(data)
    print(f"Wrote {output} ({len(data)} bytes); content ends at y={y:.1f} pt on A4.")
