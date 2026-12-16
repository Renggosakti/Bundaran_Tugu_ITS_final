#!/usr/bin/env python3
"""Bangun Bundaran_ITS_offline.html dengan meng-inline semua <script src="..."> dari index.html."""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT_RE = re.compile(
    r'<script\b[^>]*\bsrc=["\']([^"\']+)["\'][^>]*>\s*</script>',
    re.IGNORECASE,
)


def main():
    index_path = ROOT / 'index.html'
    html = index_path.read_text(encoding='utf-8')
    count = 0

    def inline_script(match):
        nonlocal count
        src = match.group(1)
        if re.match(r'^(?:https?:)?//', src):
            return match.group(0)
        script_path = (ROOT / src).resolve()
        if not script_path.is_file():
            raise FileNotFoundError(f'Skrip tidak ditemukan: {src}')
        js = script_path.read_text(encoding='utf-8')
        # Cegah isi JS menutup tag <script> lebih awal.
        js = re.sub(r'</script', lambda _: r'<\/script', js, flags=re.IGNORECASE)
        count += 1
        return f'<script>\n{js}\n</script>'

    output = SCRIPT_RE.sub(inline_script, html)
    output_path = ROOT / 'Bundaran_ITS_offline.html'
    output_path.write_text(output, encoding='utf-8')
    size_mb = output_path.stat().st_size / 1_000_000
    print(f'{count} skrip di-inline -> {output_path.name} ({size_mb:.1f} MB)')


if __name__ == '__main__':
    main()
