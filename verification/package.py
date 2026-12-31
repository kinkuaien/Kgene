"""Validate local editions. With --rebuild, also check a clean offline restore from the source zip."""
from __future__ import annotations

import argparse
import base64
from contextlib import contextmanager
from hashlib import sha256
from pathlib import Path, PurePosixPath
import json
import plistlib
import re
import shutil
import subprocess
import sys
import tempfile
from zipfile import ZipFile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "bin"))
from archive import (ROOT, PROJECT, VERSION, RELEASE, FULL, LIGHT, WEB, edition, digest,
                     read, site, sources)

ASSETS = read(".local/assets.json")
STAMP = (RELEASE + " / " + ASSETS["rev"]).encode()
INDEX = read("planning/page-index.json")
PACK = ROOT / ".local/reader/content.b64"


def present(folder, suffix):
    f = folder / (RELEASE + suffix)
    assert f.is_file() and f.stat().st_size, str(f)
    return f


def check_sums(folder, extensions):
    summary = present(folder, ".sha256").read_text().splitlines()
    expected = sorted(f"{digest(p)}  {p.name}" for p in (present(folder, e) for e in extensions))
    assert sorted(summary) == expected, folder.relative_to(ROOT)


@contextmanager
def checked(path):
    with ZipFile(path, metadata_encoding="utf-8") as z:
        assert z.comment == b""
        assert len(z.namelist()) == len(set(z.namelist()))
        for entry in z.infolist():
            rel = PurePosixPath(entry.filename)
            assert ".." not in rel.parts and not rel.is_absolute()
            assert not any(x.startswith(("._", ".DS_Store", "__MACOSX")) for x in rel.parts)
            assert (entry.external_attr >> 16) & 0o170000 != 0o120000, "不应有符号链接"
            assert not entry.comment and not entry.extra
        yield z


def compare_zip(path, items, prefix):
    with checked(path) as z:
        assert set(z.namelist()) == {prefix + name for name in items}
        for name, local in items.items():
            assert z.read(prefix + name) == local.read_bytes(), name


def check_html(folder, private):
    path = present(folder, ".html")
    marker = b'<script type="application/octet-stream" id="kgene-plates">'
    with path.open("rb") as stream:
        body = stream.read(path.stat().st_size - (INDEX["size"] if private else 0))
        if private:
            end = body.index(marker) + len(marker)
            body = body[:end]
            stream.seek(end)
            h = sha256()
            n = INDEX["size"]
            while n:
                chunk = stream.read(min(n, 2**20))
                assert chunk
                h.update(chunk)
                n -= len(chunk)
            assert h.hexdigest() == INDEX["digest"]
            assert stream.read() == b"</script></body></html>"
        else:
            assert marker not in body and body.endswith(b"</script></body></html>")
            assert not stream.read()
    assert STAMP in body and b'default-src \'none\'' in body
    assert (b'<meta name="kgene-public"' in body.split(b"</head>",1)[0]) == (not private)
    assert b'<template id="kgene-licenses">' in body
    assert not re.search(br'<(?:img|script|link)\b[^>]*\s(?:src|href)=["\'](?:https?:|//)', body, re.I)
    for name in ASSETS["assets"]:
        if name.endswith((".js", ".css")):
            assert (ROOT / "dist" / name).read_bytes() in body, name


def check_apple(folder, private):
    ipa_root = "Payload/Kgene.app/"
    swift_root = RELEASE + ".swiftpm/"
    build_no = 0
    for n in VERSION.split("."):
        build_no = build_no * 100 + int(n)
    with checked(present(folder, ".ipa")) as ipa, checked(present(folder, ".swiftpm.zip")) as swift:
        app = {n[len(ipa_root):] for n in ipa.namelist() if not n.endswith("/")}
        src = {n[len(swift_root):] for n in swift.namelist() if not n.endswith("/")}
        assert all(n.startswith(ipa_root) for n in ipa.namelist() if not n.endswith("/"))
        assert all(n.startswith(swift_root) for n in swift.namelist() if not n.endswith("/"))
        assert not any("_CodeSignature" in n or n.endswith(".mobileprovision") for n in app)
        assert not any("Simulator" in p or "UITests" in p for p in src)
        def app_data(name):
            return ipa.read(ipa_root + name)
        def src_data(name):
            return swift.read(swift_root + name)
        plist = plistlib.loads(app_data("Info.plist"))
        assert plist["CFBundleIdentifier"] == "app.genetics.interactivebook"
        assert plist["CFBundleDisplayName"] == PROJECT["short"]
        assert plist["CFBundleShortVersionString"] == VERSION
        assert plist["CFBundleVersion"] == str(build_no)
        assert plist["MinimumOSVersion"] == "16.0"
        assert plist["UIDeviceFamily"] == [2] and plist["DTPlatformName"] == "iphoneos"
        assert "arm64" in plist["UIRequiredDeviceCapabilities"]
        assert len(plist["UISupportedInterfaceOrientations~ipad"]) == 4
        assert app_data("Kgene")[:8] == bytes.fromhex("cffaedfe0c000001")
        assert app_data("Assets.car") and any(n.startswith("AppIcon") and "ipad" in n for n in app)
        assert src_data("Assets.xcassets/AppIcon.appiconset/Kgene.png").startswith(b"\x89PNG")
        for n in app | src:
            if not n.startswith("Web/"):
                raw = app_data(n) if n in app else src_data(n)
                assert str(Path.home()).encode() + b"/" not in raw, n
        assert src_data("KgeneApp.swift").decode() == (
            (ROOT / "ipad/KgeneApp.swift").read_text().replace("__APP_NAME__", PROJECT["name"])
        )
        assert src_data("Package.swift").decode() == (
            (ROOT / "ipad/Package.swift.in").read_text()
            .replace("__BUILD__", str(build_no)).replace("__VERSION__", VERSION)
        )
        pages = {"Web/pages/" + k + ".webp" for k in INDEX["pages"]} if private else set()
        expected = {"Web/" + key for key in ASSETS["assets"]} | pages
        for group in [app, src]:
            assert {k for k in group if k.startswith("Web/")} == expected
        assert app - expected == {"AppIcon60x60@2x.png", "AppIcon76x76@2x~ipad.png", "Assets.car",
                                  "Kgene", "Info.plist", "PkgInfo"}
        assert src - expected == {"Assets.xcassets/Contents.json", "KgeneApp.swift", "Package.swift",
                                  "Assets.xcassets/AppIcon.appiconset/Kgene.png",
                                  "Assets.xcassets/AppIcon.appiconset/Contents.json"}
        for name in sorted(expected):
            content = app_data(name)
            assert content == src_data(name), name
            if name == "Web/index.html":
                assert STAMP in content
                assert (b'<meta name="kgene-public"' in content.split(b"</head>",1)[0]) != private
            elif name not in pages:
                assert sha256(content).hexdigest() == ASSETS["assets"][name[4:]]
        h = sha256()
        if private:
            for key in INDEX["pages"]:
                h.update(base64.b64encode(app_data("Web/pages/" + key + ".webp")))
            assert h.hexdigest() == INDEX["digest"]
        print(folder.relative_to(ROOT), "· iPad 版本、资源、图标和原页核对通过", len(expected), flush=True)


