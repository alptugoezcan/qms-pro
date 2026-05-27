#!/bin/bash
# QMS Pro — GitHub Pages Deploy Scripti
# Kullanım: chmod +x deploy.sh && ./deploy.sh

set -e

echo "Not: GitHub Pages sadece frontend yayınlar. AI backend proxy ayrı deploy edilir (server/ klasörü)."

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║       QMS Pro — GitHub Pages Deploy    ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Kullanıcı adı al
read -p "$(echo -e ${YELLOW}GitHub kullanıcı adınız: ${NC})" GH_USER
if [ -z "$GH_USER" ]; then
  echo -e "${RED}Hata: kullanıcı adı boş bırakılamaz.${NC}"; exit 1
fi

# Repo adı
read -p "$(echo -e ${YELLOW}Repo adı [varsayılan: qms-pro]: ${NC})" REPO_NAME
REPO_NAME=${REPO_NAME:-qms-pro}

REMOTE_URL="https://github.com/${GH_USER}/${REPO_NAME}.git"
PAGES_URL="https://${GH_USER}.github.io/${REPO_NAME}"

echo ""
echo -e "${BLUE}► Repo URL  :${NC} $REMOTE_URL"
echo -e "${BLUE}► Pages URL :${NC} $PAGES_URL"
echo ""

# Git init (varsa geç)
if [ ! -d ".git" ]; then
  echo -e "${BLUE}► git init...${NC}"
  git init
  git branch -M main
fi

# .gitignore
cat > .gitignore << 'GITIGNORE'
.DS_Store
Thumbs.db
*.log
node_modules/
.env
GITIGNORE

# Stage & commit
echo -e "${BLUE}► Dosyalar ekleniyor...${NC}"
git add .
git status --short

echo ""
read -p "$(echo -e ${YELLOW}Commit mesajı [varsayılan: 'feat: QMS Pro v4']: ${NC})" MSG
MSG=${MSG:-"feat: QMS Pro v4 — AI destekli gıda kalite paneli"}

git commit -m "$MSG"

# Remote
if git remote | grep -q "origin"; then
  echo -e "${BLUE}► Remote 'origin' zaten mevcut, güncelleniyor...${NC}"
  git remote set-url origin "$REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
fi

# Push
echo ""
echo -e "${BLUE}► GitHub'a gönderiliyor...${NC}"
git push -u origin main

echo ""
echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║           ✓ Deploy tamamlandı!         ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}► Repo   :${NC} https://github.com/${GH_USER}/${REPO_NAME}"
echo -e "${GREEN}► Adım   :${NC} Repo → Settings → Pages → Branch: main → Save"
echo -e "${YELLOW}► Demo   :${NC} $PAGES_URL  (2-3 dk sonra aktif)"
echo ""
