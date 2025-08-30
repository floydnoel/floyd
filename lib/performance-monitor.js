/**
 * Performance monitoring and metrics collection
 */
export class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();
    this.startTime = process.hrtime.bigint();
    this.enabled = process.env.NODE_ENV !== 'production' || process.env.FFFLOYD_PERF === '1';
  }

  /**
   * Mark a performance timestamp
   */
  mark(name) {
    if (!this.enabled) return;

    const now = process.hrtime.bigint();
    const elapsed = Number(now - this.startTime) / 1_000_000; // Convert to ms

    this.metrics.set(name, {
      timestamp: now,
      elapsed,
      memory: process.memoryUsage(),
    });
  }

  /**
   * Measure time between two marks
   */
  measure(name, startMark, endMark) {
    if (!this.enabled) return 0;

    const start = this.metrics.get(startMark);
    const end = this.metrics.get(endMark);

    if (!start || !end) return 0;

    const duration = Number(end.timestamp - start.timestamp) / 1_000_000;

    this.metrics.set(`measure:${name}`, {
      duration,
      startMark,
      endMark,
    });

    return duration;
  }

  /**
   * Get startup metrics
   */
  getStartupMetrics() {
    const init = this.metrics.get('init');
    const ready = this.metrics.get('ready');

    if (!init || !ready) return null;

    return {
      totalTime: ready.elapsed,
      memoryAtStart: init.memory,
      memoryAtReady: ready.memory,
      memoryDelta: {
        heapUsed: ready.memory.heapUsed - init.memory.heapUsed,
        external: ready.memory.external - init.memory.external,
        rss: ready.memory.rss - init.memory.rss,
      },
    };
  }

  /**
   * Get current memory usage
   */
  getMemoryUsage() {
    const usage = process.memoryUsage();
    return {
      heapUsedMB: (usage.heapUsed / 1024 / 1024).toFixed(2),
      heapTotalMB: (usage.heapTotal / 1024 / 1024).toFixed(2),
      rssMB: (usage.rss / 1024 / 1024).toFixed(2),
      externalMB: (usage.external / 1024 / 1024).toFixed(2),
    };
  }

  /**
   * Get all metrics
   */
  getAllMetrics() {
    const metrics = {};

    for (const [key, value] of this.metrics.entries()) {
      if (key.startsWith('measure:')) {
        metrics[key] = `${value.duration}ms`;
      } else {
        metrics[key] = {
          elapsed: `${value.elapsed}ms`,
          memory: {
            heapUsedMB: (value.memory.heapUsed / 1024 / 1024).toFixed(2),
            rssMB: (value.memory.rss / 1024 / 1024).toFixed(2),
          },
        };
      }
    }

    return metrics;
  }

  /**
   * Format metrics for display
   */
  formatMetrics() {
    const startup = this.getStartupMetrics();
    const current = this.getMemoryUsage();
    const lines = [];

    lines.push('Performance Metrics:');
    lines.push('─'.repeat(40));

    if (startup) {
      lines.push(`Startup Time: ${startup.totalTime.toFixed(2)}ms`);
      lines.push(`Memory at Start: ${(startup.memoryAtStart.heapUsed / 1024 / 1024).toFixed(2)}MB`);
      lines.push(`Memory at Ready: ${(startup.memoryAtReady.heapUsed / 1024 / 1024).toFixed(2)}MB`);
      lines.push(`Memory Delta: ${(startup.memoryDelta.heapUsed / 1024 / 1024).toFixed(2)}MB`);
    }

    lines.push('\nCurrent Memory:');
    lines.push(`Heap Used: ${current.heapUsedMB}MB`);
    lines.push(`RSS: ${current.rssMB}MB`);
    lines.push(`External: ${current.externalMB}MB`);

    const measures = Array.from(this.metrics.entries())
      .filter(([key]) => key.startsWith('measure:'))
      .map(([key, value]) => `${key.replace('measure:', '')}: ${value.duration.toFixed(2)}ms`);

    if (measures.length > 0) {
      lines.push('\nMeasurements:');
      measures.forEach((m) => lines.push(m));
    }

    return lines.join('\n');
  }

  /**
   * Create a timer for measuring operations
   */
  timer(name) {
    const start = process.hrtime.bigint();

    return {
      end: () => {
        if (!this.enabled) return 0;

        const end = process.hrtime.bigint();
        const duration = Number(end - start) / 1_000_000;

        this.metrics.set(`timer:${name}`, {
          duration,
          timestamp: end,
        });

        return duration;
      },
    };
  }

  /**
   * Track FPS for animations
   */
  createFPSTracker() {
    let frameCount = 0;
    let lastTime = process.hrtime.bigint();
    let fps = 0;

    return {
      frame: () => {
        frameCount++;
        const now = process.hrtime.bigint();
        const elapsed = Number(now - lastTime) / 1_000_000_000; // Convert to seconds

        if (elapsed >= 1) {
          fps = frameCount / elapsed;
          frameCount = 0;
          lastTime = now;
        }

        return fps;
      },

      getFPS: () => fps,
    };
  }
}
