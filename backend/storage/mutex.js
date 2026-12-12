/**
 * NeuroGuard — Async Mutex for Excel Concurrency Safety
 * 
 * Provides per-file sequential queue locks so concurrent reads/writes to the same
 * .xlsx file do not corrupt data or cause file contention issues on Windows.
 */

class KeyedMutex {
  constructor() {
    this.queues = new Map();
  }

  /**
   * Acquire a lock for a given key (e.g. file path or entity name)
   * Returns an unlock function that MUST be called in a finally block.
   */
  async acquire(key) {
    let release;
    const ticket = new Promise((resolve) => {
      release = resolve;
    });

    const previousTicket = this.queues.get(key) || Promise.resolve();
    // The next caller in line will wait for our ticket to be released
    this.queues.set(key, ticket);

    // Wait until previous lock holder calls unlock()
    await previousTicket;

    let released = false;
    return () => {
      if (!released) {
        released = true;
        release();
      }
    };
  }

  /**
   * Execute an async function exclusively under the lock for key
   */
  async runExclusive(key, fn) {
    const unlock = await this.acquire(key);
    try {
      return await fn();
    } finally {
      unlock();
    }
  }
}

const fileMutex = new KeyedMutex();

module.exports = {
  KeyedMutex,
  fileMutex
};
