#!/bin/sh
cd "$(dirname "$0")" || exit 1
(sleep 1; open http://localhost:7870/ 2>/dev/null || xdg-open http://localhost:7870/ 2>/dev/null) &
exec python3 -m http.server 7870 --bind localhost
