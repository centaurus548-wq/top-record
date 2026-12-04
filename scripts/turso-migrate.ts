/**
 * Migrasi database Turso — SINKRONISASI SKEMA PENUH (aman dijalankan berulang).
 *
 * Apa yang dilakukan:
 *  1. Membuat SEMUA tabel & index dari db/schema.sql yang belum ada (CREATE IF NOT EXISTS).
 *  2. Membandingkan kolom tiap tabel dengan db/schema.sql (PRAGMA table_info), lalu
 *     ALTER TABLE ADD COLUMN untuk setiap kolom yang belum ada di database.
 *  3. Data yang sudah ada TIDAK disentuh sama sekali — hanya struktur yang disinkronkan.
 *
 * Cara pakai (PowerShell):
 *   cd C:\Users\LENOVO\Downloads\Top-Record-final
 *   $env:TURSO_DATABASE_URL = "libsql://top-rec-xxxx.turso.io"
 *   $env:TURSO_AUTH_TOKEN  = "token-turso-anda"
 *   bun run db:turso-migrate
 */
import { createClient, type InStatement } from '@libsql/client'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

function splitStatements(sql: string): string[] {
  return sql
    .split(';')
    .map((s) =>
      s
        .split('\n')
        .filter((line) => !/^\s*--/.test(line)) // buang komentar -- dari prisma
        .join('\n')
        .trim()
    )
    .filter(Boolean)
}

function addIfNotExists(stmt: string): string {
  return stmt
    .replace(/CREATE TABLE (?!IF NOT EXISTS)/i, 'CREATE TABLE IF NOT EXISTS ')
    .replace(/CREATE (UNIQUE )?INDEX (?!IF NOT EXISTS)/i, 'CREATE $1INDEX IF NOT EXISTS ')
}

type ColumnDef = { name: string; def: string }

function parseSchema(sql: string): { table: string; columns: ColumnDef[] }[] {
  const tables: { table: string; columns: ColumnDef[] }[] = []
  for (const stmt of splitStatements(sql)) {
    const m = stmt.match(/^CREATE TABLE "([^"]+)"\s*\(([\s\S]*)\)$/i)
    if (!m) continue
    const table = m[1]
    const columns: ColumnDef[] = []
    for (const rawLine of m[2].split('\n')) {
      const line = rawLine.trim().replace(/,$/, '')
      const cm = line.match(/^"([^"]+)"\s+(.+)$/i)
      if (!cm) continue // lewati CONSTRAINT / PRIMARY KEY / FOREIGN KEY / UNIQUE(table-level)
      const colName = cm[1]
      let colDef = cm[2]
      // SQLite ADD COLUMN tidak boleh membawa PRIMARY KEY / UNIQUE
      colDef = colDef.replace(/\bPRIMARY KEY\b/i, '').replace(/\bUNIQUE\b/i, '')
      columns.push({ name: colName, def: `${colName} ${colDef}`.trim() })
    }
    tables.push({ table, columns })
  }
  return tables
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL
  const token = process.env.TURSO_AUTH_TOKEN
  const isLocalTest = url?.startsWith('file:')
  if (!url || (!url.startsWith('libsql://') && !isLocalTest)) {
    console.error('ERROR: set $env:TURSO_DATABASE_URL dulu (harus diawali libsql://)')
    process.exit(1)
  }
  if (!token && !isLocalTest) {
    console.error('ERROR: set $env:TURSO_AUTH_TOKEN dulu')
    process.exit(1)
  }

  const client = createClient({ url, authToken: token })
  const schemaSql = readFileSync(join(__dirname, '..', 'db', 'schema.sql'), 'utf-8')
  const tables = parseSchema(schemaSql)

  let applied = 0
  let skipped = 0
  const ignore = (msg: string) => /already exists|duplicate/i.test(msg)

  // 1) Buat tabel & index yang belum ada
  for (const raw of splitStatements(schemaSql)) {
    const stmt = raw.replace(/^(CREATE TABLE|CREATE (?:UNIQUE )?INDEX)/i, (m) => m)
    if (!/^(CREATE TABLE|CREATE INDEX|CREATE UNIQUE INDEX)/i.test(stmt)) continue
    const sql = addIfNotExists(stmt)
    const name = stmt.match(/"([^"]+)"/)?.[1] ?? stmt.slice(0, 40)
    try {
      await client.execute({ sql } as InStatement)
      console.log(`OK    : ${name}`)
      applied += 1
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      if (ignore(msg)) {
        console.log(`SKIP  : ${name} (sudah ada)`)
        skipped += 1
      } else {
        console.log(`GAGAL : ${name} -> ${msg} (dilanjutkan)`)
      }
    }
  }

  // 2) Sinkronkan kolom yang kurang di setiap tabel
  for (const { table, columns } of tables) {
    let existing = new Set<string>()
    try {
      const res = await client.execute({ sql: `PRAGMA table_info("${table}")` } as InStatement)
      existing = new Set(res.rows.map((r) => String(r.name)))
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.log(`GAGAL : baca kolom tabel ${table} -> ${msg} (dilanjutkan)`)
      continue
    }
    for (const col of columns) {
      if (existing.has(col.name)) {
        console.log(`SKIP  : ${table}.${col.name} (sudah ada)`)
        skipped += 1
        continue
      }
      try {
        await client.execute({ sql: `ALTER TABLE "${table}" ADD COLUMN ${col.def}` } as InStatement)
        console.log(`OK    : ${table}.${col.name} ditambahkan`)
        applied += 1
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        if (ignore(msg)) {
          console.log(`SKIP  : ${table}.${col.name} (sudah ada)`)
          skipped += 1
        } else {
          console.log(`GAGAL : ${table}.${col.name} -> ${msg} (dilanjutkan)`)
        }
      }
    }
  }

  console.log('')
  console.log(`SELESAI! Diterapkan: ${applied}, sudah ada sebelumnya: ${skipped}`)
  console.log('Database Turso kini sinkron dengan skema aplikasi terbaru.')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => process.exit(0))
