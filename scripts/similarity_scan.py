"""Varrimento de similaridade: tópicos MDX do site vs manuais oficiais LPI (EN + PT).

Objectivo (D1 da auditoria 2026-12-09): detener expressão verbatim copiada dos
materiais LPI (CC BY-NC-ND 4.0) no conteúdo original do Linux de Camões.

Método (v2 — fonte: PDFs oficiais por manual, mais estáveis que as lições web):
- descarrega os PDFs oficiais LPI (pdfstore) de cada manual, EN e PT;
- extrai texto integral (pypdf) e normaliza (minúsculas, sem acentos);
- para cada tópico MDX: fração de 5-gramas nossos presentes no manual +
  fração de frases nossas (≥40 chars) presentes verbatim no manual;
- relatório JSON + sumário Markdown em docs/.

Uso: python scripts/similarity_scan.py [--limit N]
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import unicodedata
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
MDX_DIR = REPO / "frontend" / "src" / "content" / "manuals"
OUT_JSON = REPO / "docs" / "similarity-scan-2026-12-09.json"
OUT_MD = REPO / "docs" / "similarity-scan-2026-12-09.md"
PDF_CACHE = Path(sys.executable).parent.parent.parent / "AppData" / "Local" / "Temp" / "opencode" / "lpi-pdfs"

MATERIAL = {
    "010": "010-160",
    "020": "020-100",
    "030": "030-100",
    "050": "050-100",
    "101": "101-500",
    "102": "102-500",
}

UA = {"User-Agent": "LinuxDeCamoes-similarity-scan/1.0 (auditoria de proveniencia)"}


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.lower()
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def tokens(text: str) -> list[str]:
    return normalize(text).split()


def ngrams(words: list[str], n: int = 5) -> set[tuple]:
    return {tuple(words[i : i + n]) for i in range(len(words) - n + 1)}


def mdx_prose(path: Path) -> str:
    raw = path.read_text(encoding="utf-8", errors="replace")
    raw = re.sub(r"^import[\s\S]*?from\s+\"[^\"]+\"\s*$", "", raw, flags=re.M)
    raw = re.sub(r"<[A-Za-z][^>]*?/?>", " ", raw)
    return raw


def objective_of(raw: str) -> str | None:
    m = re.search(r'objective="([0-9]+(?:\.[0-9]+)?)"', raw)
    return m.group(1) if m else None


def fetch_pdf(url: str, dest: Path) -> bool:
    if dest.exists() and dest.stat().st_size > 10_000:
        return True
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            dest.write_bytes(resp.read())
        return True
    except Exception as exc:
        print(f"  aviso: falha a descarregar {url}: {type(exc).__name__}", flush=True)
        return False


def pdf_text(path: Path) -> str:
    from pypdf import PdfReader

    reader = PdfReader(str(path))
    chunks = []
    for page in reader.pages:
        try:
            chunks.append(page.extract_text() or "")
        except Exception:
            continue
    return "\n".join(chunks)


def score(ours: str, manual_norm: str, manual_grams: set) -> dict:
    o_words = tokens(ours)
    o_grams = ngrams(o_words)
    gram_overlap = len(o_grams & manual_grams) / len(o_grams) if o_grams else 0.0
    sentences = [s for s in re.split(r"[.!?;\n]+", ours) if len(normalize(s)) >= 40]
    verbatim = sum(1 for s in sentences if normalize(s) in manual_norm)
    return {
        "ngram_overlap": round(gram_overlap, 4),
        "sentence_verbatim": round(verbatim / len(sentences), 4) if sentences else 0.0,
        "n_our_grams": len(o_grams),
        "n_our_sentences": len(sentences),
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    args = ap.parse_args()

    # 1) descarregar + extrair manuais (EN e PT)
    manuals: dict[tuple[str, str], dict] = {}
    for code, material in MATERIAL.items():
        for lang in ("en", "pt"):
            dest = PDF_CACHE / f"LPI-Learning-Material-{material}-{lang}.pdf"
            url = f"https://learning.lpi.org/pdfstore/LPI-Learning-Material-{material}-{lang}.pdf"
            if not fetch_pdf(url, dest):
                continue
            try:
                text = pdf_text(dest)
            except Exception as exc:
                print(f"  aviso: falha a extrair {dest.name}: {type(exc).__name__}", flush=True)
                continue
            norm = normalize(text)
            manuals[(code, lang)] = {
                "norm": norm,
                "grams": ngrams(tokens(text)),
                "chars": len(text),
            }
            print(f"manual {material} {lang}: {len(text)} chars", flush=True)
            time.sleep(0.2)

    if not manuals:
        print("ERRO: nenhum manual obtido — abortar", flush=True)
        return 1

    # 2) pontuar cada tópico
    files = sorted(MDX_DIR.rglob("*.mdx"))
    if args.limit:
        files = files[: args.limit]

    results = []
    for i, path in enumerate(files, 1):
        code = path.parent.name
        raw = path.read_text(encoding="utf-8", errors="replace")
        objective = objective_of(raw)
        entry = {
            "file": str(path.relative_to(REPO)),
            "code": code,
            "objective": objective,
            "status": "ok",
        }
        prose = mdx_prose(path)
        scored = False
        for lang in ("en", "pt"):
            m = manuals.get((code, lang))
            if not m:
                continue
            entry[lang] = score(prose, m["norm"], m["grams"])
            scored = True
        if not scored:
            entry["status"] = "manual sem fonte"
        results.append(entry)
        worst = max(
            (entry.get(k, {}).get("ngram_overlap", 0) for k in ("en", "pt")), default=0.0
        )
        print(f"[{i}/{len(files)}] {path.name} obj={objective} worst={worst:.3f}", flush=True)

    OUT_JSON.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")

    def worst_of(r: dict) -> float:
        return max(r.get(k, {}).get("ngram_overlap", 0) for k in ("en", "pt"))

    flagged = [r for r in results if worst_of(r) >= 0.15]
    noted = [r for r in results if 0.05 <= worst_of(r) < 0.15]
    nosrc = [r for r in results if r["status"] != "ok"]

    lines = [
        "# Varrimento de similaridade — conteúdo Linux de Camões vs manuais oficiais LPI",
        "",
        f"- **Data:** 2026-12-09 · **Tópicos analisados:** {len(results)}",
        "- **Fonte:** PDFs oficiais LPI (`learning.lpi.org/pdfstore/`), EN e PT, por manual (texto integral).",
        "- **Método:** 5-gramas normalizados (minúsculas, sem acentos) + frases verbatim ≥40 chars, contra o manual completo do código do tópico.",
        f"- **Cobertura:** {len(results) - len(nosrc)}/{len(results)} tópicos pontuados.",
        f"- **Flag ≥0.15 de 5-gramas sobrepostos:** {len(flagged)} tópicos.",
        f"- **Nota 0.05–0.15:** {len(noted)} tópicos.",
        "",
        "## Tópicos com sobreposição mais alta",
        "",
        "| Tópico | Obj | worst 5-gramas | verbatim frases |",
        "|---|---|---|---|",
    ]
    for r in sorted(results, key=worst_of, reverse=True)[:15]:
        verb = max(r.get(k, {}).get("sentence_verbatim", 0) for k in ("en", "pt"))
        lines.append(
            f"| `{r.get('file','?').split('/')[-1]}` | {r.get('objective','?')} | {worst_of(r):.3f} | {verb:.3f} |"
        )
    lines += ["", "## Tópicos sem fonte comparável", ""]
    for r in nosrc[:40]:
        lines.append(f"- `{r.get('file')}` — {r['status']}")
    lines += [
        "",
        "## Leitura",
        "",
        "- Sobreposição baixa (<0.05) = expressão própria; factos/sílabo partilhados não contaminam a métrica.",
        "- Flag ≥0.15 exige revisão manual (pode ser coincidência de tabelas/listas curtas, ou cópia real).",
        "- Comparar contra o manual inteiro inflaciona ligeiramente a métrica (tema comum), mas é o teste conservador correcto.",
        "- Este varrimento é due diligence documental, não parecer jurídico.",
        "",
    ]
    OUT_MD.write_text("\n".join(lines), encoding="utf-8")
    print(f"\nRelatório: {OUT_MD} · JSON: {OUT_JSON}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())