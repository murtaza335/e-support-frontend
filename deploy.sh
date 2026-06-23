#!/bin/bash

# 1. Zip the files locally
echo "📦 Packing build files..."
tar -czf build.tar.gz src .next public package.json package-lock.json next.config.js .env

# 2. Send the zip to the VM
echo "🚀 Sending to VM..."
scp build.tar.gz ticketing@10.250.7.107:~/ict-frontend/

# 3. SSH into the VM and execute the commands
echo "🔧 Extracting and restarting PM2 on VM..."
ssh ticketing@10.250.7.107 << 'EOF'
  cd ~/ict-frontend
  tar -xzf build.tar.gz
  rm build.tar.gz
  
  # Install dependencies
  npm install --omit=dev
  
  # Start or restart Next.js directly using the node_modules binary
  pm2 restart ict-frontend || pm2 start node_modules/next/dist/bin/next --name "ict-frontend" -- start
EOF

# 4. Clean up local zip
rm build.tar.gz
echo "✅ Deployment complete!"