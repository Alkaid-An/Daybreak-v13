// Minimal contract implemented by storage.mjs for the shared handlers.
interface Change {meta:{last_row_id:number;changes:number}}
interface D1PreparedStatement {
  bind(...values:(string|number)[]): D1PreparedStatement
  first<T=Record<string,unknown>>(column?:string): T|null
  all(): {results: Record<string,unknown>[]}
  run(): Change
}
interface D1Database {
  prepare(query:string):D1PreparedStatement
  batch(statements:D1PreparedStatement[]):Change[]
}
interface R2Bucket {
  get(key:string):Promise<{arrayBuffer():ArrayBuffer}|null>
  put(key:string,data:Uint8Array):Promise<void>
  delete(key:string|string[]):Promise<unknown>
}
