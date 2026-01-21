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

function waitForContainer(containerName, targetStatus, maxWaitSeconds = 120) {
  console.log(`Wait for status "${targetStatus}" for ${containerName}...`);

  const startTime = Date.now();
  while ((Date.now() - startTime) / 1000 < maxWaitSeconds) {
    const status = exec(
      `docker inspect --format='{{.State.Status}}' ${containerName}`,
      { silent: true, ignoreError: true }
    )?.trim();

    if (status === targetStatus) {
      console.log(`${containerName} in status ${targetStatus}`);
      return true;
    }

    execSync('sleep 2');
  }

  console.log(`Timeout for ${containerName}`);
  return false;
}

async function globalSetup() {
  console.log('\n');
  console.log('Step 1: Preparing test directory...');

  if (fs.existsSync(TEST_DIR)) {
    console.log(`Removing old test directory: ${TEST_DIR}`);
    fs.rmSync(TEST_DIR, { recursive: true, force: true });
  }

  console.log(`Creating new test directory: ${TEST_DIR}`);
  fs.mkdirSync(TEST_DIR, { recursive: true });
  console.log('Directory is ready to use. \n');
  console.log('Step 2: Stopping and removing old containers...');

  exec('docker compose -f docker_compose_files/docker-compose.yml down --remove-orphans', { ignoreError: true, silent: true });

  const containers = ['agent', 'splitter', 'target_1', 'target_2'];
  for (const container of containers) {
    exec(`docker rm -f ${container}`, { ignoreError: true, silent: true });
  }
  console.log('Clean up is complete. \n');

  console.log('Step 3: Running containers...');
  exec('docker compose -f docker_compose_files/docker-compose.yml up -d');
  console.log('Containers are up and running. \n');

  console.log('Step 4: Waiting for all services to be ready...');

  execSync('sleep 5');

  for (const container of containers) {
    waitForContainer(container, 'running', 30);
  }

  console.log('All services are ready. \n');
  console.log('Step 5: Waiting for data transfer to complete...');
  waitForContainer('agent', 'exited', 120);
  execSync('sleep 5');
  console.log('');

  console.log('Debug: Checking container logs...');
  console.log('\n=== Agent logs ===');
  exec('docker logs agent 2>&1 | tail -20', { ignoreError: true });
  console.log('\n=== Target 1 logs ===');
  exec('docker logs target_1 2>&1 | tail -20', { ignoreError: true });
  console.log('\n=== Target 2 logs ===');
  exec('docker logs target_2 2>&1 | tail -20', { ignoreError: true });
  console.log('');

  console.log('Step 6: Copying files from containers...');
  console.log(`Destination: ${TEST_DIR}`);

  exec('docker cp target_1:/app/events.log ./tmp/project/target_1_events.log');
  console.log('"target_1_events.log" is been copied.');

  exec('docker cp target_2:/app/events.log ./tmp/project/target_2_events.log');
  console.log('"target_2_events.log" is been copied.');
  console.log('');

  const target1File = `${TEST_DIR}/target_1_events.log`;
  const target2File = `${TEST_DIR}/target_2_events.log`;

  if (fs.existsSync(target1File) && fs.existsSync(target2File)) {
    const lines1 = fs.readFileSync(target1File, 'utf-8').split('\n').filter(l => l.trim()).length;
    const lines2 = fs.readFileSync(target2File, 'utf-8').split('\n').filter(l => l.trim()).length;
    const total = lines1 + lines2;

    console.log(`Log files were successfully copied to ${TEST_DIR}`);
    console.log(`Target 1: ${lines1.toLocaleString()} lines`);
    console.log(`Target 2: ${lines2.toLocaleString()} lines`);
    console.log(`Total: ${total.toLocaleString()} lines`);
  } else {
    console.log('Files have not yet been created');
  }
  console.log('');
}
export default globalSetup;