#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
# Apple's converter creates an Xcode wrapper; signing/distribution remain developer-account operations.
xcrun safari-web-extension-converter "$ROOT/extensions/coursecompass-companion" --project-location "$ROOT/native/safari/generated" --app-name "CourseCompass Companion" --bundle-identifier za.co.docheng.coursecompass.companion --swift --no-open
