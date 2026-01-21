import { execSync } from 'child_process';
import fs from 'fs';
import { TEST_DIR } from './test.config.js';

function exec(command, options = {}) {
  try {
    return execSync(command, {
      encoding: 'utf-8',
      stdio: options.silent ? 'pipe' : 'inherit',
      ...options
    });
  } catch (error) {
    if (!options.ignoreError) {
      throw error;
    }
    return null;
  }
}

async function globalTeardown() {
  console.log('Step 1: Stopping and removing Docker containers...');

  exec('docker compose -f docker_compose_files/docker-compose.yml down --remove-orphans', { ignoreError: true });

  const containers = ['agent', 'splitter', 'target_1', 'target_2'];
  for (const container of containers) {
    exec(`docker rm -f ${container}`, { ignoreError: true, silent: true });
  }
  console.log('Containers installed and removed\n');
  console.log('Step 2: Clean up test directory...');

  if (fs.existsSync(TEST_DIR)) {
    console.log(`Clearing content: ${TEST_DIR}`);

    const files = fs.readdirSync(TEST_DIR);
    for (const file of files) {
      const filePath = `${TEST_DIR}/${file}`;
      fs.rmSync(filePath, { recursive: true, force: true });
    }

    console.log(`Clearing content is done in ${TEST_DIR}`);
  }
}
export default globalTeardown;

