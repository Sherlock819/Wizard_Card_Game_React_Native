module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      'react-native-reanimated/plugin',
      [
        'module-resolver',
        {
          root: ['./src'],
          alias: {
            '@': './src',
            '@/components': './src/components',
            '@/screens': './src/screens',
            '@/utils': './src/utils',
            '@/types': './src/types',
            '@/contexts': './src/contexts',
            '@/game': './src/game',
            '@/constants': './src/constants',
          },
        },
      ],
    ],
  };
};