// Simple script to create placeholder assets
// This creates basic colored squares as placeholders

const fs = require('fs');
const path = require('path');

// Create a proper minimal PNG (1x1 transparent pixel)
const createSimplePNG = () => {
  // This is a valid 1x1 transparent PNG in base64
  return Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQIHWNgAAIAAAUAAY27m/MAAAAASUVORK5CYII=',
    'base64'
  );
};

const assetsDir = path.join(__dirname, '..', 'assets');

// Ensure assets directory exists
if (!fs.existsSync(assetsDir)) {
  fs.mkdirSync(assetsDir, { recursive: true });
}

// Create placeholder assets
const assets = ['icon.png', 'splash.png', 'adaptive-icon.png', 'favicon.png'];

assets.forEach(asset => {
  const filePath = path.join(assetsDir, asset);
  fs.writeFileSync(filePath, createSimplePNG());
  console.log(`Created ${asset}`);
});

console.log('All placeholder assets created successfully!');