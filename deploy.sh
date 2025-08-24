#!/bin/bash

# 3D Tetris GitHub Pages Deployment Script

echo "🎮 Starting 3D Tetris deployment..."

# Exit on any error
set -e

# Build the project
echo "📦 Building project for production..."
npm run build

# Navigate into the build output directory
cd dist

# Create .nojekyll file to bypass Jekyll processing
echo "📄 Creating .nojekyll file..."
touch .nojekyll

# Add custom 404 page for better SPA support
echo "🔄 Creating 404.html for SPA routing..."
cp index.html 404.html

# Initialize git repo if not exists
if [ ! -d .git ]; then
    echo "🔧 Initializing Git repository..."
    git init
    git checkout -b gh-pages
fi

# Add all files
echo "📋 Adding files to git..."
git add -A

# Commit changes
echo "💾 Committing changes..."
git commit -m "Deploy 3D Tetris to GitHub Pages - $(date)"

# Push to gh-pages branch
echo "🚀 Pushing to GitHub Pages..."
git push -f origin gh-pages

echo "✅ Deployment completed! Your 3D Tetris game will be available at:"
echo "   https://[your-username].github.io/3d_Tetris/"

cd -