def run(*args, cwd=ROOT):
    subprocess.run([str(arg) for arg in args], cwd=cwd, check=True)


def clean_build(*, public=False):
    """Rebuild with the npm cache and the user's local copy, without fetching external packages."""
    with tempfile.TemporaryDirectory(prefix="kgene-rebuild-") as td:
        target = Path(td) / RELEASE
        with checked(present(FULL, ".zip")) as source:
            source.extractall(td)
        if shutil.which("gitleaks"):
            for directory in (target, ROOT / "dist"):
                run("gitleaks", "dir", "--no-banner", "--redact", "--no-color", directory)
        run("npm", "ci", "--offline", "--ignore-scripts", "--no-fund", "--no-audit", cwd=target)
        run("npm", "test", cwd=target)
        run("npm", "run", "build", cwd=target)
        for name, reference in site().items():
            assert digest(target / "dist" / name) == digest(reference), name
        if public:
            ref = present(LIGHT, ".html")
            assert digest(target / ref.relative_to(ROOT)) == digest(ref)
            print("已从纯源码离线重建公开站点和轻量 HTML，逐字节核对通过。")
            return
        run("npm", "run", "restore:slides", "--", present(FULL, ".html"), cwd=target)
        run("npm", "run", "build:private", cwd=target)
        for folder in (FULL, LIGHT):
            ref = present(folder, ".html")
            assert digest(target / ref.relative_to(ROOT)) == digest(ref), str(folder)
    print("全新目录内离线安装、全套单元测试、网页重建、个人图片恢复和两种 HTML 逐字节核对通过。")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--rebuild", action="store_true")
    parser.add_argument("--public", action="store_true", help="只检查公开站点和轻量发行物")
    parser.add_argument("--web-only", action="store_true", help="只检查网页和 HTML，不要求苹果开发工具")
    args = parser.parse_args()
    public = args.public or args.web_only
    if not __debug__:
        raise RuntimeError("验证脚本必须启用 Python 断言。")
    edition()
    if not public:
        assert digest(PACK) == INDEX["digest"] and PACK.stat().st_size == INDEX["size"]
    assert STAMP in (ROOT / "dist/index.html").read_bytes()
    assert ASSETS["rev"] in (ROOT / "dist/sw.js").read_text()
    assert len(INDEX["pages"]) == 1184
    assert read("dist/manifest.webmanifest")["name"] == PROJECT["name"]
    notices = (ROOT / "dist/licenses.txt").read_text()
    for dep, version in read("package.json")["dependencies"].items():
        assert dep + " " + version in notices, dep
    if not public:
        assert present(FULL, ".png").read_bytes().startswith(b"\x89PNG")
        check_sums(FULL, [".html", ".ipa", ".png", ".swiftpm.zip", ".zip"])
    if args.web_only:
        # Web-only builds may coexist with separately generated iPad artifacts.
        html = present(LIGHT, ".html")
        assert digest(html) + "  " + html.name in present(LIGHT, ".sha256").read_text().splitlines()
    else:
        check_sums(LIGHT, [".html", ".ipa", ".swiftpm.zip"])
    check_sums(WEB, [".zip"])
    compare_zip(present(FULL, ".zip"), sources(), RELEASE + "/")
    compare_zip(present(WEB, ".zip"), site(), "")
    print(RELEASE, ASSETS["rev"], "· 版本、摘要、许可证、源码与静态站点通过", flush=True)
    for folder in ([LIGHT] if public else [LIGHT, FULL]):
        check_html(folder, folder == FULL)
        if not args.web_only:
            check_apple(folder, folder == FULL)
    if not public:
        run("node", "verification/images.mjs")
    if args.rebuild:
        clean_build(public=public)
    print("发行包校验完成。")


if __name__ == "__main__":
    main()
