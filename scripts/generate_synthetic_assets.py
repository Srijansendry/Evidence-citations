"""Generate synthetic 1241x1754 masked document page PNGs and downloadable masked files.

Reads the mock case JSON files in frontend/src/mocks/evidence/ and places each
citation's quote inside its exact normalized region coordinates so SVG highlight
alignment can be visually verified.
"""

import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
MOCKS_DIR = ROOT / "src" / "mocks" / "evidence"
PAGES_OUT = ROOT / "public" / "synthetic-pages"
DOWNLOADS_OUT = ROOT / "public" / "synthetic-downloads"

PAGE_WIDTH = 1241
PAGE_HEIGHT = 1754


def load_font(size: int, bold: bool = False):
    candidates = [
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/SFNS.ttf",
        "/Library/Fonts/Arial.ttf",
    ]
    if bold:
        candidates = [
            "/System/Library/Fonts/HelveticaNeue.ttc",
            "/System/Library/Fonts/Helvetica.ttc",
        ] + candidates
    for path in candidates:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                continue
    return ImageFont.load_default()


def draw_wrapped_text(draw, text, x, y, max_width, font, fill):
    words = text.split()
    lines = []
    current = ""
    for word in words:
        trial = f"{current} {word}".strip()
        bbox = draw.textbbox((0, 0), trial, font=font)
        if bbox[2] - bbox[0] <= max_width or not current:
            current = trial
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)

    cursor_y = y
    for line in lines:
        draw.text((x, cursor_y), line, font=font, fill=fill)
        cursor_y += 32
    return cursor_y


