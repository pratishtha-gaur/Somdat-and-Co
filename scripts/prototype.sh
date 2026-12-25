#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
export MONGODB_URI=mongodb://127.0.0.1:27017/somdat_prototype
export RESEND_API_KEY='' CLOUDINARY_URL='' MAIL_TO='' MAIL_FROM=''
export SITE_URL="http://localhost:3000"
if [[ -n "${CODEX_PREVIEW_HOST:-}" ]]; then
  export SITE_URL="https://$CODEX_PREVIEW_HOST"
fi
bash scripts/local-db.sh
if [[ "${1:-}" == admin ]]; then
  read -r -p 'Admin email: ' ADMIN_EMAIL
  read -rs -p 'New password (14-128 characters): ' ADMIN_PASSWORD
  echo
  ADMIN_EMAIL="$ADMIN_EMAIL" ADMIN_PASSWORD="$ADMIN_PASSWORD" npm run admin
  exit
fi
npm run seed -- --prototype
exec npm run dev -- -H 0.0.0.0 -p 3000
