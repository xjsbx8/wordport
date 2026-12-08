#!/usr/bin/env python3
"""构建单文件、离线可运行的词根海港。"""
import base64
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
LIB = ROOT / "tools" / "lib"
OUT = ROOT / "wordport.html"


def font(name):
    return "data:font/woff2;base64," + base64.b64encode((LIB / name).read_bytes()).decode("ascii")


def main():
    files = sorted((SRC / "js").glob("*.js"))
    parts, seen, dup = [], {}, []
    for f in files:
        text = f.read_text(encoding="utf-8")
        for line in text.splitlines():
            m = re.match(r"^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)", line)
            if m:
                name = m.group(1)
                if name in seen:
                    dup.append((name, seen[name], f.name))
                seen[name] = f.name
        parts.append("/* ---- " + f.name + " ---- */\n" + text)
    if dup:
        raise SystemExit("顶层重名: " + str(dup))
    css = (SRC / "style.css").read_text(encoding="utf-8")
    css = css.replace("__FONT700__", font("fredoka-latin-700-normal.woff2"))
    css = css.replace("__FONT600__", font("fredoka-latin-600-normal.woff2"))
    three = (LIB / "three.iife.js").read_text(encoding="utf-8").strip()
    game = '(function(){\n"use strict";\n' + "\n".join(parts) + "\n})();"
    for name, blob in (("three", three), ("game", game)):
        for bad in ("</script", "<!--", "<script"):
            if bad in blob:
                raise SystemExit(name + " 含有非法片段: " + bad)
    html = (SRC / "template.html").read_text(encoding="utf-8")
    html = html.replace("/*__CSS__*/", css).replace("/*__THREE__*/", three).replace("/*__GAME__*/", game)
    for ph in ("/*__CSS__*/", "/*__THREE__*/", "/*__GAME__*/", "__FONT700__", "__FONT600__"):
        if ph in html:
            raise SystemExit("占位符未替换: " + ph)
    if "--check" not in sys.argv:
        OUT.write_text(html, encoding="utf-8")
    print("OK", OUT, len(html.encode("utf-8")), "bytes,", len(parts), "modules")


if __name__ == "__main__":
    main()
