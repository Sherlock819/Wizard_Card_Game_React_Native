# Wizard Card Game

A modern, intuitive wizard-themed card game built with React Native and Expo.

## Features

- 🎴 Beautiful animated card interactions
- 🧙‍♂️ Wizard-themed gameplay
- ✨ Smooth animations with Reanimated 3
- 🎨 Modern UI with gradients and effects
- 📱 Cross-platform (iOS, Android, Web)

## Tech Stack

- **React Native** 0.74.5
- **Expo** ~51.0.28
- **TypeScript** for type safety
- **Expo Router** for navigation
- **React Native Reanimated** 3.10.1 for smooth animations
- **React Native Gesture Handler** for touch interactions
- **React Native SVG** for vector graphics
- **Lottie** for complex animations
- **React Native Skia** for advanced graphics

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm start
   ```

3. Run on your preferred platform:
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Press `w` for web browser
   - Scan QR code with Expo Go app (make sure you have SDK 51 version)

## Troubleshooting

- **Expo Go Version Mismatch**: If you see "Project is incompatible with this version of Expo Go", install the correct version:
  - [Expo Go for SDK 51 (Android)](https://expo.dev/go?sdkVersion=51&platform=android&device=true)
  - [Expo Go for SDK 51 (iOS)](https://expo.dev/go?sdkVersion=51&platform=ios&device=true)
- **Web Version**: Always works regardless of Expo Go version - just press `w` to open in browser

## Project Structure

```
├── app/                 # Expo Router pages
├── src/
│   ├── components/      # Reusable UI components
│   ├── screens/         # Screen components
│   ├── types/           # TypeScript type definitions
│   └── utils/           # Utility functions and data
├── assets/              # Images, fonts, and other assets
└── ...config files
```

## Development

This project uses:

- TypeScript for type safety
- Path aliases for clean imports (`@/components`, `@/types`, etc.)
- Expo Router for file-based routing
- Modern React Native patterns with hooks

## Next Steps

After setting up the project, we'll work on:

1. Game mechanics and rules
2. Advanced animations and effects
3. Multiplayer functionality
4. Sound effects and music
5. Card collection and deck building
