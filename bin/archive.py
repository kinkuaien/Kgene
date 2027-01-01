"""Package a source-only project and a static website with no local course images."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


PROJECT = read("project.json")
VERSION = read("package.json")["version"]
RELEASE = f"{PROJECT['name']} v{VERSION}"
OUT = ROOT / "outputs"
FULL = OUT / RELEASE
LIGHT = OUT / "light" / RELEASE
WEB = OUT / "web" / RELEASE
ROOT_FILES = (
    ".gitignore", ".prettierrc.json", "package.json", "package-lock.json",
    "project.json", "tsconfig.json", "README.md", "CHANGELOG.md",
    "AGENTS.md", "CONTRIBUTING.md", "HANDOFF.md",
)
PATTERNS = {
    "app": r"[\w-]+(?:\.d)?\.(?:ts|tsx|css|svg)",
    "labs": r"[\w-]+\.(?:ts|tsx|css)",
    "bin": r"(?:[\w-]+\.(?:mjs|js|py|sh)|headers)",
    "course": r"(?:C\d{2}|topics|feedback|readings)\.json",
    "planning": r"(?:authoring|coverage|design|references|reuse|verification)\.md|(?:course-map|page-index|plates|sources)\.json",
    "ipad": r"(?:KgeneApp\.swift|Package\.swift\.in)",
    "verification": r"(?:(?:[\w-]+(?:\.test)?\.mjs)|ipad\.py|package\.py|Simulator\.swift|ui/(?:KgeneUITests\.swift|Host\.swift|project\.yml))",
}
SITE_PATTERN = (
    r"(?:index\.html|sw\.js|_headers|robots\.txt|licenses\.txt|icon\.svg|manifest\.webmanifest"
    r"|kgene-(?:180|192|512)\.png|study-[a-f0-9]{12}\.(?:js|css))"
)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def edition():
    assert re.fullmatch(r"\S+ v\d+\.\d+\.\d+", RELEASE)
    assert read("package.json")["name"] == PROJECT["id"]
    lock = read("package-lock.json")
    assert lock["version"] == lock["packages"][""]["version"] == VERSION
    assert (ROOT / "README.md").read_text().startswith("# " + RELEASE + "\n")
    line = next(t for t in (ROOT / "CHANGELOG.md").read_text().splitlines() if t.startswith("## "))
    match = re.fullmatch(r"## " + re.escape(RELEASE) + r"（(\d{4}) 年 (\d{1,2}) 月 (\d{1,2}) 日）", line)
    assert match, "更新日志与项目版本不匹配"
    meta = read(".local/assets.json")
    assert meta["release"] == RELEASE and not meta["preview"]
    assert all(digest(ROOT / "dist" / key) == val for key, val in meta["assets"].items())
    return (*map(int, match.groups()), 0, 0, 0)


def sources():
    items = {name: ROOT / name for name in ROOT_FILES}
    for folder, pattern in PATTERNS.items():
        base = ROOT / folder
        for path in sorted(base.rglob("*")):
            rel = path.relative_to(base).as_posix()
            if re.fullmatch(pattern, rel):
                items[folder + "/" + rel] = path
    for key, p in items.items():
        assert p.is_file() and not p.is_symlink() and p.resolve().is_relative_to(ROOT), key
        content = p.read_text(encoding="utf-8")
        if "\0" in content or str(Path.home()) + "/" in content:
            raise ValueError("不应包含二进制文件或本机用户路径 " + key)
    assert {name for name in items if name.startswith("course/")} == {
        *(f"course/C{i:02d}.json" for i in range(1, len(PROJECT["chapters"]) + 1)),
        "course/topics.json", "course/feedback.json", "course/readings.json",
    }
    return items


def site():
    items = {
        p.name: p for p in (ROOT / "dist").iterdir()
        if re.fullmatch(SITE_PATTERN, p.name) and p.is_file() and not p.is_symlink()
    }
    assert set(items) == set(read(".local/assets.json")["assets"]) | {"_headers", "sw.js", "robots.txt"}
    return items


def write_zip(folder, files, prefix, date):
    folder.mkdir(parents=True, exist_ok=True)
    dest = folder / (RELEASE + ".zip")
    tmp = dest.with_suffix(".zip.tmp")
    with ZipFile(tmp, "w", ZIP_DEFLATED, compresslevel=9) as archive:
        for name in sorted(files):
            entry = ZipInfo(prefix + name, date)
            entry.create_system = 3
            entry.external_attr = (0o100755 if name.endswith(".sh") else 0o100644) << 16
            archive.writestr(entry, files[name].read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(tmp) as archive:
        assert archive.testzip() is None
    tmp.replace(dest)
    print(dest.relative_to(ROOT), "·", len(files), "个文件")


def write_checksums(folder, suffixes):
    files = [folder / (RELEASE + ext) for ext in suffixes]
    data = "".join(f"{digest(p)}  {p.name}\n" for p in sorted(files) if p.is_file())
    if data:
        (folder / (RELEASE + ".sha256")).write_text(data, encoding="utf-8")


if __name__ == "__main__":
    date = edition()
    write_zip(FULL, sources(), RELEASE + "/", date)
    write_zip(WEB, site(), "", date)
    write_checksums(FULL, [".html", ".ipa", ".swiftpm.zip", ".zip", ".png"])
    write_checksums(LIGHT, [".html", ".ipa", ".swiftpm.zip"])
    write_checksums(WEB, [".zip"])
