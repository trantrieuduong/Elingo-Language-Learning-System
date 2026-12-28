"""Gom đặc tả, sơ đồ tuần tự, giao diện trong docs/ thành site MkDocs tại _site_src/."""
import json, re, shutil, subprocess, sys
from pathlib import Path

SPECS = Path("docs/usecases/specs")
SD = Path("docs/diagrams/sd")
OUT = Path("_site_src")
PAGES = OUT / "docs"
# Sơ đồ có tên không trùng đặc tả -> gắn vào trang đặc tả này
ALIAS = {"auth/login-google": "auth/login", "admin/users/view-user": "admin/users/view-users"}
# Thứ tự và tên nhóm theo báo cáo
GROUPS = {
    "auth": "Xác thực", "user": "Hồ sơ người dùng", "learning": "Học tập",
    "progress": "Tiến độ học tập", "notification": "Thông báo",
    "gamification": "Gamification", "premium": "Premium", "report": "Báo cáo",
    "battle": "Đấu trường từ vựng", "community": "Cộng đồng",
    "speaking": "Phòng luyện nói", "vocabulary": "Bộ từ vựng người dùng",
    "admin/community": "Quản lý cộng đồng", "admin/gamification": "Quản lý gamification",
    "admin/lessons": "Quản lý bài học", "admin/premium": "Quản lý premium",
    "admin/system": "Quản lý hệ thống", "admin/tag": "Quản lý thẻ chủ đề",
    "admin/users": "Quản lý người dùng", "admin/vocabulary": "Quản lý từ vựng",
}

shutil.rmtree(OUT, ignore_errors=True)
PAGES.mkdir(parents=True)

# 1. Render PlantUML -> SVG (bỏ tên sau @startuml để tên ảnh trùng tên file)
for src in SD.rglob("*.puml"):
    dst = PAGES / "img" / src.relative_to(SD)
    dst.parent.mkdir(parents=True, exist_ok=True)
    text = src.read_text(encoding="utf-8")
    dst.write_text(re.sub(r"(?m)^@startuml.*$", "@startuml", text), encoding="utf-8")
subprocess.run(["java", "-DPLANTUML_LIMIT_SIZE=16384", "-jar", sys.argv[1],
                "-tsvg", "-charset", "UTF-8", str(PAGES / "img/**.puml")], check=True)

# 2. Mỗi chức năng một trang
diagrams = {}
for svg in sorted((PAGES / "img").rglob("*.svg")):
    key = svg.relative_to(PAGES / "img").with_suffix("").as_posix()
    diagrams.setdefault(ALIAS.get(key, key), []).append(key)

shutil.copy("docs/business-rules.md", PAGES / "business-rules.md")
nav = [{"Trang chủ": "index.md"}, {"Business Rules": "business-rules.md"}]
used = set()
for group, label in GROUPS.items():
    items = []
    for md in sorted((SPECS / group).glob("*.md")):
        key = md.relative_to(SPECS).with_suffix("").as_posix()
        body = md.read_text(encoding="utf-8")
        body = re.sub(r"\A\s*#+\s*", "# ", body)
        up = "../" * key.count("/")
        for d in diagrams.get(key, []):
            body += (f"\n\n## Sơ đồ tuần tự\n\nBấm vào sơ đồ để phóng to.\n\n"
                     f"[![Sơ đồ tuần tự]({up}img/{d}.svg)]({up}img/{d}.svg)\n")
            used.add(d)
        page = PAGES / f"{key}.md"
        page.parent.mkdir(parents=True, exist_ok=True)
        page.write_text(body, encoding="utf-8")
        items.append(f"{key}.md")
    if items:
        nav.append({label: items})

missed = {d for v in diagrams.values() for d in v} - used
if missed:
    print("CẢNH BÁO, sơ đồ chưa gắn vào trang nào:", sorted(missed))

# 3. Giao diện: mỗi màn hình một trang, bấm vào ảnh để phóng to
UI = Path("docs/ui-annotations")
UI_GROUPS = {
    "auth": "Xác thực", "profile": "Hồ sơ", "lesson": "Bài học", "flashcards": "Flashcard",
    "progress": "Tiến độ", "gamification": "Gamification", "premium": "Premium",
    "reports": "Báo cáo", "battle": "Đấu trường", "community": "Cộng đồng",
    "speaking": "Phòng luyện nói", "admin": "Quản trị",
}
unknown = {d.name for d in UI.iterdir() if d.is_dir()} - set(UI_GROUPS)
if unknown:
    sys.exit(f"Thư mục giao diện chưa khai báo trong UI_GROUPS: {sorted(unknown)}")
ui_nav = []
for group, label in UI_GROUPS.items():
    shutil.copytree(UI / group, PAGES / "ui" / group)
    items = []
    for page in sorted((PAGES / "ui" / group).glob("*.md")):
        text = page.read_text(encoding="utf-8")
        text = re.sub(r"(?m)^(!\[[^\]]*\]\(([^)]+)\))", r"[\1](\2)", text)
        page.write_text(text, encoding="utf-8")
        items.append(page.relative_to(PAGES).as_posix())
    ui_nav.append({label: items})
nav.append({"Giao diện": ui_nav})

(PAGES / "index.md").write_text(
    "# Phụ lục báo cáo Elingo\n\nĐặc tả chức năng, sơ đồ tuần tự và giao diện. "
    "Chọn chức năng ở menu hoặc dùng ô tìm kiếm.\n", encoding="utf-8")
(OUT / "mkdocs.yml").write_text(json.dumps({
    "site_name": "Phụ lục Elingo",
    "use_directory_urls": False,
    "theme": {"name": "material", "language": "vi", "features": ["navigation.top"]},
    "plugins": [{"search": {"lang": "en"}}],
    "nav": nav,
}, ensure_ascii=False, indent=2), encoding="utf-8")