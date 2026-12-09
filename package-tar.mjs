// Packs the AppImage as a .tar.gz: release/<name>-<version>-x86_64.AppImage.tar.gz
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { productName, version } = JSON.parse(readFileSync('package.json', 'utf8'));
const appImage = `${productName}-${version}-x86_64.AppImage`;
execFileSync('tar', ['-czf', `${appImage}.tar.gz`, appImage], { cwd: 'release', stdio: 'inherit' });
console.log(`release/${appImage}.tar.gz`);
