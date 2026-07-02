#!/bin/bash
set -e

# 1. Build locally first to generate the standalone folder
echo "🏗️ Building Next.js application locally..."
npm run build

# 2. Pack ONLY the standalone production files
echo "📦 Packing production-ready files..."
# We combine standalone files with static assets next expects
cp -r .next/static .next/standalone/.next/
cp -r public .next/standalone/

cd .next/standalone
tar -czf ../../build.tar.gz .
cd ../../

# 3. Send the highly compressed package to the VM
echo "🚀 Sending to VM..."
scp build.tar.gz ticketing@10.250.7.107:~/ict-frontend/

# 4. SSH and unpack (NO NPM INSTALL NEEDED!)
echo "🔧 Extracting and restarting PM2 on VM..."
ssh ticketing@10.250.7.107 << 'EOF'
  set -e
  
  cd ~/ict-frontend
  
  # Clean old build files but keep your .env safe on the server
  rm -rf .next public server.js
  
  # Unpack the new production build
  tar -xzf build.tar.gz
  rm build.tar.gz
  
  # Smoothly restart the app using the clean server.js config
  echo "🔄 Restarting PM2 application..."
  pm2 restart ict-frontend --update-env
EOF

# 5. Local cleanup
rm -f build.tar.gz
echo "✅ Standalone Deployment complete!"