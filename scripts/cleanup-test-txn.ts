// Cleanup data uji transaksi MISC/backdate dari DB dev lokal
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()
const ids = ['cmx459j480001p9w379razk96']

const txns = await db.transaction.findMany({
  where: { OR: [{ invoiceNo: 'INV-20261130-001' }, { invoiceNo: 'INV-20261201-001' }] },
  include: { items: true },
})

for (const t of txns) {
  ids.push(t.id)
}
const unique = [...new Set(ids)]

for (const id of unique) {
  const items = await db.transactionItem.findMany({ where: { transactionId: id } })
  for (const it of items) {
    if (it.productId) {
      await db.product.update({ where: { id: it.productId }, data: { stock: { increment: it.qty } } })
    }
  }
  await db.transactionItem.deleteMany({ where: { transactionId: id } })
  await db.auditLog.deleteMany({ where: { entityId: id } })
  await db.transaction.delete({ where: { id } })
  console.log('deleted', id)
}

console.log('SELESAI —', unique.length, 'transaksi uji dihapus, stok dipulihkan')
await db.$disconnect()
