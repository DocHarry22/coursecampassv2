"""Offline verification of the exact assets offered by the test guide."""
import hashlib
import json
from pathlib import Path
import zipfile

root = Path(__file__).resolve().parents[1]
source = root / "extensions/coursecompass-companion"
assets = root / "public/companion"
manifest = json.loads((source / "manifest.json").read_text())
assert manifest["version"] == "0.3.0"
assert manifest["host_permissions"] == ["https://coursecompass-sa.thletsholo2.chatgpt.site/*"]
assert set(manifest["permissions"]) == {"activeTab", "storage", "scripting"}
assert (assets / "engine.js").read_bytes() == (source / "engine.js").read_bytes()
report = []
for browser, suffix in (("Chromium", ""), ("Firefox", "-firefox")):
    path = assets / ("coursecompass-companion" + suffix + ".zip")
    expected = dict(manifest)
    if suffix:
        expected["background"] = {"scripts": ["background.js"]}
    else:
        expected.pop("browser_specific_settings")
    with zipfile.ZipFile(path) as extension:
        assert extension.testzip() is None
        assert sorted(extension.namelist()) == sorted(p.name for p in source.iterdir())
        assert expected == json.loads(extension.read("manifest.json"))
        for name in extension.namelist():
            if name != "manifest.json":
                assert extension.read(name) == (source / name).read_bytes()
    report.append({"target": browser, "path": path.name, "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                   "package": "PASS", "installation": "NOT RUN"})

build = json.loads((assets / "native-practice-build.json").read_text())
apk = assets / build["artifact"]
checksum = hashlib.sha256(apk.read_bytes()).hexdigest()
assert checksum == build["sha256"] == Path(str(apk) + ".sha256").read_text().split()[0]
assert apk.stat().st_size == build["bytes"]
assert "uses-permission" not in (root / "native/android/app/src/main/AndroidManifest.xml").read_text()
assert not build["deviceTested"] and not build["networkPermissions"]
report.append({"target": "Offline Android practice", "path": apk.name, "sha256": checksum,
               "checksum": "PASS", "priorFrameworkResults": build["androidFrameworkTests"],
               "installation": "NOT RUN"})
print(json.dumps(report, indent=2))
