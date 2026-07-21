#!/bin/bash
# ============================================================
# Skyprime Hospitality — Security Setup (UFW + Fail2ban)
# Configures firewall and SSH brute-force protection
# Run as root: sudo bash setup-security.sh
# ============================================================

set -euo pipefail

echo "═══════════════════════════════════════════════════"
echo "  Skyprime Hospitality — Security Configuration"
echo "═══════════════════════════════════════════════════"

# ── UFW Firewall ──────────────────────────────────────────────
echo ""
echo "▸ Configuring UFW firewall..."

# Reset to defaults
ufw --force reset

# Default policies
ufw default deny incoming
ufw default allow outgoing

# Allow essential ports
ufw allow 22/tcp comment "SSH"
ufw allow 80/tcp comment "HTTP"
ufw allow 443/tcp comment "HTTPS"

# Enable firewall (non-interactive)
echo "y" | ufw enable

echo "✓ UFW configured and enabled"
ufw status verbose

# ── Fail2ban ──────────────────────────────────────────────────
echo ""
echo "▸ Installing and configuring Fail2ban..."

apt-get update -qq
apt-get install -y -qq fail2ban

# Create jail configuration
cat > /etc/fail2ban/jail.local << 'EOF'
# ============================================================
# Skyprime Hospitality — Fail2ban Configuration
# ============================================================

[DEFAULT]
# Ban duration: 15 minutes
bantime  = 900
# Detection window: 10 minutes
findtime = 600
# Max retries before ban
maxretry = 5
# Use systemd backend
backend  = systemd

[sshd]
enabled  = true
port     = ssh
filter   = sshd
logpath  = /var/log/auth.log
maxretry = 5
bantime  = 900
EOF

# Enable and start fail2ban
systemctl enable fail2ban
systemctl restart fail2ban

echo "✓ Fail2ban installed and configured"
echo ""

# ── Summary ───────────────────────────────────────────────────
echo "═══════════════════════════════════════════════════"
echo "  Security setup complete!"
echo ""
echo "  UFW:       Enabled (allow 22, 80, 443)"
echo "  Fail2ban:  SSH jail active (5 retries, 15min ban)"
echo "═══════════════════════════════════════════════════"
