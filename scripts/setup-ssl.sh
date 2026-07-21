#!/bin/bash
# ============================================================
# Skyprime Hospitality — SSL Certificate Setup
# Provisions Let's Encrypt certificates via Certbot
# Run as root: sudo bash setup-ssl.sh
# ============================================================

set -euo pipefail

DOMAIN="YOUR_DOMAIN"
EMAIL="admin@YOUR_DOMAIN"

echo "═══════════════════════════════════════════════════"
echo "  Skyprime Hospitality — SSL Setup"
echo "  Domain: ${DOMAIN}"
echo "═══════════════════════════════════════════════════"

# ── Install Certbot ───────────────────────────────────────────
echo ""
echo "▸ Installing Certbot and Nginx plugin..."

apt-get update -qq
apt-get install -y -qq certbot python3-certbot-nginx

echo "✓ Certbot installed"

# ── Obtain certificate ────────────────────────────────────────
echo ""
echo "▸ Requesting SSL certificate for ${DOMAIN}..."

certbot --nginx \
    -d "$DOMAIN" \
    -d "www.${DOMAIN}" \
    --non-interactive \
    --agree-tos \
    --email "$EMAIL" \
    --redirect

echo "✓ SSL certificate obtained"

# ── Test renewal ──────────────────────────────────────────────
echo ""
echo "▸ Testing certificate auto-renewal..."

certbot renew --dry-run

echo "✓ Renewal test passed"

# ── Setup auto-renewal cron ───────────────────────────────────
echo ""
echo "▸ Configuring auto-renewal cron job..."

# Add cron job for auto-renewal (runs twice daily)
CRON_JOB="0 0,12 * * * certbot renew --quiet --deploy-hook 'systemctl reload nginx'"

# Check if cron job already exists
if ! crontab -l 2>/dev/null | grep -q "certbot renew"; then
    (crontab -l 2>/dev/null; echo "$CRON_JOB") | crontab -
    echo "✓ Auto-renewal cron job added"
else
    echo "✓ Auto-renewal cron job already exists"
fi

# ── Summary ───────────────────────────────────────────────────
echo ""
echo "═══════════════════════════════════════════════════"
echo "  SSL setup complete!"
echo ""
echo "  Certificate: /etc/letsencrypt/live/${DOMAIN}/"
echo "  Auto-renew:  Twice daily via cron"
echo "  Test:        certbot renew --dry-run"
echo "═══════════════════════════════════════════════════"
