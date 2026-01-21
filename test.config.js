import path from 'path';

export const TEST_DIR = './tmp/project';
export const TARGET_1_FILE = path.join(TEST_DIR, 'target_1_events.log');
export const TARGET_2_FILE = path.join(TEST_DIR, 'target_2_events.log');
export const EXPECTED_TOTAL_LINES = 1000000;
export const MIN_DISTRIBUTION_PERCENT = 10.0;
export const MAX_DISTRIBUTION_PERCENT = 90.0;
export const LINE_COUNT_TOLERANCE_PERCENT = 0.5;
export const DATA_INTEGRITY_TOLERANCE_PERCENT = 0.01;
export const MIN_FILE_SIZE_MB = 10;
export const EVENT_NUMBER_REGEX = /(This is event number [0-9]+|event number [0-9]+|ent number [0-9]+)/;

export default {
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
};
