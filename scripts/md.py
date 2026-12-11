"""Convertit le Markdown restreint des analyses en HTML sûr.

Éléments acceptés : titres ## et ###, paragraphes, listes à puces (-) et numérotées (1.),
citations (>), **gras**, *italique* et liens [texte](adresse). Les adresses autorisées sont
https://, http:// et les liens internes du site (#fiche-..., #analyse-...). Tout le reste est
affiché comme du texte : aucun HTML brut n'est recopié.
"""
from __future__ import annotations

import html
import re

LINK = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")
BOLD = re.compile(r"\*\*(.+?)\*\*")
ITAL = re.compile(r"(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])")
SAFE_HREF = re.compile(r"^(https?://|#[a-z0-9-]+$)")


def inline(text: str) -> str:
    out, pos = [], 0
    for m in LINK.finditer(text):
        out.append(_fmt(text[pos:m.start()]))
        label, href = m.group(1), m.group(2)
        if SAFE_HREF.match(href):
            ext = href.startswith("http")
            attrs = ' target="_blank" rel="noopener noreferrer"' if ext else ""
            out.append(f'<a href="{html.escape(href, quote=True)}"{attrs}>{_fmt(label)}</a>')
        else:
            out.append(_fmt(m.group(0)))
        pos = m.end()
    out.append(_fmt(text[pos:]))
    return "".join(out)


def _fmt(text: str) -> str:
    s = html.escape(text, quote=False)
    s = BOLD.sub(r"<b>\1</b>", s)
    return ITAL.sub(r"<i>\1</i>", s)


def to_html(src: str) -> str:
    blocks: list[str] = []
    para: list[str] = []
    items: list[str] = []
    kind = ""  # "ul", "ol" ou "quote"

    def flush():
        nonlocal para, items, kind
        if para:
            blocks.append(f"<p>{inline(' '.join(para))}</p>")
            para = []
        if items:
            if kind == "quote":
                blocks.append("<blockquote>" + "".join(f"<p>{inline(i)}</p>" for i in items) + "</blockquote>")
            else:
                blocks.append(f"<{kind}>" + "".join(f"<li>{inline(i)}</li>" for i in items) + f"</{kind}>")
            items, kind = [], ""

    for raw in src.splitlines():
        line = raw.strip()
        if not line:
            flush()
            continue
        m_h = re.match(r"^(#{2,3})\s+(.*)$", line)
        m_ul = re.match(r"^[-*]\s+(.*)$", line)
        m_ol = re.match(r"^\d+[.)]\s+(.*)$", line)
        m_q = re.match(r"^>\s?(.*)$", line)
        if m_h:
            flush()
            level = len(m_h.group(1))
            blocks.append(f"<h{level}>{inline(m_h.group(2))}</h{level}>")
        elif m_ul or m_ol or m_q:
            k = "ul" if m_ul else "ol" if m_ol else "quote"
            if para or (items and kind != k):
                flush()
            kind = k
            items.append((m_ul or m_ol or m_q).group(1))
        elif items and kind != "quote":
            items[-1] += " " + line  # suite d'un élément de liste
        else:
            if items:
                flush()
            para.append(line)
    flush()
    return "\n".join(blocks)


if __name__ == "__main__":
    import sys
    print(to_html(sys.stdin.read()))
