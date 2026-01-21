# Distributed Logging System Tests

Automated E2E testing suite for a distributed logging system with TCP load balancing using Docker, Node.js, and Playwright.

## Table of Contents

- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Running Tests](#running-tests)
- [Test Suite](#test-suite)
- [Docker Architecture](#docker-architecture)
- [CI/CD](#cicd)
- [Project Structure](#project-structure)

## Overview

This project demonstrates automated testing for a 4-container distributed logging system:

- **Agent**: Generates 1,000,000 lines of test data
- **Splitter**: Distributes data across two targets using TCP load balancing
- **Target 1**: Receives and logs approximately 50% of data
- **Target 2**: Receives and logs approximately 50% of data

The test suite validates data integrity, distribution balance, and format correctness using Playwright Test Framework.

### Data Flow

1. **Agent** reads `core/application/agent/inputs/large_1M_events.log` and sends to Splitter
2. **Splitter** receives data and distributes to Target 1 and Target 2 using TCP
3. **Targets** write received data to `/app/events.log` inside their containers
4. **setup.js** copies files from containers to host using `docker cp`
5. **Tests** validate the copied files in `./tmp/project/`
6. **teardown.js** cleans up containers (preserves Docker images for reuse)

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- **Docker** and Docker Compose
- **npm** (comes with Node.js)

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Build Docker images (REQUIRED FOR LOCAL TEST)

```bash
docker compose -f docker_compose_files/docker-compose.yml build
```

This builds all 4 container images. Run this once, or after changes to `Dockerfile` or application code.

### 3. Run tests

```bash
npm test
```

This command:
- Runs `setup.js` (starts containers, waits for data transfer, copies files)
- Runs all Playwright tests (10 tests)
- Runs `teardown.js` (stops containers, cleans up)

## Running Tests

### Local Testing

```bash
# First time: build Docker images
docker compose -f docker_compose_files/docker-compose.yml build

# Run all tests
npm test

# Run with UI mode (interactive)
npx playwright test --ui

# Run with trace recording
npm run test:trace

# View test report
npm run test:report
```

## Test Suite

The suite contains **10 comprehensive tests** organized into 5 test suites:

### Suite 1: Smoke Tests (4 tests)

1. **Target 1 events file should exist** - Verifies `target_1_events.log` exists
2. **Target 2 events file should exist** - Verifies `target_2_events.log` exists
3. **Both files should not be empty** - File sizes > 0 bytes
4. **Files should have reasonable size (> 10MB)** - Each file > 10 MB

### Suite 2: Data Volume Tests (2 tests)

5. **Total lines should be ~1,000,000 (±0.5% tolerance)** - Validates line count with tolerance for TCP behavior (995,000 - 1,005,000 acceptable range)
6. **Distribution should be balanced (10% - 90%)** - Each target receives between 10%-90% of data (typical: ~50/50)

### Suite 3: Data Quality Tests (2 tests)

7. **First 1000 lines should match expected format** - Validates log format structure
8. **Event numbers should be valid integers in range 1-1,000,000** - Ensures event numbers are within expected range

### Suite 4: Data Integrity Analysis (1 test)

9. **Completeness and uniqueness analysis (with tolerance)** - Deep analysis of:
   - Total lines extracted vs expected
   - Unique event numbers vs duplicates
   - Missing event numbers
   - Data integrity with ±0.01% tolerance for TCP behavior

### Suite 5: TCP Block Behavior Analysis (1 test)

10. **TCP block splitting analysis (informational)** - Analyzes how TCP block boundaries affect line splitting (informational, always passes)

### Why Tolerances?

The tests account for **TCP block behavior** in distributed systems:
- Network retransmissions can cause duplicates
- Packet loss can cause missing data
- TCP blocks (~64KB) split events at block boundaries, not line boundaries
- This is **expected behavior** without application-level acknowledgments

## Docker Architecture

### Container Communication

All 4 containers run in a Docker bridge network (`app_network`):
- **agent** → sends data to **splitter:9997**
- **splitter** → distributes to **target_1:9997** and **target_2:9997**
- Containers use health checks to ensure services are ready before dependent services start



We use `docker cp` to copy files from containers after execution:

```bash
docker cp target_1:/app/events.log ./tmp/project/target_1_events.log
docker cp target_2:/app/events.log ./tmp/project/target_2_events.log
```

**Advantages:**
- Each container writes to its own `/app/events.log` independently
- No filename conflicts
- Clean separation of container and host filesystems
- Easier to understand and debug

**Trade-offs:**
- Files must be copied after containers finish (adds ~2 seconds)
- Slightly more complex setup script


## CI/CD

### GitHub Actions Workflow

See `.github/workflows/test.yml` for full configuration.

**Key features:**
- Runs on push/PR to main branches
- Tests on Node.js 18 and 20 (matrix strategy)
- Builds Docker images once per job
- Uploads test reports and data files on failure
- Caches npm dependencies for speed

**Workflow steps:**
1. Checkout code
2. Setup Node.js (with npm cache)
3. Install dependencies
4. Install Playwright browsers
5. Build Docker images (once per job)
6. Run tests (setup → tests → teardown)
7. Upload artifacts if tests fail

### Viewing Test Results

**On GitHub:**
- Go to Actions tab
- Click on workflow run
- View "playwright-report-node-XX" artifact (if tests failed)
- View "test-data-node-XX" artifact (if tests failed)

**Locally:**
```bash
npm test

npx playwright show-report
```

## Project Structure

```
.
├── .github/
│   └── workflows/
│       └── test.yml              # GitHub Actions CI/CD workflow
├── core/
│   └── application/
│       ├── agent/
│       │   ├── inputs/
│       │   │   └── large_1M_events.log  # Source data (1M lines)
│       │   ├── app.json
│       │   ├── inputs.json
│       │   └── outputs.json
│       ├── splitter/
│       │   ├── app.json
│       │   ├── inputs.json
│       │   ├── outputs.json
│       │   └── filter.json       # Splitter routing configuration
│       ├── target_1/
│       │   ├── app.json
│       │   ├── inputs.json
│       │   └── outputs.json
│       ├── target_2/
│       │   ├── app.json
│       │   ├── inputs.json
│       │   └── outputs.json
│       ├── app.js                # Main application (runs in all containers)
│       └── app.ts                # TypeScript source
├── docker_compose_files/
│   ├── docker-compose.yml        # Multi-container orchestration
│   └── Dockerfile                # Single Dockerfile for all services
├── utils/
│   └── FileHelper.js             # File operations helper classes
├── setup.js                      # Global setup (starts containers, copies files)
├── teardown.js                   # Global teardown (stops containers, cleanup)
├── test.config.js                # Test configuration constants
├── validate.spec.js              # Main test suite (10 tests)
├── playwright.config.js          # Playwright configuration
├── package.json                  # Node.js dependencies and scripts
├── .gitignore                    # Git ignore patterns
└── README.md                     # This file
```

## Technologies Used

- **Node.js** - JavaScript runtime environment
- **Docker** - Containerization platform
- **Docker Compose** - Multi-container orchestration
- **Playwright** - Modern E2E testing framework
- **GitHub Actions** - CI/CD automation
---