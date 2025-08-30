/**
 * Progressive rendering for large outputs
 */
export class ProgressiveRenderer {
  constructor(terminal) {
    this.terminal = terminal;
    this.chunkSize = 50; // Lines per render
    this.renderDelay = 16; // ~60fps
    this.maxBufferSize = 1000; // Lines to keep in buffer
  }

  /**
   * Render content progressively
   */
  async render(content, options = {}) {
    if (typeof content === 'string') {
      content = content.split('\n');
    }

    const totalLines = content.length;
    
    // If content is small, render immediately
    if (totalLines <= this.chunkSize) {
      this.terminal.writeLine(content.join('\n'));
      return;
    }

    // Show progress indicator
    if (options.showProgress) {
      this.terminal.write(this.terminal.formatDim(`Rendering ${totalLines} lines...`));
    }

    // Render in chunks
    for (let i = 0; i < totalLines; i += this.chunkSize) {
      const chunk = content.slice(i, i + this.chunkSize);
      
      if (i === 0 && options.showProgress) {
        this.terminal.clearLine();
      }
      
      this.terminal.writeLine(chunk.join('\n'));
      
      // Allow UI to update
      if (i + this.chunkSize < totalLines) {
        await this.sleep(this.renderDelay);
      }
    }
  }

  /**
   * Stream renderer for real-time output
   */
  createStreamRenderer(options = {}) {
    let buffer = '';
    let lineBuffer = [];
    let renderTimer = null;
    let isClosed = false;

    const flush = () => {
      if (lineBuffer.length > 0) {
        this.terminal.write(lineBuffer.join(''));
        lineBuffer = [];
      }
    };

    const scheduleFlush = () => {
      if (!renderTimer && !isClosed) {
        renderTimer = setTimeout(() => {
          flush();
          renderTimer = null;
        }, this.renderDelay);
      }
    };

    return {
      write: (chunk) => {
        if (isClosed) return;
        
        buffer += chunk;
        
        // Process complete lines
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        
        if (lines.length > 0) {
          lineBuffer.push(...lines.map(line => line + '\n'));
          
          // Flush immediately if buffer is large
          if (lineBuffer.length >= this.chunkSize) {
            flush();
          } else {
            scheduleFlush();
          }
        }
      },
      
      end: () => {
        if (isClosed) return;
        
        // Flush remaining buffer
        if (buffer) {
          lineBuffer.push(buffer);
        }
        
        flush();
        
        if (renderTimer) {
          clearTimeout(renderTimer);
          renderTimer = null;
        }
        
        isClosed = true;
      },
      
      close: () => {
        this.end();
      }
    };
  }

  /**
   * Render large file content with pagination
   */
  async renderFile(content, options = {}) {
    const lines = content.split('\n');
    const pageSize = options.pageSize || process.stdout.rows - 5; // Leave room for prompt
    
    if (lines.length <= pageSize) {
      this.terminal.writeLine(content);
      return;
    }

    let currentPage = 0;
    const totalPages = Math.ceil(lines.length / pageSize);

    while (true) {
      const start = currentPage * pageSize;
      const end = Math.min(start + pageSize, lines.length);
      const pageContent = lines.slice(start, end).join('\n');
      
      this.terminal.clear();
      this.terminal.writeLine(pageContent);
      this.terminal.writeLine(
        this.terminal.formatDim(
          `\n--- Page ${currentPage + 1}/${totalPages} --- (n: next, p: prev, q: quit) ---`
        )
      );

      const answer = await this.terminal.question('');
      
      if (answer === 'q' || answer === 'Q') {
        break;
      } else if (answer === 'n' || answer === 'N' || answer === '') {
        if (currentPage < totalPages - 1) {
          currentPage++;
        }
      } else if (answer === 'p' || answer === 'P') {
        if (currentPage > 0) {
          currentPage--;
        }
      }
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}