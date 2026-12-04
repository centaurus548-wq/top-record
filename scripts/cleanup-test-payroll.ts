// Bersihkan periode payroll uji Revisi 9 dari DB dev lokal (bukan Turso).
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

const names = ['Uji Revisi 9', 'Uji Revisi 9b']
const periods = await db.payrollPeriod.findMany({ where: { name: { in: names } } })
for (const p of periods) {
  await db.payrollLine.deleteMany({ where: { periodId: p.id } })
  await db.payrollPeriod.delete({ where: { id: p.id } })
  console.log('deleted:', p.name)
}
console.log('bersih. periode uji tersisa:', await db.payrollPeriod.count({ where: { name: { in: names } } }))
await db.$disconnect()
