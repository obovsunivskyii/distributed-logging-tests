import fs from 'fs';


export class FileHelper {

  constructor(filePath) {
    this.filePath = filePath;
  }

  countLines() {
    const content = fs.readFileSync(this.filePath, 'utf-8');
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    return lines.length;
  }

  readFirstLines(lineCount) {
    const content = fs.readFileSync(this.filePath, 'utf-8');
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    return lines.slice(0, lineCount);
  }

  extractEventNumber(line) {
    const match = line.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : null;
  }

  extractAllEventNumbers() {
    const content = fs.readFileSync(this.filePath, 'utf-8');
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    const numbers = lines.map(line => this.extractEventNumber(line)).filter(num => num !== null);
    return numbers;
  }

  getFileSize() {
    const stats = fs.statSync(this.filePath);
    return stats.size;
  }
}

export class MathHelpers {

  static findMin(numbers) {
    if (!numbers || numbers.length === 0) {
      throw new Error('Array is empty or undefined');
    }

    let min = numbers[0];
    for (let i = 1; i < numbers.length; i++) {
      if (numbers[i] < min) {
        min = numbers[i];
      }
    }
    return min;
  }

  static findMax(numbers) {
    if (!numbers || numbers.length === 0) {
      throw new Error('Array is empty or undefined');
    }

    let max = numbers[0];
    for (let i = 1; i < numbers.length; i++) {
      if (numbers[i] > max) {
        max = numbers[i];
      }
    }
    return max;
  }
}