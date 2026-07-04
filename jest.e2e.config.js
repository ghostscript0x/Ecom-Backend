module.exports = {
  preset: 'ts-node-jest',
  testEnvironment: 'node',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'json'],
  rootDir: 'src',
  testRegex: '/src/test/e2e.all.spec.ts',
  collectCoverageFrom: ['**/*.{ts,tsx}', '!**/node_modules/**', '!**/test/**'],
  coverageDirectory: '../coverage',
  testMatch: ['**/test/e2e.all.spec.ts'],
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  globals: {
    'ts-jest': {
      isolatedModules: true,
      compilerOptions: {
        module: 'commonjs',
        target: 'ES2022',
        skipLibCheck: true,
        strict: true,
      },
    },
  },
};
