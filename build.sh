#!/usr/bin/env bash
# Exit on error
set -e

echo "=== Building Frontend ==="
cd frontend
npm install
npm run build
cd ..

echo "=== Building Backend ==="
cd backend
pip install -r requirements.txt
cd ..

echo "=== Build Complete ==="
