// Stops early with a clear message when Node.js is too old for the local preview.
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 18 || (major === 18 && minor < 17)) {
  console.error(`\nHigher Path needs Node.js 18.17 or later. You have ${process.version}.\nInstall the LTS version from https://nodejs.org and try again.\n`);
  process.exit(1);
}
