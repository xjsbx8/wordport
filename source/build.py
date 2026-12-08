#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建脚本：把 src/ 下的模板、样式、脚本与 three.js 合并为单个自包含 HTML。

用法：python build.py            -> 生成 wordport.html
      python build.py --check    -> 只做语法与重名检查
"""
import base64
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
LIB = ROOT / "tools" / "lib"
OUT = ROOT / "wordport.html"


def b64(path):
    return "data:font/woff2;base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def three_iife():
    """把 three.module.min.js 末尾的 export 改写为 return，包成一个全局 IIFE。"""
    js = (LIB / "three.module.min.js").read_text(encoding="utf-8")
    m = re.search(r"export\s*\{([^}]*)\}\s*;?\s*$", js)
    if not m:
        raise SystemExit("three.js: 未找到末尾 export")
    pairs = []
    for item in m.group(1).split(","):
        item = item.strip()
        if not item:
            continue
        if " as " in item:
            a, b = item.split(" as ")
            pairs.append(b.strip() + ":" + a.strip())
        else:
            pairs.append(item + ":" + item)
    return "var THREE=(function(){" + js[: m.start()] + "\nreturn {" + ",".join(pairs) + "};})();"


def collect():
    files = sorted((SRC / "js").glob("*.js"))
    seen, dup = {}, []
    parts = []
    for f in files:
        text = f.read_text(encoding="utf-8")
        for line in text.splitlines():
            m = re.match(r"^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)", line)
            if m:
                name = m.group(1)
                if name in seen:
                    dup.append((name, seen[name], f.name))
                else:
                    seen[name] = f.name
        parts.append("/* ---- " + f.name + " ---- */\n" + text)
    return parts, dup


def main():
    check_only = "--check" in sys.argv
    parts, dup = collect()
    if dup:
        for name, a, b in dup:
            print("重名:", name, a, b)
        raise SystemExit("存在顶层重名声明")
    tpl = (SRC / "template.html").read_text(encoding="utf-8")
    css = (SRC / "style.css").read_text(encoding="utf-8")
    css = css.replace("__FONT700__", b64(LIB / "fredoka-latin-700-normal.woff2"))
    css = css.replace("__FONT600__", b64(LIB / "fredoka-latin-600-normal.woff2"))
    game = '(function(){\n"use strict";\n' + "\n".join(parts) + "\n})();"
    three = three_iife()
    for name, blob in (("three", three), ("game", game)):
        for bad in ("</script", "<!--", "<script"):
            if bad in blob:
                raise SystemExit(name + " 含有非法片段: " + bad)
    html = tpl.replace("/*__CSS__*/", css).replace("/*__THREE__*/", three).replace("/*__GAME__*/", game)
    for ph in ("/*__CSS__*/", "/*__THREE__*/", "/*__GAME__*/", "__FONT700__", "__FONT600__"):
        if ph in html:
            raise SystemExit("占位符未替换: " + ph)
    if check_only:
        print("检查通过：", len(parts), "个模块，", len(html.encode("utf-8")), "字节")
        return
    OUT.write_text(html, encoding="utf-8")
    print("OK", OUT, len(html.encode("utf-8")), "bytes,", len(parts), "modules")


if __name__ == "__main__":
    main()
