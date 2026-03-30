#!/bin/bash

# ================================================================
#   GESFIN - Complete Setup & Launch Script (Mac/Linux)
# ================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "\n${CYAN}======================================================${NC}"
echo -e "${CYAN}  🚀 GESFIN - Complete Setup & Launch${NC}"
echo -e "${CYAN}======================================================${NC}\n"

# Check if Node.js is installed and version meets requirements
REQUIRED_NODE_VERSION="14.0.0"

install_node() {
    echo -e "${BLUE}ℹ️  Installing Node.js...${NC}"
    if command -v brew &> /dev/null; then
        brew install node
    elif command -v apt-get &> /dev/null; then
        sudo apt-get update && sudo apt-get install -y nodejs npm
    elif command -v yum &> /dev/null; then
        sudo yum install -y nodejs npm
    else
        echo -e "${RED}Unable to install automatically on this OS. Please install Node.js manually.${NC}"
        exit 1
    fi
}

if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}⚠ Node.js is not installed. Attempting automatic install...${NC}"
    install_node
fi

NODE_VERSION=$(node -v | sed 's/^v//')
if [ "$(printf '%s\n' "$REQUIRED_NODE_VERSION" "$NODE_VERSION" | sort -V | head -n1)" != "$REQUIRED_NODE_VERSION" ]; then
    echo -e "${YELLOW}⚠ Node.js version is $NODE_VERSION (requires >= $REQUIRED_NODE_VERSION).${NC}"
    echo -e "${BLUE}ℹ️  Attempting to install/update Node.js...${NC}"
    install_node
    NODE_VERSION=$(node -v | sed 's/^v//')
    if [ "$(printf '%s\n' "$REQUIRED_NODE_VERSION" "$NODE_VERSION" | sort -V | head -n1)" != "$REQUIRED_NODE_VERSION" ]; then
        echo -e "${RED}❌ Node.js upgrade failed, current version $NODE_VERSION is still < $REQUIRED_NODE_VERSION${NC}"
        exit 1
    fi
fi

echo -e "${GREEN}✅ Node.js version $NODE_VERSION OK${NC}"

# Check if PostgreSQL is installed and version meets requirements
REQUIRED_PSQL_VERSION="12.0"

install_postgresql() {
    echo -e "${BLUE}ℹ️  Installing PostgreSQL...${NC}"
    if command -v brew &> /dev/null; then
        brew install postgresql
        brew services start postgresql
    elif command -v apt-get &> /dev/null; then
        sudo apt-get update && sudo apt-get install -y postgresql postgresql-contrib
        sudo systemctl start postgresql
    elif command -v yum &> /dev/null; then
        sudo yum install -y postgresql-server postgresql-contrib
        sudo postgresql-setup initdb
        sudo systemctl start postgresql
    else
        echo -e "${RED}Unable to install PostgreSQL automatically on this OS. Please install it manually.${NC}"
        exit 1
    fi
}

if ! command -v psql &> /dev/null; then
    echo -e "${YELLOW}⚠ PostgreSQL is not installed. Attempting automatic install...${NC}"
    install_postgresql
fi

PSQL_VERSION=$(psql --version | awk '{print $3}')
if [ "$(printf '%s\n' "$REQUIRED_PSQL_VERSION" "$PSQL_VERSION" | sort -V | head -n1)" != "$REQUIRED_PSQL_VERSION" ]; then
    echo -e "${YELLOW}⚠ PostgreSQL version is $PSQL_VERSION (requires >= $REQUIRED_PSQL_VERSION).${NC}"
    echo -e "${BLUE}ℹ️  Attempting to install/update PostgreSQL...${NC}"
    install_postgresql
    PSQL_VERSION=$(psql --version | awk '{print $3}')
    if [ "$(printf '%s\n' "$REQUIRED_PSQL_VERSION" "$PSQL_VERSION" | sort -V | head -n1)" != "$REQUIRED_PSQL_VERSION" ]; then
        echo -e "${RED}❌ PostgreSQL upgrade failed, current version $PSQL_VERSION is still < $REQUIRED_PSQL_VERSION${NC}"
        exit 1
    fi
fi

echo -e "${GREEN}✅ PostgreSQL version $PSQL_VERSION OK${NC}"

echo -e "${BLUE}📦 Step 1: Installing backend dependencies...${NC}"
if [ -d "node_modules" ]; then
    echo -e "${YELLOW}⏭️  Backend dependencies already installed, skipping...${NC}"
else
    npm install
    echo -e "${GREEN}✓ Backend dependencies installed${NC}"
fi
echo ""

echo -e "${BLUE}📦 Step 2: Installing frontend dependencies...${NC}"
if [ -d "client/node_modules" ]; then
    echo -e "${YELLOW}⏭️  Frontend dependencies already installed, skipping...${NC}"
else
    cd client
    npm install
    cd ..
    echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
fi
echo ""

echo -e "${BLUE}🔧 Step 3: Checking environment configuration...${NC}"

if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠ .env file not found. Creating from defaults...${NC}"
    cat > .env << 'EOF'