def render_page(case_data: dict, doc: dict, page_num: int, citations_on_page: list) -> Image.Image:
    img = Image.new("RGB", (PAGE_WIDTH, PAGE_HEIGHT), "#FFFFFF")
    draw = ImageDraw.Draw(img)

    font_title = load_font(34, bold=True)
    font_sub = load_font(22)
    font_meta = load_font(20)
    font_body = load_font(25)
    font_quote = load_font(24)
    font_badge = load_font(18, bold=True)

    # Subtle outer page border
    draw.rectangle([28, 28, PAGE_WIDTH - 28, PAGE_HEIGHT - 28], outline="#E2E8F0", width=2)

    # Top synthetic banner
    draw.rectangle([48, 48, PAGE_WIDTH - 48, 126], fill="#F8FAFC", outline="#CBD5E1", width=1)
    draw.text((72, 68), f"{case_data['hospital'].upper()} — MASKED CLINICAL RECORD", font=font_sub, fill="#0F172A")
    draw.text(
        (72, 98),
        f"SYNTHETIC DOCUMENT | CASE {case_data['case_number']} | {doc['file_name']} | PAGE {page_num} OF {doc['page_count']}",
        font=font_badge,
        fill="#475569",
    )

    # PII Redaction header block
    draw.rectangle([72, 156, PAGE_WIDTH - 72, 278], fill="#F8FAFC", outline="#E2E8F0", width=1)
    draw.text((92, 174), "Patient Name:", font=font_meta, fill="#475569")
    draw.rectangle([250, 172, 470, 202], fill="#0F172A")
    draw.text((262, 176), "[REDACTED NAME]", font=font_badge, fill="#F8FAFC")

    draw.text((520, 174), "MRN / ID:", font=font_meta, fill="#475569")
    draw.rectangle([630, 172, 820, 202], fill="#0F172A")
    draw.text((642, 176), "[REDACTED MRN]", font=font_badge, fill="#F8FAFC")

    draw.text((92, 224), "Contact / Address:", font=font_meta, fill="#475569")
    draw.rectangle([285, 222, 610, 252], fill="#0F172A")
    draw.text((297, 226), "[REDACTED PII — MASKED]", font=font_badge, fill="#F8FAFC")

    draw.text((650, 224), f"Document ID: {doc['document_id']}", font=font_meta, fill="#334155")

    # Document section heading
    draw.text((72, 316), doc["file_name"].replace("_", " ").replace(".pdf", "").replace(".png", ""), font=font_title, fill="#0F172A")
    draw.line([72, 366, PAGE_WIDTH - 72, 366], fill="#CBD5E1", width=2)

    # Background clinical context lines (skipped where citations sit)
    if not citations_on_page:
        draw_wrapped_text(
            draw,
            f"Synthetic masked clinical page {page_num} of {doc['page_count']} for {doc['file_name']}. "
            "No direct citation regions are anchored on this page. All patient-identifying fields have been masked.",
            72,
            410,
            PAGE_WIDTH - 144,
            font_body,
            "#334155",
        )
    else:
        draw.text((72, 392), "Clinical Findings & Narrative (Masked Extract):", font=font_sub, fill="#334155")

    # Place each citation quote at its exact normalized region coordinates
    for citation in citations_on_page:
        regions = citation.get("regions") or []
        quote = citation.get("quote") or ""
        if not regions:
            continue

        # Distribute quote text across regions if multiple regions exist
        words = quote.split()
        num_regions = len(regions)
        chunk_size = max(1, (len(words) + num_regions - 1) // num_regions)

        for idx, reg in enumerate(regions):
            rx = int(reg["x"] * PAGE_WIDTH)
            ry = int(reg["y"] * PAGE_HEIGHT)
            rw = int(reg["width"] * PAGE_WIDTH)
            rh = int(reg["height"] * PAGE_HEIGHT)

            # Faint guide box so exact alignment with SVG overlay is verifiable
            draw.rectangle([rx, ry, rx + rw, ry + rh], outline="#CBD5E1", width=1)

            part_words = words[idx * chunk_size : (idx + 1) * chunk_size]
            part_text = " ".join(part_words) if part_words else quote
            text_y = ry + max(4, (rh - 26) // 2)
            draw.text((rx + 8, text_y), part_text, font=font_quote, fill="#0F172A")

    # Footer watermark
    draw.line([72, PAGE_HEIGHT - 110, PAGE_WIDTH - 72, PAGE_HEIGHT - 110], fill="#E2E8F0", width=1)
    draw.text(
        (72, PAGE_HEIGHT - 88),
        f"SYNTHETIC MASKED PAGE • {PAGE_WIDTH}x{PAGE_HEIGHT}px • NOT AN ACTUAL PATIENT DOCUMENT",
        font=font_badge,
        fill="#64748B",
    )
    draw.text(
        (PAGE_WIDTH - 220, PAGE_HEIGHT - 88),
        f"Page {page_num} of {doc['page_count']}",
        font=font_badge,
        fill="#475569",
    )

    return img


def main():
    PAGES_OUT.mkdir(parents=True, exist_ok=True)
    DOWNLOADS_OUT.mkdir(parents=True, exist_ok=True)

    for mock_file in sorted(MOCKS_DIR.glob("*.json")):
        case_data = json.loads(mock_file.read_text(encoding="utf-8"))
        # Index citations by (document_id, page_number)
        citations_map = {}
        for fact in case_data.get("clinical_facts", []):
            for cit in fact.get("citations", []):
                key = (cit["document_id"], cit["page_number"])
                citations_map.setdefault(key, []).append(cit)

        for doc in case_data.get("documents", []):
            if not doc.get("masked_available"):
                continue

            rendered_pages = []
            for page in doc.get("pages", []):
                p_num = page["page_number"]
                cits = citations_map.get((doc["document_id"], p_num), [])
                img = render_page(case_data, doc, p_num, cits)
                out_path = PAGES_OUT / f"{doc['document_id']}_p{p_num}.png"
                img.save(out_path, "PNG")
                rendered_pages.append(img)

            dl = doc.get("download") or {}
            if dl.get("status") == "available" and rendered_pages:
                dl_path = DOWNLOADS_OUT / dl["file_name"]
                if doc.get("document_type") == "PDF":
                    rendered_pages[0].save(
                        dl_path,
                        "PDF",
                        save_all=True,
                        append_images=rendered_pages[1:],
                        resolution=150.0,
                    )
                else:
                    rendered_pages[0].save(dl_path, "PNG")

    print(f"Generated pages in {PAGES_OUT}")
    print(f"Generated downloads in {DOWNLOADS_OUT}")


if __name__ == "__main__":
    main()
