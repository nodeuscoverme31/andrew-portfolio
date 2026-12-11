"""Build the public resume from profile.json, using runner-installed Noto Sans."""
import json
from pathlib import Path
from html import escape
from urllib.parse import urlparse
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, KeepTogether

ROOT = Path(__file__).resolve().parents[1]
FONT_DIR = Path("/usr/share/fonts/truetype/noto")
for name, filename in [("Noto", "NotoSans-Regular.ttf"), ("NotoBold", "NotoSans-Bold.ttf")]:
    pdfmetrics.registerFont(TTFont(name, str(FONT_DIR / filename)))
profile = json.loads((ROOT / "profile.json").read_text(encoding="utf-8"))
styles = {
    "title": ParagraphStyle("Title", fontName="NotoBold", fontSize=26, leading=31, spaceAfter=5),
    "role": ParagraphStyle("Role", fontName="Noto", fontSize=13, leading=17, spaceAfter=8, textColor=colors.HexColor("#315d50")),
    "section": ParagraphStyle("Section", fontName="NotoBold", fontSize=13, leading=17, spaceBefore=12, spaceAfter=5, keepWithNext=True, textColor=colors.HexColor("#315d50")),
    "item": ParagraphStyle("Item", fontName="NotoBold", fontSize=11, leading=15, spaceBefore=5, spaceAfter=3, keepWithNext=True),
    "body": ParagraphStyle("Body", fontName="Noto", fontSize=9.5, leading=13, spaceAfter=4),
    "small": ParagraphStyle("Small", fontName="Noto", fontSize=8.5, leading=11, spaceAfter=4, textColor=colors.HexColor("#45535d")),
}
def para(value, style="body"):
    return Paragraph(escape(value), styles[style])
story = [para(profile["name"], "title"), para(profile["role"], "role"), para(profile["intro"])]
for contact in profile["contacts"]:
    url = contact["url"]
    if urlparse(url).scheme in {"https", "mailto"}:
        display = url.removeprefix("mailto:")
        story.append(Paragraph(f'<link href="{escape(url, quote=True)}">{escape(display)}</link>', styles["small"]))
order = ["Профессиональный опыт", "Проекты", "Инженерные компетенции", "Образование и обучение", "Исследования и развитие"]
for section in sorted(profile["sections"], key=lambda s: order.index(s["title"]) if s["title"] in order else len(order)):
    story.append(para(section["title"], "section"))
    for card in section["cards"]:
        items = [para(card["title"], "item")]
        for key, style in [("subtitle", "small"), ("description", "body")]:
            if card.get(key):
                items.append(para(card[key], style))
        items.extend(para("• " + item) for item in card.get("items", []))
        if card.get("tags"):
            items.append(para(" · ".join(card["tags"]), "small"))
        story.append(KeepTogether(items))
def footer(canvas, doc):
    canvas.setFont("Noto", 8)
    canvas.setFillColor(colors.HexColor("#45535d"))
    canvas.drawRightString(A4[0] - 18*mm, 9*mm, str(doc.page))
SimpleDocTemplate(str(ROOT / "resume.pdf"), pagesize=A4, leftMargin=18*mm, rightMargin=18*mm, topMargin=16*mm, bottomMargin=16*mm, title=profile["name"]+" — резюме", author=profile["name"]).build(story, onFirstPage=footer, onLaterPages=footer)
