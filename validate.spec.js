import { test, expect } from '@playwright/test';
import fs from 'fs';
import {
  TEST_DIR,
  TARGET_1_FILE,
  TARGET_2_FILE,
  EXPECTED_TOTAL_LINES,
  MIN_DISTRIBUTION_PERCENT,
  MAX_DISTRIBUTION_PERCENT,
  LINE_COUNT_TOLERANCE_PERCENT,
  DATA_INTEGRITY_TOLERANCE_PERCENT,
  MIN_FILE_SIZE_MB,
  EVENT_NUMBER_REGEX
} from './test.config.js';
import { FileHelper, MathHelpers } from './utils/FileHelper.js';

test.describe('Data Distribution Validation Tests', () => {

  test.beforeAll(async () => {
    console.log(`\nTest directory: ${TEST_DIR}`);

    if (!fs.existsSync(TEST_DIR)) {
      throw new Error(`Test directory does not exist: ${TEST_DIR}\nPlease run setup script first!`);
    }
  });

  test.describe('Smoke Tests', () => {

    test('Target 1 events file should exist', async () => {
      expect(fs.existsSync(TARGET_1_FILE)).toBe(true);
    });

    test('Target 2 events file should exist', async () => {
      expect(fs.existsSync(TARGET_2_FILE)).toBe(true);
    });

    test('Both files should not be empty', async () => {
      const target1Helper = new FileHelper(TARGET_1_FILE);
      const target2Helper = new FileHelper(TARGET_2_FILE);

      const size1 = target1Helper.getFileSize();
      const size2 = target2Helper.getFileSize();

      expect(size1).toBeGreaterThan(0);
      expect(size2).toBeGreaterThan(0);
    });

    test('Files should have reasonable size (> 10MB)', async () => {
      const target1Helper = new FileHelper(TARGET_1_FILE);
      const target2Helper = new FileHelper(TARGET_2_FILE);

      const size1 = target1Helper.getFileSize();
      const size2 = target2Helper.getFileSize();

      const size1MB = size1 / 1024 / 1024;
      const size2MB = size2 / 1024 / 1024;

      console.log(`\nFile Sizes: Target 1 ${size1MB.toFixed(2)} MB | Target 2 ${size2MB.toFixed(2)} MB\n`);

      expect(size1MB).toBeGreaterThan(MIN_FILE_SIZE_MB);
      expect(size2MB).toBeGreaterThan(MIN_FILE_SIZE_MB);
    });

  });

  test.describe('Data Volume Tests', () => {

    let target1Lines;
    let target2Lines;
    let totalLines;

    test.beforeAll(async () => {
      const target1Helper = new FileHelper(TARGET_1_FILE);
      const target2Helper = new FileHelper(TARGET_2_FILE);

      target1Lines = target1Helper.countLines();
      target2Lines = target2Helper.countLines();
      totalLines = target1Lines + target2Lines;
    });

    test('Total lines should be ~1,000,000 (±0.5% tolerance)', async () => {
      const tolerance = Math.floor(EXPECTED_TOTAL_LINES * (LINE_COUNT_TOLERANCE_PERCENT / 100));
      const minAcceptable = EXPECTED_TOTAL_LINES - tolerance;
      const maxAcceptable = EXPECTED_TOTAL_LINES + tolerance;

      const diff = EXPECTED_TOTAL_LINES - totalLines;
      const diffPercent = ((diff / EXPECTED_TOTAL_LINES) * 100).toFixed(3);

      console.log(`\nLine Count: ${totalLines.toLocaleString()} / ${EXPECTED_TOTAL_LINES.toLocaleString()} (${diffPercent}% diff)\n`);

      expect(totalLines).toBeGreaterThanOrEqual(minAcceptable);
      expect(totalLines).toBeLessThanOrEqual(maxAcceptable);
    });

    test('Distribution should be balanced (10% - 90%)', async () => {
      const target1Percent = (target1Lines / totalLines) * 100;
      const target2Percent = (target2Lines / totalLines) * 100;

      console.log(`\nDistribution: Target 1 ${target1Percent.toFixed(2)}% | Target 2 ${target2Percent.toFixed(2)}%\n`);

      expect(target1Percent).toBeGreaterThanOrEqual(MIN_DISTRIBUTION_PERCENT);
      expect(target1Percent).toBeLessThanOrEqual(MAX_DISTRIBUTION_PERCENT);
      expect(target2Percent).toBeGreaterThanOrEqual(MIN_DISTRIBUTION_PERCENT);
      expect(target2Percent).toBeLessThanOrEqual(MAX_DISTRIBUTION_PERCENT);
    });

  });

  test.describe('Data Quality Tests', () => {

    test('First 1000 lines should match expected format', async () => {
      const target1Helper = new FileHelper(TARGET_1_FILE);
      const target2Helper = new FileHelper(TARGET_2_FILE);

      const lines1 = target1Helper.readFirstLines(500);
      const lines2 = target2Helper.readFirstLines(500);
      const allLines = [...lines1, ...lines2];

      let validCount = 0;
      let invalidCount = 0;
      const invalidExamples = [];

      allLines.forEach((line) => {
        if (line.match(EVENT_NUMBER_REGEX)) {
          validCount++;
        } else {
          invalidCount++;
          if (invalidExamples.length < 5) {
            invalidExamples.push(line.substring(0, 50) + '...');
          }
        }
      });

      const validPercent = ((validCount / allLines.length) * 100).toFixed(2);

      console.log(`\nFormat Validation (sample 1000): ${validCount} valid (${validPercent}%), ${invalidCount} invalid\n`);
      expect(validCount / allLines.length).toBeGreaterThan(0.95);
    });

    test('Event numbers should be valid integers in range 1-1,000,000', async () => {
      const target1Helper = new FileHelper(TARGET_1_FILE);
      const target2Helper = new FileHelper(TARGET_2_FILE);

      const lines1 = target1Helper.readFirstLines(100);
      const lines2 = target2Helper.readFirstLines(100);
      const allLines = [...lines1, ...lines2];

      const helper = target1Helper;

      let validCount = 0;
      let outOfRangeCount = 0;
      let nullCount = 0;

      allLines.forEach(line => {
        const eventNum = helper.extractEventNumber(line);

        if (eventNum === null) {
          nullCount++;
        } else if (eventNum < 1 || eventNum > EXPECTED_TOTAL_LINES) {
          outOfRangeCount++;
        } else {
          validCount++;
        }
      });

      console.log(`\nEvent Number Validation (sample 200): ${validCount} valid, ${outOfRangeCount} out of range\n`);

      expect(validCount).toBe(allLines.length);
    });

  });

  test.describe('Data Integrity Analysis', () => {

    let allEventNumbers;

    test.beforeAll(async () => {
      console.log('\nExtracting event numbers (~30 seconds)...\n');
      const target1Helper = new FileHelper(TARGET_1_FILE);
      const target2Helper = new FileHelper(TARGET_2_FILE);

      const numbers1 = target1Helper.extractAllEventNumbers();
      const numbers2 = target2Helper.extractAllEventNumbers();
      allEventNumbers = [...numbers1, ...numbers2];
    });

    test('Completeness and uniqueness analysis (with tolerance)', async () => {
      const totalExtracted = allEventNumbers.length;
      const uniqueNumbers = new Set(allEventNumbers);
      const uniqueCount = uniqueNumbers.size;
      const duplicatesCount = totalExtracted - uniqueCount;

      const minNumber = MathHelpers.findMin(allEventNumbers);
      const maxNumber = MathHelpers.findMax(allEventNumbers);

      const missingNumbers = [];
      for (let i = 1; i <= EXPECTED_TOTAL_LINES; i++) {
        if (!uniqueNumbers.has(i)) {
          missingNumbers.push(i);
        }
      }

      const duplicateNumbers = [];
      const numberCounts = {};
      allEventNumbers.forEach(num => {
        numberCounts[num] = (numberCounts[num] || 0) + 1;
      });
      Object.keys(numberCounts).forEach(num => {
        if (numberCounts[num] > 1) {
          duplicateNumbers.push({ number: parseInt(num), count: numberCounts[num] });
        }
      });
      duplicateNumbers.sort((a, b) => b.count - a.count);

      const duplicatesPercent = ((duplicatesCount / totalExtracted) * 100).toFixed(3);
      const missingPercent = ((missingNumbers.length / EXPECTED_TOTAL_LINES) * 100).toFixed(3);

      const maxAcceptableErrorPercent = DATA_INTEGRITY_TOLERANCE_PERCENT;

      console.log(`\nData Integrity Analysis:`);
      console.log(`  Extracted: ${totalExtracted.toLocaleString()} | Expected: ${EXPECTED_TOTAL_LINES.toLocaleString()}`);
      console.log(`  Unique: ${uniqueCount.toLocaleString()} | Duplicates: ${duplicatesCount.toLocaleString()} (${duplicatesPercent}%)`);
      console.log(`  Missing: ${missingNumbers.length.toLocaleString()} (${missingPercent}%) | Range: ${minNumber}-${maxNumber}`);

      const duplicatesAcceptable = parseFloat(duplicatesPercent) <= maxAcceptableErrorPercent;
      const missingAcceptable = parseFloat(missingPercent) <= maxAcceptableErrorPercent;

      const dupStatus = duplicatesAcceptable ? 'PASS' : 'FAIL';
      const missStatus = missingAcceptable ? 'PASS' : 'FAIL';
      console.log(`  Result: Duplicates ${dupStatus} (${duplicatesPercent}%), Missing ${missStatus} (${missingPercent}%)\n`);

      expect(parseFloat(duplicatesPercent)).toBeLessThanOrEqual(maxAcceptableErrorPercent);
      expect(parseFloat(missingPercent)).toBeLessThanOrEqual(maxAcceptableErrorPercent);
    });

  });

  test.describe('TCP Block Behavior Analysis', () => {

    test('TCP block splitting analysis (informational)', async () => {
      const target1Helper = new FileHelper(TARGET_1_FILE);
      const target2Helper = new FileHelper(TARGET_2_FILE);

      const lines1 = target1Helper.readFirstLines(1000);
      const lines2 = target2Helper.readFirstLines(1000);

      const analysis = {
        target1: {
          complete: 0,
          truncatedStart: 0,
          other: 0
        },
        target2: {
          complete: 0,
          truncatedStart: 0,
          other: 0
        }
      };

      lines1.forEach(line => {
        if (line.startsWith('This is event number')) analysis.target1.complete++;
        else if (line.match(/^(event number|ent number)/)) analysis.target1.truncatedStart++;
        else analysis.target1.other++;
      });

      lines2.forEach(line => {
        if (line.startsWith('This is event number')) analysis.target2.complete++;
        else if (line.match(/^(event number|ent number)/)) analysis.target2.truncatedStart++;
        else analysis.target2.other++;
      });

      console.log(`\nTCP Block Splitting (sample 1000 lines):`);
      console.log(`  Target 1: ${analysis.target1.complete} complete, ${analysis.target1.truncatedStart} truncated`);
      console.log(`  Target 2: ${analysis.target2.complete} complete, ${analysis.target2.truncatedStart} truncated\n`);

      expect(true).toBe(true);
    });
  });
});
