import fs from 'fs';
import path from 'path';

export interface DbMetric {
  query: string;
  durationMs: number;
  rowsAffected?: number;
  timestamp: string;
}

export interface NetworkMetric {
  method: string;
  url: string;
  status: number;
  duration: number;
  contentLength?: number;
  timestamp: string;
}

export interface MemorySnapshot {
  rss: number;
  heapTotal: number;
  heapUsed: number;
  external: number;
  timestamp: string;
}

class PerfCollector {
  private dbMetrics: DbMetric[] = [];
  private networkMetrics: NetworkMetric[] = [];
  private memorySnapshots: MemorySnapshot[] = [];
  private excludeUrls: string[] = ['dc.services.visualstudio.com', 'visualstudio.com', 'applicationinsights'];

  recordDbQuery(metric: DbMetric) {
    this.dbMetrics.push(metric);
  }

  recordNetworkMetric(metric: NetworkMetric) {
    try {
      const isExcluded = this.excludeUrls.some(e => metric.url && metric.url.includes(e));
      if (isExcluded) return;
    } catch (e) {}
    this.networkMetrics.push(metric);
  }

  recordMemorySnapshot(snapshot: MemorySnapshot) {
    this.memorySnapshots.push(snapshot);
  }

  getSummary() {
    return {
      db: this.dbMetrics,
      network: this.networkMetrics,
      memory: this.memorySnapshots
    };
  }

  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📈 PerfCollector Summary');
    console.log('DB queries:', this.dbMetrics.length);
    console.log('Network requests:', this.networkMetrics.length);
    console.log('Memory snapshots:', this.memorySnapshots.length);
    console.log('='.repeat(60) + '\n');
  }

  saveToFile(filename?: string) {
    try {
      const out = filename || `perf-summary-${Date.now()}.json`;
      const outPath = path.join(process.cwd(), 'test-results', out);
      fs.writeFileSync(outPath, JSON.stringify(this.getSummary(), null, 2), 'utf8');
      console.log(`  ▸ Perf summary saved: ${outPath}`);
      return outPath;
    } catch (e) {
      console.warn('  ⚠️ Could not save perf summary:', (e as any)?.message || e);
      return null;
    }
  }
}

const collector = new PerfCollector();
export default collector;