NODE_ENV=development
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=49568254
DB_NAME=mern_dashboard
JWT_SECRET=your_jwt_secret_key_here_min_32_chars_long
JWT_SECRET_KEY=your_jwt_secret_key_for_clients_here
ENCRYPTION_SECRET=your_encryption_secret_hex_here
SMPT_HOST=smtp.gmail.com
SMPT_PORT=587
SMPT_SERVICE=gmail
SMPT_MAIL=your_email@gmail.com
SMPT_PASSWORD=your_app_password_here
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_SECRET_KEY=your_razorpay_secret_key
OS_USERNAME=your_openstack_username
OS_PASSWORD=your_openstack_password
OS_AUTH_URL=https://identity.api.rackspacecloud.com/v2.0
DASHBOARD_URL=http://localhost:5173
VITE_FIREBASE_API_KEY=your_firebase_api_key_here
EOF
    echo -e "${GREEN}✓ .env file created${NC}"
else
    echo -e "${GREEN}✓ .env file exists${NC}"
fi

if [ ! -f client/.env.local ]; then
    echo -e "${YELLOW}⚠ client/.env.local file not found. Creating...${NC}"
    cat > client/.env.local << 'EOF'
VITE_API_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=your_firebase_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=re-inventory-api.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=re-inventory-api
VITE_FIREBASE_STORAGE_BUCKET=re-inventory-api.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=453621594248
VITE_FIREBASE_APP_ID=1:453621594248:web:de1d8e8faa2b54b7a6073d
EOF
    echo -e "${GREEN}✓ client/.env.local file created${NC}"
else
    echo -e "${GREEN}✓ client/.env.local file exists${NC}"
fi

echo -e "${GREEN}✓ Environment configuration ready${NC}\n"

# Load DB config and auto-create DB if missing
if [ -f .env ]; then
    echo -e "${BLUE}ℹ️  .env exists; skipping creation${NC}"
    # Normalize CRLF to LF to avoid bash errors from Windows-style line endings
    if command -v dos2unix &> /dev/null; then
        dos2unix .env > /dev/null 2>&1 || true
    else
        sed -i 's/\r$//' .env
    fi

    source .env
    DB_NAME=${DB_NAME:-mern_dashboard}
    DB_USER=${DB_USER:-postgres}
    DB_HOST=${DB_HOST:-localhost}
    DB_PORT=${DB_PORT:-5432}
    DB_PASSWORD=${DB_PASSWORD:-}

    echo -e "${BLUE}🛢️  Step 4: Checking PostgreSQL database '$DB_NAME'...${NC}"

    export PGPASSWORD="$DB_PASSWORD"
    if ! psql -h "$DB_HOST" -U "$DB_USER" -p "$DB_PORT" -lqt | cut -d "|" -f1 | grep -qw "$DB_NAME"; then
        echo -e "${YELLOW}⚠ Database '$DB_NAME' not found, creating...${NC}"
        if createdb -h "$DB_HOST" -U "$DB_USER" -p "$DB_PORT" "$DB_NAME"; then
            echo -e "${GREEN}✓ Database '$DB_NAME' created successfully${NC}"
        else
            echo -e "${RED}❌ Failed to create database '$DB_NAME'. Please create it manually and rerun.${NC}"
            exit 1
        fi
    else
        echo -e "${GREEN}✓ Database '$DB_NAME' already exists${NC}"
    fi
    unset PGPASSWORD
else
    echo -e "${YELLOW}⚠ .env file missing; cannot check/create PostgreSQL database.${NC}"
fi


echo -e "${BLUE}🛢️  Step 4: Database setup${NC}"
echo -e "${YELLOW}⚠ Make sure PostgreSQL is running on localhost:5432${NC}"
echo -e "${YELLOW}⚠ Database: mern_dashboard (will be created by Sequelize)${NC}\n"

echo -e "${CYAN}======================================================${NC}"
echo -e "${GREEN}✅ Setup Complete! Starting servers...${NC}"
echo -e "${CYAN}======================================================${NC}\n"

echo -e "${YELLOW}📌 Server URLs:${NC}"
echo -e "${YELLOW}   Backend:  http://localhost:5000${NC}"
echo -e "${YELLOW}   Frontend: http://localhost:5173${NC}\n"

echo -e "${YELLOW}📝 Default Credentials:${NC}"
echo -e "${YELLOW}   Email:    admin@el-raed.com${NC}"
echo -e "${YELLOW}   Password: Password123!${NC}\n"
echo -e "${YELLOW}⚠️  IMPORTANT:${NC}"
echo -e "${YELLOW}   - Change this password immediately after first login!${NC}"
echo -e "${YELLOW}   - Update credentials in the application settings${NC}\n"

echo -e "${YELLOW}⚠ Press Ctrl+C to stop all servers${NC}\n"

# Function to handle Ctrl+C
cleanup() {
    echo -e "\n${YELLOW}👋 Shutting down...${NC}"
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true
    exit 0
}

# Set trap for Ctrl+C
trap cleanup SIGINT

# Start backend
echo -e "${BLUE}🚀 Starting backend server...${NC}\n"
npm run dev &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Start frontend
echo -e "\n${BLUE}🎨 Starting frontend server...${NC}\n"
cd client
npm run dev &
FRONTEND_PID=$!
cd ..

# Wait for all background processes
wait
