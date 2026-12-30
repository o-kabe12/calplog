type Write = () => Promise<void>;
type Status = "idle" | "saving" | "waiting" | "saved" | "failed";

// Per-session write acknowledgements only. Firestore owns the offline queue and query cache.
export class EntrySync {
  private pending = new Map<string, Promise<void>>();
  private failed = new Map<string, Write>();
  private listeners = new Set<() => void>();
  private state: Status = "idle";
  private delayed = new Set<string>();
  private offline = false;
  private locked = false;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  snapshot = () => this.state;
  private publish() {
    this.state = this.failed.size
      ? "failed"
      : this.pending.size
        ? this.offline || this.delayed.size
          ? "waiting"
          : "saving"
        : "saved";
    this.listeners.forEach((fn) => fn());
  }
  setOffline(value: boolean) {
    this.offline = value;
    if (this.pending.size) this.publish();
  }

  // Firestore applies writes in submission order. Only the latest intent may be retried.
  save(key: string, write: Write, replace = false) {
    if (this.locked || (!replace && (this.pending.has(key) || this.failed.has(key)))) return false;
    this.failed.delete(key);
    const timer = setTimeout(() => {
      if (this.pending.get(key) !== ack) return;
      this.delayed.add(key);
      this.publish();
    }, 3000);
    // Keep a failed operation for explicit retry, even if its original page unmounts.
    const ack = Promise.resolve()
      .then(write)
      .catch(() => {
        if (this.pending.get(key) === ack) this.failed.set(key, write);
      })
      .finally(() => {
        clearTimeout(timer);
        if (this.pending.get(key) !== ack) return;
        this.delayed.delete(key);
        this.pending.delete(key);
        this.publish();
      });
    this.pending.set(key, ack);
    this.publish();
    return true;
  }

  retry() {
    if (this.locked) return;
    for (const [key, write] of this.failed) {
      this.failed.delete(key);
      this.save(key, write);
    }
  }

  async drain(waitForSdk: () => Promise<void>) {
    this.locked = true;
    if (this.failed.size) throw new Error("Unsaved entries");
    await Promise.all([...this.pending.values(), waitForSdk()]);
    if (this.failed.size) throw new Error("Write rejected");
  }
  unlock() {
    this.locked = false;
  }
}
