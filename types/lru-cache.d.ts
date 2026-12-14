declare module 'lru-cache' {
  export class LRUCache<K, V> {
    constructor(options: { max?: number; ttl?: number });
    get(key: K): V | undefined;
    set(key: K, value: V): this;
    has(key: K): boolean;
    delete(key: K): boolean;
    clear(): void;
  }
  export default LRUCache;
}
