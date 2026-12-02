#!/bin/sh
set -e

# Default PORT to 80 if not set (Cloud Run sets PORT=8080 automatically)
export PORT="${PORT:-80}"

# Default BACKEND_URL to http://backend:8080 for Docker Compose
export BACKEND_URL="${BACKEND_URL:-http://backend:8080}"

# Strip trailing slash from BACKEND_URL if present
BACKEND_URL=$(echo "$BACKEND_URL" | sed 's:/*$::')
export BACKEND_URL

# Default VITE_API_URL to /api/v1 (proxied through Nginx) unless explicitly overridden
export VITE_API_URL="${VITE_API_URL:-/api/v1}"

echo "Starting JobAreSure Frontend..."
echo "  PORT: $PORT"
echo "  BACKEND_URL: $BACKEND_URL"
echo "  VITE_API_URL: $VITE_API_URL"

# Generate runtime env-config.js for React app
cat <<EOF > /usr/share/nginx/html/env-config.js
window.__APP_CONFIG__ = {
  VITE_API_URL: "${VITE_API_URL}"
};
EOF

# Substitute environment variables into Nginx configuration
envsubst '${PORT} ${BACKEND_URL}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

exec "$@"
