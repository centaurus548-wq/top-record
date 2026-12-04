// Contoh laporan final (data dummy) memakai template persis dari
// src/app/api/reports/export/route.ts versi final — untuk preview visual user.
const rp = (n: number) => (n < 0 ? '- Rp' : 'Rp') + Math.abs(n).toLocaleString('id-ID')
const esc = (v: string | number) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function table(headers: string[], rows: (string | number)[][]) {
  const th = headers.map((h) => `<th>${esc(h)}</th>`).join('')
  const trs = rows
    .map((r) => `<tr>${r.map((c, i) => `<td style="text-align:${i === 0 ? 'left' : 'right'}">${esc(c)}</td>`).join('')}</tr>`)
    .join('')
  return `<table><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table>`
}

function summaryTable(rows: { label: string; value: string; cls?: string }[]) {
  const trs = rows
    .map((r) => {
      let labelStyle = ''
      let valueStyle = 'text-align:right'
      if (r.cls === 'section') {
        labelStyle = 'background:#f0fdf4;font-weight:bold;color:#14532d;font-size:10.5pt'
        valueStyle += ';background:#f0fdf4'
      } else if (r.cls === 'sub') {
        labelStyle = 'padding-left:18pt;color:#333333'
        valueStyle += ';color:#333333'
      } else if (r.cls === 'total') {
        labelStyle = 'font-weight:bold;border-top:2px solid #6b7280'
        valueStyle += ';font-weight:bold;border-top:2px solid #6b7280'
      } else if (r.cls === 'grand') {
        labelStyle = 'background:#14532d;color:#ffffff;font-weight:bold;font-size:11.5pt'
        valueStyle = 'text-align:right;background:#14532d;color:#ffffff;font-weight:bold;font-size:11.5pt'
      }
      return `<tr><td style="${labelStyle}">${esc(r.label)}</td><td style="${valueStyle}">${esc(r.value)}</td></tr>`
    })
    .join('')
  return `<table><thead><tr><th>Uraian</th><th>Nilai (Rp)</th></tr></thead><tbody>${trs}</tbody></table>`
}

const omzetCash = 385000
const omzetQris = 270000
const omzet = omzetCash + omzetQris
const expenseTotal = 95000
const gajiKapster = 340000
const komisiTotal = 130500
const totalBiaya = expenseTotal + gajiKapster + komisiTotal
const totalBersih = omzet - totalBiaya

const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8" />
<title>Laporan Top-Record</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>
body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; margin: 36pt; }
h1 { font-size: 16pt; margin: 0 0 2pt 0; }
h2 { font-size: 12.5pt; margin: 16pt 0 4pt 0; }
.sub { color: #555; font-size: 10pt; margin: 0 0 4pt 0; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0 8pt 0; }
th, td { border: 1px solid #b3b3b3; padding: 3pt 6pt; font-size: 10.5pt; }
th { background: #ecfdf5; text-align: right; }
th:first-child { text-align: left; }
.note { color: #666; font-size: 9.5pt; margin: 2pt 0 0 0; }
</style></head>
<body>
<h1>Laporan Top-Record</h1>
<p class="sub">Periode 30 November 2026 s/d 30 November 2026 &middot; Shift 09:00&ndash;21:00</p>

<h2>1. Ringkasan</h2>
${summaryTable([
  { label: 'PENDAPATAN', value: '', cls: 'section' },
  { label: 'Tunai', value: rp(omzetCash), cls: 'sub' },
  { label: 'QRIS', value: rp(omzetQris), cls: 'sub' },
  { label: 'Total Pendapatan', value: rp(omzet), cls: 'total' },
  { label: 'BIAYA OPERASIONAL', value: '', cls: 'section' },
  { label: 'Pengeluaran Operasional', value: `- ${rp(expenseTotal)}`, cls: 'sub' },
  { label: 'Gaji Kapster', value: `- ${rp(gajiKapster)}`, cls: 'sub' },
  { label: 'Komisi Kapster', value: `- ${rp(komisiTotal)}`, cls: 'sub' },
  { label: 'Total Biaya Operasional', value: rp(totalBiaya), cls: 'total' },
  { label: 'TOTAL BERSIH', value: rp(totalBersih), cls: 'grand' },
])}

<h2>2. Absensi &amp; Gaji</h2>
${table(
  ['Tanggal', 'Kapster', 'Jam Masuk', 'Telat', 'Potongan', 'Gaji Diterima'],
  [
    ['30 Nov 2026', 'Rizky', '08:52', 'tepat waktu', '-', rp(120000)],
    ['30 Nov 2026', 'Dandi', '09:27', '27 mnt', '0.5 jam (Rp5.000)', rp(115000)],
    ['30 Nov 2026', 'Fajar', '08:58', 'tepat waktu', '-', rp(105000)],
  ]
)}

<h2>3. Rekap per Kapster</h2>
${table(
  ['Kapster', 'Kepala', 'Omzet Layanan', 'Komisi', 'Tip'],
  [
    ['Rizky', 9, rp(295000), rp(88500), rp(25000)],
    ['Dandi', 6, rp(210000), rp(26000), rp(15000)],
    ['Fajar', 5, rp(150000), rp(16000), rp(10000)],
  ]
)}

<h2>4. Pengeluaran per Kategori</h2>
${table(
  ['Kategori', 'Jumlah', 'Nominal'],
  [
    ['Listrik & Air', '1x', rp(45000)],
    ['ATK', '1x', rp(30000)],
    ['Konsumsi', '1x', rp(20000)],
  ]
)}

<h2>5. Daftar Transaksi</h2>
${table(
  ['Invoice', 'Jam', 'Kapster', 'Layanan', 'Total', 'Metode'],
  [
    ['INV-20261130-001', '10:15', 'Rizky', '1x Potong Rambut Dewasa', rp(40000), 'Tunai'],
    ['INV-20261130-002', '11:02', 'Dandi', '1x Potong + Creambath', rp(85000), 'QRIS'],
    ['INV-20261130-003', '13:40', 'Fajar', '1x Cukur Jenggot', rp(30000), 'Tunai'],
  ]
)}

<p class="note">Dibuat otomatis oleh Top-Record. Transaksi dibatalkan tidak dihitung dalam laporan ini.</p>
</body></html>`

import { writeFileSync } from 'fs'
writeFileSync('/home/z/my-project/download/Contoh-Laporan-Final.doc', html, 'utf-8')
console.log('written', html.length, 'bytes')
