/**
 * Simple diff viewer for showing file changes
 */
export class DiffViewer {
  /**
   * Generate a simple diff view
   * @param {string} original - Original content
   * @param {string} modified - Modified content
   * @param {string} filename - Name of the file
   * @returns {string} Formatted diff
   */
  static generateDiff(original, modified, filename) {
    const originalLines = original.split('\n');
    const modifiedLines = modified.split('\n');
    
    const diff = [];
    diff.push(`\x1b[1m--- ${filename} (original)\x1b[0m`);
    diff.push(`\x1b[1m+++ ${filename} (modified)\x1b[0m`);
    diff.push('');
    
    const maxLines = Math.max(originalLines.length, modifiedLines.length);
    
    for (let i = 0; i < maxLines; i++) {
      const origLine = originalLines[i];
      const modLine = modifiedLines[i];
      
      if (origLine === modLine) {
        // Unchanged line
        if (origLine !== undefined) {
          diff.push(`  ${origLine}`);
        }
      } else if (origLine === undefined) {
        // Added line
        diff.push(`\x1b[32m+ ${modLine}\x1b[0m`);
      } else if (modLine === undefined) {
        // Removed line
        diff.push(`\x1b[31m- ${origLine}\x1b[0m`);
      } else {
        // Changed line
        diff.push(`\x1b[31m- ${origLine}\x1b[0m`);
        diff.push(`\x1b[32m+ ${modLine}\x1b[0m`);
      }
    }
    
    return diff.join('\n');
  }
  
  /**
   * Generate a summary of changes
   * @param {string} original - Original content
   * @param {string} modified - Modified content
   * @returns {object} Summary statistics
   */
  static generateSummary(original, modified) {
    const originalLines = original.split('\n');
    const modifiedLines = modified.split('\n');
    
    let added = 0;
    let removed = 0;
    let unchanged = 0;
    
    const maxLines = Math.max(originalLines.length, modifiedLines.length);
    
    for (let i = 0; i < maxLines; i++) {
      const origLine = originalLines[i];
      const modLine = modifiedLines[i];
      
      if (origLine === modLine && origLine !== undefined) {
        unchanged++;
      } else if (origLine === undefined) {
        added++;
      } else if (modLine === undefined) {
        removed++;
      } else {
        added++;
        removed++;
      }
    }
    
    return {
      added,
      removed,
      unchanged,
      total: maxLines,
    };
  }
  
  /**
   * Format summary for display
   */
  static formatSummary(summary) {
    const parts = [];
    
    if (summary.added > 0) {
      parts.push(`\x1b[32m+${summary.added}\x1b[0m`);
    }
    if (summary.removed > 0) {
      parts.push(`\x1b[31m-${summary.removed}\x1b[0m`);
    }
    if (summary.unchanged > 0) {
      parts.push(`${summary.unchanged} unchanged`);
    }
    
    return `Changes: ${parts.join(', ')}`;
  }
}