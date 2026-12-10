'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface RaporData {
  siswa: {
    nama: string
    nis: string
    kelasRef: {
      nama: string
      tahunAjaran: { nama: string }
    }
    halaqah?: {
      guru: { user: { name: string } }
    }
  }
  rapor: {
    tahfidz: {
      komponen: any[]
      nilaiAkhir: number
      predikat: { kode: string; label: string; grade: string }
    }
    tahsin: {
      komponen: any[]
      nilaiAkhir: number
      predikat: { kode: string; label: string; grade: string }
    }
  }
  semester: string
  raporJudulPeriode?: string
}

function getTodayIsoLocal(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatTanggalIndonesia(dateIso: string): string {
  if (!dateIso) {
    return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  const [y, m, d] = dateIso.split('-').map(Number)
  if (!y || !m || !d) {
    return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  }
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

interface RaporPrintViewProps {
  siswaId: string
  backUrl?: string
}

export default function RaporPrintView({ siswaId, backUrl }: RaporPrintViewProps) {
  const router = useRouter()
  const [data, setData] = useState<RaporData | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [printDate, setPrintDate] = useState<string>(() => getTodayIsoLocal())

  useEffect(() => {
    if (!siswaId) return

    setLoading(true)
    setErrorMsg(null)

    fetch(`/api/siswa/${siswaId}/rapor`, { cache: 'no-store' })
      .then(async res => {
        const d = await res.json()
        if (!res.ok || d.error) {
          throw new Error(d.error || 'Gagal memuat data rapor.')
        }
        setData(d)
      })
      .catch(err => {
        setErrorMsg(err.message || 'Terjadi kesalahan saat memuat rapor.')
      })
      .finally(() => setLoading(false))
  }, [siswaId])

  const handleBack = () => {
    if (backUrl) {
      router.push(backUrl)
    } else {
      router.back()
    }
  }

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        background: '#f8fafc',
        fontFamily: 'system-ui, sans-serif'
      }}>
        <div style={{
          width: '36px',
          height: '36px',
          border: '3px solid #e2e8f0',
          borderTopColor: '#1e3a8a',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite'
        }} />
        <style dangerouslySetInnerHTML={{__html: `@keyframes spin { to { transform: rotate(360deg); } }`}} />
        <div style={{ fontSize: '14px', color: '#64748b', fontWeight: 600 }}>
          Memuat lembar rapor santri...
        </div>
      </div>
    )
  }

  if (errorMsg || !data) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        background: '#f8fafc',
        fontFamily: 'system-ui, sans-serif'
      }}>
        <div style={{
          maxWidth: '440px',
          width: '100%',
          background: 'white',
          borderRadius: '16px',
          padding: '32px 24px',
          textAlign: 'center',
          boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
          border: '1px solid #fee2e2'
        }}>
          <div style={{
            width: '56px',
            height: '56px',
            background: '#fef2f2',
            color: '#dc2626',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            margin: '0 auto 16px'
          }}>
            ⚠️
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '8px' }}>
            Tidak Dapat Mengakses Rapor
          </h2>
          <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.5, marginBottom: '24px' }}>
            {errorMsg || 'Data siswa tidak ditemukan.'}
          </p>
          <button
            onClick={handleBack}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '10px',
              background: '#1e3a8a',
              color: 'white',
              border: 'none',
              fontWeight: 600,
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            ← Kembali
          </button>
        </div>
      </div>
    )
  }

  const ts = formatTanggalIndonesia(printDate)
  const s = data.siswa
  const r = data.rapor

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body, html {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print { display: none !important; }
          aside, .sidebar, header, nav { display: none !important; }
          main {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            min-height: auto !important;
            background: white !important;
            flex: none !important;
            display: block !important;
          }
          div[style*="display: flex"] { display: block !important; background: white !important; min-height: auto !important; }
          .print-wrapper {
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
            display: block !important;
          }
          .print-container {
            width: 100% !important;
            min-width: auto !important;
            max-width: 100% !important;
            min-height: 297mm !important;
            height: auto !important;
            margin: 0 !important;
            padding: 12mm 15mm !important;
            box-sizing: border-box !important;
            box-shadow: none !important;
            border: none !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          @page {
            size: A4 portrait;
            margin: 0;
          }
        }
        
        body {
          background: #f1f5f9;
          margin: 0;
          padding: 0;
        }

        .print-nav-bar {
          position: sticky;
          top: 0;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(8px);
          border-bottom: 1px solid #e2e8f0;
          padding: 10px 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          z-index: 100;
          box-shadow: 0 2px 10px rgba(0,0,0,0.06);
          font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        .nav-left {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }
        .nav-btn-back {
          background: white;
          color: #475569;
          padding: 8px 16px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 13px;
          display: flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          border: 1px solid #cbd5e1;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .nav-btn-back:hover {
          background: #f8fafc;
          color: #0f172a;
        }
        .nav-title-group {
          min-width: 0;
        }
        .nav-title {
          font-size: 14px;
          font-weight: 700;
          color: #0f172a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .nav-subtitle {
          font-size: 11px;
          color: #64748b;
        }
        .nav-right {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .nav-date-wrap {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 5px 10px;
          font-size: 12px;
          font-weight: 600;
          color: #475569;
        }
        .nav-date-input {
          border: none;
          background: transparent;
          font-size: 12px;
          font-weight: 700;
          color: #0f172a;
          outline: none;
          cursor: pointer;
        }
        .nav-btn-print {
          background: #2563eb;
          color: white;
          padding: 8px 18px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          box-shadow: 0 2px 8px rgba(37, 99, 235, 0.3);
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          border: none;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .nav-btn-print:hover {
          background: #1d4ed8;
        }

        .mobile-tip {
          display: none;
          background: #eff6ff;
          color: #1e40af;
          border-bottom: 1px solid #dbeafe;
          padding: 8px 16px;
          font-size: 12px;
          text-align: center;
          font-family: system-ui, -apple-system, sans-serif;
        }

        @media screen and (max-width: 768px) {
          .mobile-tip {
            display: block;
          }
          .nav-subtitle {
            display: none;
          }
          .nav-date-label {
            display: none;
          }
        }

        .print-wrapper {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          padding: 24px 16px;
          box-sizing: border-box;
          display: flex;
          justify-content: center;
        }

        @media screen and (max-width: 820px) {
          .print-wrapper {
            justify-content: flex-start;
            padding: 12px 8px;
          }
          .print-container {
            margin: 0 !important;
            box-shadow: 0 4px 15px rgba(0,0,0,0.08) !important;
          }
        }

        .print-container {
          background: white;
          width: 210mm;
          min-width: 210mm;
          min-height: 297mm;
          margin: 0 auto;
          padding: 14mm 15mm;
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
          color: black;
          font-family: 'Times New Roman', Times, serif;
          box-sizing: border-box;
        }

        /* KOP SURAT */
        .kop-surat {
          border-bottom: 4px solid black;
          padding-bottom: 4px;
          margin-bottom: 10px;
        }
        .kop-surat-inner {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
        }
        .kop-left {
          width: 140px;
          text-align: center;
        }
        .kop-logo {
          width: 70px;
          height: auto;
          margin: 0 auto;
        }
        .kop-contact {
          font-size: 10px;
          font-family: Arial, sans-serif;
          margin-top: 4px;
          text-align: left;
          font-weight: bold;
          line-height: 1.1;
        }
        .kop-center {
          flex: 1;
          text-align: center;
          padding: 0 10px;
        }
        .kop-center h1 {
          margin: 0;
          font-size: 16px;
          text-transform: uppercase;
        }
        .kop-center h2 {
          margin: 0;
          font-size: 20px;
          font-weight: bold;
          letter-spacing: 1px;
        }
        .kop-center p {
          margin: 2px 0;
          font-size: 11px;
        }
        .kop-center .akreditasi {
          font-size: 13px;
          font-weight: bold;
        }
        .kop-nss {
          width: 140px;
          font-size: 10px;
          font-weight: bold;
          text-align: right;
          font-family: Arial, sans-serif;
          padding-bottom: 2px;
          line-height: 1.2;
        }

        /* JUDUL */
        .judul-rapor {
          text-align: center;
          font-weight: bold;
          font-size: 13px;
          margin-bottom: 12px;
          line-height: 1.3;
        }

        /* INFO SISWA */
        .info-siswa {
          width: 100%;
          border-collapse: collapse;
          font-size: 11px;
          margin-bottom: 10px;
          font-family: 'Times New Roman', Times, serif;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .info-siswa td {
          padding: 2px 0;
          vertical-align: top;
        }
        .info-siswa .label-left {
          width: 95px;
          white-space: nowrap;
        }
        .info-siswa .colon {
          width: 12px;
          text-align: center;
        }
        .info-siswa .val-left {
          padding-right: 15px;
        }
        .info-siswa .val-nama {
          font-weight: bold;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }
        .info-siswa .label-right {
          width: 95px;
          white-space: nowrap;
          padding-left: 10px;
        }
        .info-siswa .val-right {
          width: 120px;
        }

        /* TABEL NILAI */
        .table-rapor {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 12px;
          font-size: 11px;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .table-rapor th, .table-rapor td {
          border: 1px solid black;
          padding: 4px;
          text-align: center;
        }
        .table-rapor th {
          font-weight: bold;
          -webkit-print-color-adjust: exact;
          text-transform: uppercase;
        }
        .table-rapor .text-left {
          text-align: left;
        }
        .table-rapor .section-title {
          background-color: #d1d5db !important;
          font-weight: bold;
          text-align: left;
          -webkit-print-color-adjust: exact;
        }
        .table-rapor .total-row {
          background-color: #9ca3af !important;
          font-weight: bold;
          -webkit-print-color-adjust: exact;
        }

        /* KETERANGAN */
        .keterangan-box {
          border: 1px solid black;
          padding: 4px 8px;
          width: max-content;
          font-size: 10px;
          margin-bottom: 10px;
          font-family: Arial, sans-serif;
          line-height: 1.1;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .keterangan-box table {
          border-collapse: collapse;
        }
        .keterangan-box td {
          padding: 1px 4px 1px 0;
          vertical-align: top;
        }

        /* TTD */
        .ttd-section {
          display: flex;
          justify-content: flex-end;
          font-size: 13px;
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .ttd-box {
          text-align: left;
          width: 230px;
        }
        .ttd-box .ttd-tanggal {
          font-weight: bold;
          margin-bottom: 4px;
        }
        .ttd-box .ttd-jabatan {
          font-weight: bold;
        }
        .ttd-box .nama-ttd {
          font-weight: bold;
          margin-top: 50px;
          display: inline-block;
          text-decoration: underline;
        }
      `}} />

      {/* Top Control Bar (Mobile & Desktop Friendly) */}
      <div className="print-nav-bar no-print">
        <div className="nav-left">
          <button className="nav-btn-back" onClick={handleBack} id="btn-back-rapor">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
            </svg>
            Kembali
          </button>
          <div className="nav-title-group">
            <div className="nav-title">{s.nama}</div>
            <div className="nav-subtitle">Kelas {s.kelasRef?.nama || '-'} {s.nis ? `· NIS ${s.nis}` : ''}</div>
          </div>
        </div>

        <div className="nav-right">
          <label className="nav-date-wrap" title="Tanggal titimangsa rapor">
            <span className="nav-date-label">Titimangsa:</span>
            <input
              type="date"
              className="nav-date-input"
              value={printDate}
              onChange={e => setPrintDate(e.target.value)}
            />
          </label>
          <button className="nav-btn-print" onClick={() => window.print()} id="btn-print-rapor">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
              <rect x="6" y="14" width="12" height="8"/>
            </svg>
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      <div className="mobile-tip no-print">
        💡 <span><strong>Tampilan HP:</strong> Geser layar ke samping untuk melihat lembar rapor secara lengkap</span>
      </div>

      <div className="print-wrapper">
        <div className="print-container">
        {/* KOP SURAT */}
        <div className="kop-surat">
          <div className="kop-surat-inner">
            <div className="kop-left">
              <img src="/logo.png" alt="Logo" className="kop-logo" />
              <div className="kop-contact">
                <div>☎ 0251 8555657</div>
                <div>✉ SMP.GIS15@gmail.com</div>
              </div>
            </div>
            <div className="kop-center">
              <h1>SEKOLAH MENENGAH PERTAMA (SMP)</h1>
              <h2>GLOBAL INSANI SCHOOL</h2>
              <div className="akreditasi">Terakreditasi A</div>
              <p>Jl. Cendrawasih No. 10 Tajurhalang – Bogor 16320. Tlp : (0251) 8555657</p>
            </div>
            <div className="kop-nss">
              <div>NSS : 202020237406</div>
              <div>NPSN : 2023219</div>
            </div>
          </div>
        </div>

        {/* JUDUL */}
        <div className="judul-rapor">
          <div>RAPOR TAHSIN TAHFIZH AL QURAN</div>
          <div>{(data.raporJudulPeriode || 'UJIAN AKHIR SEMESTER').toUpperCase()} {(data.semester || 'GANJIL').toUpperCase()}</div>
          <div>SMP GLOBAL INSANI SCHOOL</div>
          <div>TAHUN PELAJARAN {s.kelasRef?.tahunAjaran?.nama || '-'}</div>
        </div>

        {/* INFO SISWA */}
        <table className="info-siswa">
          <tbody>
            <tr>
              <td className="label-left">Nama Siswa</td>
              <td className="colon">:</td>
              <td className="val-left val-nama">{s.nama}</td>
              <td className="label-right">Kelas</td>
              <td className="colon">:</td>
              <td className="val-right">{s.kelasRef?.nama || '-'}</td>
            </tr>
            <tr>
              <td className="label-left">Nomor Induk</td>
              <td className="colon">:</td>
              <td className="val-left">{s.nis}</td>
              <td className="label-right">Semester</td>
              <td className="colon">:</td>
              <td className="val-right" style={{ textTransform: 'capitalize' }}>
                {data.semester ? data.semester.toLowerCase() : 'Ganjil'}
              </td>
            </tr>
            <tr>
              <td className="label-left">Mata Pelajaran</td>
              <td className="colon">:</td>
              <td className="val-left">Tahsin &amp; Tahfizh</td>
              <td className="label-right">Tahun Pelajaran</td>
              <td className="colon">:</td>
              <td className="val-right">{s.kelasRef?.tahunAjaran?.nama || '-'}</td>
            </tr>
          </tbody>
        </table>

        {/* TABEL NILAI */}
        <table className="table-rapor">
          <thead>
            <tr>
              <th style={{ width: '40px' }}>NO</th>
              <th>PENILAIAN</th>
              <th style={{ width: '70px' }}>KKM</th>
              <th style={{ width: '70px' }}>NILAI</th>
              <th style={{ width: '70px' }}>GRADE</th>
              <th style={{ width: '150px' }}>KRITERIA</th>
            </tr>
          </thead>
          <tbody>
            {/* TAHFIDZ */}
            <tr><td colSpan={6} className="section-title">TAHFIDZ</td></tr>
            {r.tahfidz.komponen.map((k, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td className="text-left">{k.nama.toUpperCase()}</td>
                <td>{k.kkm}</td>
                <td>{k.nilai}</td>
                <td>{k.grade}</td>
                <td>{k.nilai > 0 ? k.label : '-'}</td>
              </tr>
            ))}
            <tr className="total-row">
              <td colSpan={2}>NILAI AKHIR</td>
              <td></td>
              <td>{r.tahfidz.nilaiAkhir}</td>
              <td colSpan={2}>{r.tahfidz.nilaiAkhir > 0 ? r.tahfidz.predikat.label : '-'}</td>
            </tr>

            {/* TAHSIN */}
            <tr><td colSpan={6} className="section-title">TAHSIN</td></tr>
            {r.tahsin.komponen.map((k, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td className="text-left">{k.nama.toUpperCase()}</td>
                <td>{k.kkm}</td>
                <td>{k.nilai}</td>
                <td>{k.grade}</td>
                <td>{k.nilai > 0 ? k.label : '-'}</td>
              </tr>
            ))}
            <tr className="total-row">
              <td colSpan={2}>NILAI AKHIR</td>
              <td></td>
              <td>{r.tahsin.nilaiAkhir}</td>
              <td colSpan={2}>{r.tahsin.nilaiAkhir > 0 ? r.tahsin.predikat.label : '-'}</td>
            </tr>
          </tbody>
        </table>

        {/* KETERANGAN */}
        <div className="keterangan-box">
          <div style={{ marginBottom: '2px' }}>Grade:</div>
          <table cellPadding={0} cellSpacing={0}>
            <tbody>
              <tr><td style={{ width: '85px', whiteSpace: 'nowrap' }}>A : 90 - 100</td><td>Sangat Baik Sekali (Mumtaz)</td></tr>
              <tr><td>B : 80 - 89</td><td>Baik Sekali (Jayyid Jiddan)</td></tr>
              <tr><td>C : 70 - 79</td><td>Baik (Jayyid)</td></tr>
              <tr><td>K : &lt; 70</td><td>Kurang (Ghair Maqbul)</td></tr>
            </tbody>
          </table>
        </div>

        {/* TTD */}
        <div className="ttd-section">
          <div className="ttd-box">
            <div className="ttd-tanggal">Tajurhalang, {ts}</div>
            <div className="ttd-jabatan">Wali Tahfizh</div>
            <div className="nama-ttd">
              {s.halaqah?.guru?.user?.name || '_________________________'}
            </div>
          </div>
        </div>

      </div>
      </div>
    </>
  )
}
