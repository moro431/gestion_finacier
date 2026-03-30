#!/bin/bash

# ================================================================
#   GESFIN - Full Cleanup Script (Removes Dependencies & Software)
# ================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "\n${RED}======================================================${NC}"
echo -e "${RED}  🗑️  GESFIN - Full Cleanup Script${NC}"
echo -e "${RED}======================================================${NC}\n"

echo -e "${YELLOW}⚠️  WARNING: This will remove all local dependencies and uninstall Node.js & PostgreSQL!${NC}"
echo -e "${YELLOW}   Make sure you have backups if needed.${NC}\n"

read -p "Continue? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${BLUE}Cleanup cancelled.${NC}"
    exit 0
fi

# Detect OS
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    OS="linux"
elif [[ "$OSTYPE" == "darwin"* ]]; then
    OS="macos"
elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "win32" ]]; then
    OS="windows"
else
    OS="unknown"
fi

echo -e "${BLUE}🔍 Detected OS: $OS${NC}\n"

# Step 1: Remove local project dependencies
echo -e "${BLUE}🗑️  Step 1: Removing local project dependencies...${NC}"
rm -rf node_modules client/node_modules 2>/dev/null || true
rm -f package-lock.json pnpm-lock.yaml yarn.lock 2>/dev/null || true
rm -f .env client/.env.local 2>/dev/null || true
echo -e "${GREEN}✓ Local dependencies removed${NC}\n"

# Step 2: Uninstall Node.js and PostgreSQL
echo -e "${BLUE}🗑️  Step 2: Uninstalling Node.js and PostgreSQL...${NC}"

if [[ "$OS" == "linux" ]]; then
    echo -e "${YELLOW}ℹ️  Using apt-get for Linux...${NC}"
    sudo apt-get remove --purge -y nodejs npm postgresql postgresql-contrib 2>/dev/null || true
    sudo apt-get autoremove -y 2>/dev/null || true
    sudo apt-get autoclean 2>/dev/null || true
elif [[ "$OS" == "macos" ]]; then
    echo -e "${YELLOW}ℹ️  Using Homebrew for macOS...${NC}"
    brew uninstall --force node postgresql 2>/dev/null || true
    brew cleanup 2>/dev/null || true
elif [[ "$OS" == "windows" ]]; then
    echo -e "${YELLOW}ℹ️  Using Chocolatey for Windows...${NC}"
    choco uninstall -y nodejs-lts postgresql 2>/dev/null || true
else
    echo -e "${RED}❌ Unsupported OS. Please uninstall Node.js and PostgreSQL manually.${NC}"
    echo -e "${YELLOW}   - Node.js: https://nodejs.org/${NC}"
    echo -e "${YELLOW}   - PostgreSQL: https://www.postgresql.org/download/${NC}"
fi

echo -e "${GREEN}✓ Software uninstallation attempted${NC}\n"

# Step 3: Verify removal
echo -e "${BLUE}🔍 Step 3: Verifying removal...${NC}"
if command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js still installed: $(node -v)${NC}"
else
    echo -e "${GREEN}✅ Node.js removed${NC}"
fi

if command -v psql &> /dev/null; then
    echo -e "${RED}❌ PostgreSQL still installed: $(psql --version)${NC}"
else
    echo -e "${GREEN}✅ PostgreSQL removed${NC}"
fi

echo -e "\n${GREEN}======================================================${NC}"
echo -e "${GREEN}✅ Cleanup Complete!${NC}"
echo -e "${GREEN}======================================================${NC}\n"

echo -e "${BLUE}📋 Next steps:${NC}"
echo -e "${BLUE}   1. Run './setup.sh' (Linux/Mac) or 'setup.bat' (Windows) to reinstall everything${NC}"
echo -e "${BLUE}   2. Access your app at http://localhost:5000 (backend) and http://localhost:5173 (frontend)${NC}\n"

echo -e "${YELLOW}Happy coding! 🎉${NC}\n"