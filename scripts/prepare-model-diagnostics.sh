#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/package-mac.sh
task_probe="$PWD/.build/Storied Model Diagnostics.app"
mkdir -p "$task_probe/Contents/MacOS"
cp '.build/Storied.app/Contents/MacOS/StoriedHost' "$task_probe/Contents/MacOS/StoriedHost"
cp '.build/Storied.app/Contents/Info.plist' "$task_probe/Contents/Info.plist"
/usr/libexec/PlistBuddy -c 'Set :CFBundleIdentifier com.prestonhancock.storied.model-diagnostics' "$task_probe/Contents/Info.plist"
/usr/libexec/PlistBuddy -c 'Set :CFBundleName Storied Model Diagnostics' "$task_probe/Contents/Info.plist"
/usr/libexec/PlistBuddy -c 'Add :StoriedDevelopmentDiagnostics bool true' "$task_probe/Contents/Info.plist"
codesign --force --sign - --timestamp=none "$task_probe"
codesign --verify --deep --strict "$task_probe"
printf '%s\n' "Open in Finder, then click Run synthetic model test: $task_probe"
