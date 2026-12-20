import { execSync } from 'child_process';

try {
  console.log('Building Vite frontend...');
  execSync('npx vite build', { stdio: 'inherit' });

  console.log('Building Node server with esbuild...');
  execSync('npx esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs', { stdio: 'inherit' });

  console.log('Build finished successfully.');
  process.exit(0);
} catch (err) {
  console.error('Build failed:', err);
  process.exit(1);
}
