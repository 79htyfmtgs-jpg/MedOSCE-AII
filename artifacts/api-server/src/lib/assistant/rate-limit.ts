/** Bounded in-memory, per-process limits. Proxy clients may share a bucket.
 * A multi-instance deployment needs a shared limiter before enabling a model. */
export class RequestLimiter {
  private buckets = new Map<string, { until: number; count: number }>();
  private global = { until: 0, count: 0 };
  constructor(private limit = 20, private total = 120, private interval = 60_000) {}
  allow(key: string, now = Date.now()) {
    for (const [k,v] of this.buckets) if (v.until <= now) this.buckets.delete(k);
    if (this.global.until <= now) this.global = { until: now + this.interval, count: 0 };
    let b = this.buckets.get(key);
    if (!b) {
      if (this.buckets.size >= 1000) return false;
      this.buckets.set(key, b = { until: now + this.interval, count: 0 });
    }
    if (b.count >= this.limit || this.global.count >= this.total) return false;
    b.count++; this.global.count++; return true;
  }
}
