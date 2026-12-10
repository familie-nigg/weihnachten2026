#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null; then echo "Bitte zuerst Node.js installieren: https://nodejs.org"; read -n1; exit 1; fi
(sleep 2; open "http://localhost:8080") &
node server.mjs
