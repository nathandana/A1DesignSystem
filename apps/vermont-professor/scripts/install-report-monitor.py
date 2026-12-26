"""Install the signed-in user's Vermont Professor report monitor on macOS."""

import os
import plistlib
import shutil
import subprocess
from pathlib import Path


def executable(name):
    located = shutil.which(name)
    if located is None:
        raise SystemExit(f"Install {name} and make it available on PATH.")
    return Path(located)


app = Path(__file__).resolve().parents[1]
library = Path.home() / "Library"
runtime = library / "Application Support" / "Vermont Professor" / "report-runtime"
runtime.mkdir(mode=0o700, parents=True, exist_ok=True)
dependencies = runtime / "node_modules"
if not dependencies.exists():
    dependencies.symlink_to(app / "node_modules", target_is_directory=True)

runner = runtime / "report-monitor.mjs"
for name in ["report-release.mjs", runner.name]:
    target = runtime / name
    shutil.copyfile(app / "scripts" / name, target)
    target.chmod(0o600)

node = executable("node")
path_entries = [
    str(node.parent),
    str(executable("codex").parent),
    str(executable("netlify").parent),
    "/opt/homebrew/bin",
    "/usr/local/bin",
    "/usr/bin",
    "/bin",
    "/usr/sbin",
    "/sbin",
]
label = "app.a1design.professor.reports"
config = library / "LaunchAgents" / (label + ".plist")
config.parent.mkdir(parents=True, exist_ok=True)
settings = {
    "Label": label,
    "ProgramArguments": [str(node), "--env-file=" + str(app / ".env.local"), str(runner)],
    "WorkingDirectory": str(app),
    "StartInterval": 300,
    "RunAtLoad": True,
    "EnvironmentVariables": {
        "PATH": os.pathsep.join(dict.fromkeys(path_entries)),
        "VP_REPORT_APP_ROOT": str(app),
    },
    "StandardOutPath": str(runtime / "last-run.log"),
    "StandardErrorPath": str(runtime / "errors.log"),
    "ProcessType": "Background",
}
config.write_bytes(plistlib.dumps(settings))
config.chmod(0o600)

domain = f"gui/{os.getuid()}"
service = f"{domain}/{label}"
if subprocess.run(["launchctl", "print", service], capture_output=True).returncode == 0:
    subprocess.run(["launchctl", "bootout", service], check=True)
subprocess.run(["launchctl", "bootstrap", domain, str(config)], check=True)
print("Installed the Vermont Professor report monitor. It checks every five minutes.")
