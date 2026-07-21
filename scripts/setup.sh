#!/bin/bash
# ============================================================
# Skyprime Hospitality — Master Setup Script
# Provisions a fresh Ubuntu VPS (Hostinger) with all
# dependencies, database, services, and configurations.
# Run as root: sudo bash setup.sh
# ============================================================

set -euo pipefail

# ── Configuration ─────────────────────────────────────────────
APP_USER="skyprime"
APP_DIR="/home/${APP_USER}/airport-wow"
DB_NAME="skyprime_db"
DB_USER="skyprime"
DB_PASS="changeme"   # ⚠ CHANGE THIS before running!

echo "═══════════════════════════════════════════════════"
echo "  Skyprime Hospitality — Server Setup"
echo "═══════════════════════════════════════════════════"

# ── 1. System update ─────────────────────────────────────────
echo ""
echo "▸ [1/9] Updating system packages..."

apt-get update -qq
apt-get upgrade -y -qq
apt-get install -y -qq \
    curl wget git unzip software-properties-common \
    build-essential libpq-dev

echo "✓ System updated"

# ── 2. Python 3.12 ───────────────────────────────────────────
echo ""
echo "▸ [2/9] Installing Python 3.12..."

add-apt-repository -y ppa:deadsnakes/ppa
apt-get update -qq
apt-get install -y -qq python3.12 python3.12-venv python3.12-dev python3-pip

# Set as default python3
update-alternatives --install /usr/bin/python3 python3 /usr/bin/python3.12 1

echo "✓ Python $(python3.12 --version) installed"

# ── 3. Node.js 20 (NodeSource) ───────────────────────────────
echo ""
echo "▸ [3/9] Installing Node.js 20..."

curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y -qq nodejs

echo "✓ Node.js $(node --version) installed"
echo "✓ npm $(npm --version) installed"

# ── 4. PostgreSQL 16 ─────────────────────────────────────────
echo ""
echo "▸ [4/9] Installing PostgreSQL 16..."

sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'
wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | apt-key add -
apt-get update -qq
apt-get install -y -qq postgresql-16

# Create database user and database
sudo -u postgres psql -c "CREATE USER ${DB_USER} WITH PASSWORD '${DB_PASS}';" 2>/dev/null || echo "  User ${DB_USER} already exists"
sudo -u postgres psql -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER};" 2>/dev/null || echo "  Database ${DB_NAME} already exists"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE ${DB_NAME} TO ${DB_USER};"

echo "✓ PostgreSQL 16 installed"
echo "✓ Database '${DB_NAME}' created with user '${DB_USER}'"

# ── 5. Nginx ─────────────────────────────────────────────────
echo ""
echo "▸ [5/9] Installing Nginx..."

apt-get install -y -qq nginx

echo "✓ Nginx installed"

# ── 6. Create application user ────────────────────────────────
echo ""
echo "▸ [6/9] Setting up application user and directories..."

# Create user if not exists
if ! id "$APP_USER" &>/dev/null; then
    useradd -m -s /bin/bash "$APP_USER"
    echo "✓ User '${APP_USER}' created"
else
    echo "  User '${APP_USER}' already exists"
fi

# Create project directories
mkdir -p "$APP_DIR"
mkdir -p "/home/${APP_USER}/backups/postgres"
mkdir -p "/var/www/certbot"
chown -R "${APP_USER}:${APP_USER}" "/home/${APP_USER}"

echo "✓ Directories configured"

# ── 7. Install application dependencies ──────────────────────
echo ""
echo "▸ [7/9] Installing application dependencies..."

# Python backend
if [ -d "${APP_DIR}/backend" ]; then
    cd "${APP_DIR}/backend"
    python3.12 -m venv venv
    source venv/bin/activate
    pip install --upgrade pip
    pip install -r requirements.txt
    deactivate
    echo "✓ Python dependencies installed"
else
    echo "  ⚠ Backend directory not found — skipping Python deps"
fi

# Node.js frontend
if [ -f "${APP_DIR}/package.json" ]; then
    cd "$APP_DIR"
    sudo -u "$APP_USER" npm ci
    sudo -u "$APP_USER" npm run build
    echo "✓ Node.js dependencies installed and built"
else
    echo "  ⚠ package.json not found — skipping Node deps"
fi

# ── 8. Copy configs and enable services ──────────────────────
echo ""
echo "▸ [8/9] Deploying configuration files..."

# Nginx config
cp "${APP_DIR}/nginx/skyprime.conf" /etc/nginx/sites-available/skyprime.conf
ln -sf /etc/nginx/sites-available/skyprime.conf /etc/nginx/sites-enabled/skyprime.conf
rm -f /etc/nginx/sites-enabled/default

# Test nginx config
nginx -t

# Systemd services
cp "${APP_DIR}/systemd/nextjs.service" /etc/systemd/system/nextjs.service
cp "${APP_DIR}/systemd/fastapi.service" /etc/systemd/system/fastapi.service

# Make scripts executable
chmod +x "${APP_DIR}/scripts/"*.sh

# Reload systemd
systemctl daemon-reload

echo "✓ Configuration files deployed"

# ── 9. Enable and start services ─────────────────────────────
echo ""
echo "▸ [9/9] Enabling and starting services..."

systemctl enable postgresql
systemctl enable nginx
systemctl enable nextjs
systemctl enable fastapi

systemctl restart postgresql
systemctl restart nginx
systemctl start nextjs
systemctl start fastapi

echo "✓ All services enabled and started"

# ── Summary ───────────────────────────────────────────────────
echo ""
echo "═══════════════════════════════════════════════════"
echo "  ✓ Setup Complete!"
echo "═══════════════════════════════════════════════════"
echo ""
echo "  Services:"
echo "    • PostgreSQL 16  → port 5432"
echo "    • FastAPI         → port 8000"
echo "    • Next.js         → port 3000"
echo "    • Nginx           → ports 80/443"
echo ""
echo "  Database:"
echo "    • Name: ${DB_NAME}"
echo "    • User: ${DB_USER}"
echo ""
echo "  Next steps:"
echo "    1. Update DB_PASS in this script & .env files"
echo "    2. Run: sudo bash scripts/setup-security.sh"
echo "    3. Run: sudo bash scripts/setup-ssl.sh"
echo "    4. Replace YOUR_DOMAIN in nginx config"
echo "    5. Set up rclone for backups: rclone config"
echo "    6. Add backup cron: crontab -e"
echo ""
echo "  Check status:"
echo "    systemctl status nextjs fastapi nginx postgresql"
echo "═══════════════════════════════════════════════════"
