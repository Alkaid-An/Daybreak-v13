import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync, mkdirSync } from 'node:fs'
import { readFile, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'

// Both editions run the same SQL and business rules. This is the local adapter.
export function openStorage(dir) {
  const assets = join(dir, 'attachments')
  mkdirSync(assets, { recursive: true, mode: 0o700 })
  const sql = new DatabaseSync(join(dir, 'daybreak.sqlite'))
  sql.exec(
    'PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;',
  )
  function transaction(fn) {
    sql.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      sql.exec('COMMIT')
      return result
    } catch (error) {
      sql.exec('ROLLBACK')
      throw error
    }
  }
  const migrations = new URL('./drizzle/', import.meta.url)
  transaction(() => {
    sql.exec(
      'CREATE TABLE IF NOT EXISTS schema_history (filename TEXT PRIMARY KEY)',
    )
    for (const file of readdirSync(migrations)
      .filter((x) => x.endsWith('.sql'))
      .sort()) {
      if (
        sql.prepare('SELECT 1 FROM schema_history WHERE filename=?').get(file)
      )
        continue
      sql.exec(readFileSync(new URL(file, migrations), 'utf8'))
      sql.prepare('INSERT INTO schema_history VALUES(?)').run(file)
    }
  })
  const db = {
    prepare(query) {
      return {
        bind(...args) {
          const statement = sql.prepare(query)
          return {
            run() {
              const meta = statement.run(...args)
              return {
                meta: {
                  changes: meta.changes,
                  last_row_id: meta.lastInsertRowid,
                },
              }
            },
            first(column) {
              const row = statement.get(...args)
              return (column ? row?.[column] : row) ?? null
            },
            all() {
              return { results: statement.all(...args) }
            },
          }
        },
      }
    },
    batch(statements) {
      return transaction(() => statements.map((s) => s.run()))
    },
  }
  function attachment(key) {
    if (!/^exchange\/[a-f0-9]{32}$/.test(key))
      throw new Error('Invalid attachment ID')
    return join(assets, key.slice(9))
  }
  const bucket = {
    put(key, data) {
      return writeFile(attachment(key), data, { flag: 'wx', mode: 0o600 })
    },
    async get(key) {
      try {
        const buffer = await readFile(attachment(key))
        return {
          arrayBuffer: () =>
            buffer.buffer.slice(
              buffer.byteOffset,
              buffer.byteOffset + buffer.byteLength,
            ),
        }
      } catch (error) {
        if (error.code === 'ENOENT') return null
        throw error
      }
    },
    delete(keys) {
      return Promise.all(
        [keys].flat().map((key) => rm(attachment(key), { force: true })),
      )
    },
  }
  return {
    db,
    bucket,
    close() {
      sql.close()
    },
  }
}
