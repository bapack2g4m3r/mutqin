'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import * as XLSX from 'xlsx'

interface Siswa {
  id: string; nis: string; nisn?: string; nama: string; kelas: string; kelasId?: string; halaqahId?: string | null
  ortu?: { user: { name: string; email: string, username?: string } }
  setorans: Array<{ jenis: string; nilaiAkhir: number }>
  _count?: { setorans: number }
  rataRataNilai?: number | null
  capaianJuz?: number
}

interface Kelas {
  id: string; nama: string; tingkat: number
  halaqahs?: Array<{ id: string; guru: { id: string; user: { name: string } } }>
}

interface BulkRow { nis: string; nisn?: string; nama: string; kelas: string; namaOrtu?: string; password?: string; _valid?: boolean; _error?: string }

const EMPTY_FORM = { nis: '', nisn: '', nama: '', kelasId: '', kelas: '', halaqahId: '', namaOrtu: '', password: '', capaianJuz: 0 }

// ─── Sub-components ──────────────────────────────────────────────────────────

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 200, backdropFilter: 'blur(6px)', padding: '16px',
    }}>
      <div className="animate-scaleIn" style={{
        background: 'white', borderRadius: '24px', width: '100%', maxWidth: '520px',
        boxShadow: '0 32px 80px rgba(0,0,0,0.25)', maxHeight: '90vh', display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px 28px 0' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#1e293b' }}>{title}</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: '4px', borderRadius: '8px' }}
            onMouseOver={e => (e.currentTarget.style.background = '#f1f5f9')}
            onMouseOut={e => (e.currentTarget.style.background = 'none')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div style={{ padding: '20px 28px 28px', overflowY: 'auto', flex: 1 }}>{children}</div>
      </div>
    </div>
  )
}

function ConfirmDialog({ message, onConfirm, onCancel, loading, title = 'Konfirmasi Hapus', confirmText = 'Ya, Hapus', type = 'danger' }: {
  message: string; onConfirm: () => void; onCancel: () => void; loading: boolean
  title?: string; confirmText?: string; type?: 'danger' | 'primary'
}) {
  const isDanger = type === 'danger'
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 300, backdropFilter: 'blur(6px)', padding: '16px',
    }}>
      <div className="animate-scaleIn" style={{
        background: 'white', borderRadius: '20px', padding: '28px',
        width: '100%', maxWidth: '380px', textAlign: 'center',
        boxShadow: '0 24px 60px rgba(0,0,0,0.2)',
      }}>
        <div style={{
          width: '56px', height: '56px', borderRadius: '50%', background: isDanger ? '#fee2e2' : '#dbeafe',
          display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px',
        }}>
          {isDanger ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/>
            </svg>
          )}
        </div>
        <h4 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '8px' }}>{title}</h4>
        <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px', lineHeight: 1.5 }}>{message}</p>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-outline" style={{ flex: 1 }} onClick={onCancel} disabled={loading}>Tidak</button>
          <button className={isDanger ? "btn btn-danger" : "btn btn-primary"} style={{ flex: 1 }} onClick={onConfirm} disabled={loading}>
            {loading ? 'Memproses...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

function SiswaForm({ initial, onSave, onClose, saving, kelasList }: {
  initial: { nis: string; nisn?: string; nama: string; kelasId?: string; kelas: string; halaqahId?: string; namaOrtu?: string; password?: string; capaianJuz?: number }
  onSave: (data: any) => void
  onClose: () => void
  saving: boolean
  kelasList: Kelas[]
}) {
  const [form, setForm] = useState(initial)

  const isEdit = !!initial.nis
  const selectedKelasInfo = form.kelasId ? kelasList.find(k => k.id === form.kelasId) : kelasList.find(k => k.nama === form.kelas)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div className="input-group">
          <label className="input-label">NIS <span style={{ color: '#dc2626' }}>*</span></label>
          <input id="form-nis" type="text" className="input" placeholder="Contoh: 25091" value={form.nis}
            onChange={e => setForm(p => ({ ...p, nis: e.target.value }))} />
        </div>
        <div className="input-group">
          <label className="input-label">NISN</label>
          <input id="form-nisn" type="text" className="input" placeholder="NISN (Opsional)" value={form.nisn || ''}
            onChange={e => setForm(p => ({ ...p, nisn: e.target.value }))} />
        </div>
      </div>
      <div className="input-group">
        <label className="input-label">Nama Lengkap <span style={{ color: '#dc2626' }}>*</span></label>
        <input id="form-nama" type="text" className="input" placeholder="Nama siswa" value={form.nama}
          onChange={e => setForm(p => ({ ...p, nama: e.target.value }))} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div className="input-group">
          <label className="input-label">Kelas <span style={{ color: '#dc2626' }}>*</span></label>
          <select id="form-kelas" className="input" value={form.kelasId || form.kelas || ''}
            onChange={e => {
              const val = e.target.value
              const k = kelasList.find(x => x.id === val)
              if (k) setForm(p => ({ ...p, kelasId: k.id, kelas: k.nama, halaqahId: '' }))
              else setForm(p => ({ ...p, kelasId: '', kelas: val, halaqahId: '' })) // legacy support
            }}>
            <option value="" disabled>-- Pilih Kelas --</option>
            {kelasList.map(k => <option key={k.id} value={k.id}>{k.nama}</option>)}
            {!form.kelasId && form.kelas && <option value={form.kelas}>{form.kelas}</option>}
          </select>
        </div>
        <div className="input-group">
          <label className="input-label">Guru Halaqah (Opsional)</label>
          <select className="input" value={form.halaqahId || ''} onChange={e => setForm(p => ({ ...p, halaqahId: e.target.value }))}>
            <option value="">-- Belum Ditentukan --</option>
            {selectedKelasInfo?.halaqahs?.map(h => (
              <option key={h.id} value={h.id}>{h.guru.user.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="input-group">
        <label className="input-label">Capaian Tahfidz (Juz) <span style={{ color: '#dc2626' }}>*</span></label>
        <select className="input" value={form.capaianJuz ?? 0} onChange={e => setForm(p => ({ ...p, capaianJuz: parseInt(e.target.value) }))}>
          <option value={0}>&lt; 1 Juz</option>
          <option value={1}>1 Juz</option>
          <option value={2}>2 Juz</option>
          <option value={3}>&gt; 2 Juz</option>
        </select>
      </div>

      {/* Akun Orang Tua */}
      <div style={{ padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', marginTop: '4px' }}>
        <div style={{ fontSize: '13px', fontWeight: 700, color: '#475569', marginBottom: '12px' }}>Akses Akun Orang Tua (Opsional)</div>
        <div className="input-group" style={{ marginBottom: '12px' }}>
          <label className="input-label">Nama Orang Tua / Wali</label>
          <input type="text" className="input" placeholder="Nama Ortu" value={form.namaOrtu || ''}
            onChange={e => setForm(p => ({ ...p, namaOrtu: e.target.value }))} />
        </div>
        <div className="input-group">
          <label className="input-label">{isEdit ? 'Update Password (kosongkan jika tidak diubah)' : 'Password'}</label>
          <input type="text" className="input" placeholder="Password login Ortu" value={form.password || ''}
            onChange={e => setForm(p => ({ ...p, password: e.target.value }))} />
        </div>
        {isEdit && <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>Username login: {form.nisn || form.nis}</div>}
      </div>

      <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
        <button className="btn btn-outline" style={{ flex: 1 }} onClick={onClose} disabled={saving}>Batal</button>
        <button id="btn-save-siswa" className="btn btn-primary" style={{ flex: 1 }}
          onClick={() => onSave(form)} disabled={saving || !form.nis || !form.nama || (!form.kelasId && !form.kelas)}>
          {saving ? <><span className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }} /> Menyimpan...</> : 'Simpan'}
        </button>
      </div>
    </div>
  )
}

// ─── Bulk Upload Component ────────────────────────────────────────────────────

function BulkUploadPanel({ onClose, onSuccess, kelasList }: { onClose: () => void; onSuccess: () => void; kelasList: Kelas[] }) {
  const [showConfirmImport, setShowConfirmImport] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<BulkRow[]>([])
  const [step, setStep] = useState<'upload' | 'preview' | 'result'>('upload')
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<{ created: number; updated?: number; skipped: number; skippedNis?: string[], errors: string[] } | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [parseError, setParseError] = useState('')

  function downloadTemplate() {
    const data = [
      { 'NIS': '101', 'NISN': '0012345', 'Nama Siswa': 'Ahmad Fauzan', 'Kelas': '7A', 'Nama Ortu': 'Budi Santoso', 'Password': 'budi' },
      { 'NIS': '102', 'NISN': '', 'Nama Siswa': 'Siti Aisyah', 'Kelas': '7B', 'Nama Ortu': '', 'Password': '' }
    ]
    const worksheet = XLSX.utils.json_to_sheet(data)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Template Siswa")
    XLSX.writeFile(workbook, "template-import-siswa.xlsx")
  }

  function handleFile(file: File) {
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.xlsx')) {
      setParseError('Hanya file .csv atau .xlsx yang diterima.')
      return
    }
    
    setParseError('')
    const reader = new FileReader()
    reader.onload = e => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array' })
        const firstSheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[firstSheetName]
        const json: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' })

        if (json.length === 0) {
          setParseError('File kosong atau tidak ada data.')
          return
        }

        const validClassNames = kelasList.map(k => k.nama.toUpperCase())

        const parsed: BulkRow[] = json.map(row => {
          // Mendukung berbagai macam penamaan header
          const nis = String(row['NIS'] || row['nis'] || '').trim()
          const nisn = String(row['NISN'] || row['nisn'] || '').trim()
          const nama = String(row['Nama Siswa'] || row['Nama'] || row['nama'] || '').trim()
          const kelas = String(row['Kelas'] || row['kelas'] || '').trim().toUpperCase()
          const namaOrtu = String(row['Nama Ortu'] || row['Ortu'] || '').trim()
          let password = String(row['Password'] || row['password'] || '').trim()

          // Set default password to NISN (or NIS) if Ortu name exists but password is empty
          if (namaOrtu && !password) {
            password = nisn || nis
          }

          let _error = ''
          if (!nis) _error = 'NIS kosong'
          else if (!nama) _error = 'Nama kosong'
          else if (!kelas) _error = 'Kelas kosong'
          else if (!validClassNames.includes(kelas)) _error = `Kelas "${kelas}" tidak ada di database`

          return { nis, nisn, nama, kelas, namaOrtu, password, _valid: !_error, _error }
        })

        if (parsed.length === 0) {
          setParseError('Gagal memproses data.')
          return
        }
        setRows(parsed)
        setStep('preview')
      } catch (err: any) {
        setParseError(`Gagal membaca file: ${err.message}`)
      }
    }
    reader.readAsArrayBuffer(file)
  }

  function handleImport() {
    setShowConfirmImport(true)
  }

  async function executeImport() {
    const validRows = rows.filter(r => r._valid)
    if (!validRows.length) return
    setImporting(true)
    try {
      const res = await fetch('/api/siswa/bulk', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: validRows }),
      })
      const data = await res.json()
      if (!res.ok) { alert(data.error || 'Gagal import'); return }
      setShowConfirmImport(false)
      setResult(data); setStep('result')
    } finally { setImporting(false) }
  }

  const validCount = rows.filter(r => r._valid).length
  const invalidCount = rows.filter(r => !r._valid).length

  return (
    <div>
      {step === 'upload' && (
        <div>
          {/* Template Download */}
          <div style={{
            background: '#f0f9ff', borderRadius: '14px', padding: '16px',
            display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px',
            border: '1px solid #bae6fd',
          }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1d4ed8" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: '14px', color: '#1e293b' }}>Download Template Excel (.xlsx)</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>Kolom: NIS, NISN, Nama, Kelas, Nama Ortu, Password</div>
            </div>
            <button id="btn-download-template" className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '13px' }}
              onClick={downloadTemplate}>
              Download
            </button>
          </div>

          {/* Drop Zone */}
          <div
            id="drop-zone-csv"
            style={{
              border: `2px dashed ${dragOver ? '#2563eb' : '#cbd5e1'}`,
              borderRadius: '16px', padding: '48px 24px',
              textAlign: 'center', cursor: 'pointer',
              background: dragOver ? '#eff6ff' : '#fafafa',
              transition: 'all 0.2s ease',
            }}
            onClick={() => fileRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
          >
            <div style={{
              width: '56px', height: '56px', borderRadius: '16px',
              background: dragOver ? '#dbeafe' : '#f1f5f9',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', transition: 'all 0.2s',
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={dragOver ? '#2563eb' : '#94a3b8'} strokeWidth="2">
                <polyline points="16 16 12 12 8 16"/>
                <line x1="12" y1="12" x2="12" y2="21"/>
                <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>
              </svg>
            </div>
            <div style={{ fontWeight: 600, fontSize: '15px', color: dragOver ? '#2563eb' : '#1e293b', marginBottom: '4px' }}>
              {dragOver ? 'Lepas file di sini' : 'Klik atau drag & drop file Excel/CSV'}
            </div>
            <div style={{ fontSize: '13px', color: '#94a3b8' }}>Format: .xlsx / .csv · Maks. 500 baris</div>
          </div>
          <input ref={fileRef} type="file" accept=".csv, .xlsx" style={{ display: 'none' }}
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = '' }} />

          {parseError && (
            <div style={{ background: '#fee2e2', color: '#dc2626', borderRadius: '10px', padding: '12px 16px', fontSize: '13px', marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {parseError}
            </div>
          )}
        </div>
      )}

      {step === 'preview' && (
        <div>
          {/* Summary chips */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
            <div style={{ padding: '8px 14px', background: '#d1fae5', borderRadius: '10px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span style={{ color: '#059669', fontWeight: 700, fontSize: '15px' }}>{validCount}</span>
              <span style={{ color: '#065f46', fontSize: '12px' }}>siap diproses</span>
            </div>
            {invalidCount > 0 && (
              <div style={{ padding: '8px 14px', background: '#fee2e2', borderRadius: '10px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '15px' }}>{invalidCount}</span>
                <span style={{ color: '#991b1b', fontSize: '12px' }}>error (akan dilewati)</span>
              </div>
            )}
            <div style={{ marginLeft: 'auto' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => { setRows([]); setStep('upload'); setParseError('') }}>
                Ganti File
              </button>
            </div>
          </div>

          {/* Preview Table */}
          <div style={{ maxHeight: '320px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '12px', marginBottom: '16px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white' }}>
              <thead style={{ position: 'sticky', top: 0 }}>
                <tr style={{ background: '#f8fafc' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>NIS/NISN</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Nama Siswa</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Kelas</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Ortu</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #f1f5f9', background: r._valid ? 'white' : '#fff8f8' }}>
                    <td style={{ padding: '9px 12px', fontSize: '12px', fontFamily: 'monospace', color: '#64748b' }}>
                      {r.nis || '—'}<br/>
                      <span style={{ fontSize: '10px', color: '#94a3b8' }}>{r.nisn}</span>
                    </td>
                    <td style={{ padding: '9px 12px', fontSize: '13px', fontWeight: r._valid ? 600 : 400, color: r._valid ? '#1e293b' : '#dc2626' }}>{r.nama || '—'}</td>
                    <td style={{ padding: '9px 12px' }}>
                      {r._valid ? (
                        <span style={{ padding: '2px 8px', background: '#dbeafe', color: '#1d4ed8', borderRadius: '6px', fontSize: '12px', fontWeight: 600 }}>{r.kelas}</span>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#dc2626' }}>{r.kelas || '—'}</span>
                      )}
                    </td>
                    <td style={{ padding: '9px 12px', fontSize: '12px', color: '#64748b' }}>
                      {r.namaOrtu ? (r.password ? '✓ Set' : '⚠ No Pass') : '—'}
                    </td>
                    <td style={{ padding: '9px 12px' }}>
                      {r._valid
                        ? <span style={{ fontSize: '12px', color: '#059669', fontWeight: 600 }}>✓ OK (Upsert)</span>
                        : <span style={{ fontSize: '11px', color: '#dc2626' }}>⚠ {r._error}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={onClose}>Batal</button>
            <button id="btn-confirm-import" className="btn btn-primary" style={{ flex: 2 }}
              onClick={handleImport} disabled={validCount === 0}>
              Lanjutkan Import & Update
            </button>
          </div>

          {/* Confirm Dialog */}
          {showConfirmImport && (
            <ConfirmDialog
              title="Konfirmasi Import"
              type="primary"
              confirmText="Ya, Proses"
              message={`Sistem akan memproses ${validCount} baris data. Jika NIS sudah ada, data siswa tersebut akan diupdate (Upsert). ${invalidCount > 0 ? `Ada ${invalidCount} data error yang dilewati.` : ''} Lanjutkan?`}
              onConfirm={executeImport}
              onCancel={() => setShowConfirmImport(false)}
              loading={importing}
            />
          )}
        </div>
      )}

      {step === 'result' && result && (
        <div style={{ textAlign: 'center' }}>
          <div className="animate-scaleIn" style={{
            width: '80px', height: '80px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #34d399, #059669)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: '0 8px 32px rgba(5,150,105,0.3)',
          }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h4 style={{ fontSize: '20px', fontWeight: 800, color: '#1e293b', marginBottom: '8px' }}>Proses Selesai!</h4>
          
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginBottom: '16px' }}>
            <div style={{ padding: '12px 20px', background: '#d1fae5', borderRadius: '12px' }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#059669' }}>{result.created}</div>
              <div style={{ fontSize: '12px', color: '#065f46' }}>Ditambahkan</div>
            </div>
            <div style={{ padding: '12px 20px', background: '#dbeafe', borderRadius: '12px' }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#1d4ed8' }}>{result.updated || 0}</div>
              <div style={{ fontSize: '12px', color: '#1e40af' }}>Diperbarui</div>
            </div>
            <div style={{ padding: '12px 20px', background: '#fef3c7', borderRadius: '12px' }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#d97706' }}>{result.skipped}</div>
              <div style={{ fontSize: '12px', color: '#92400e' }}>Dilewati/Gagal</div>
            </div>
          </div>
          
          {result.errors && result.errors.length > 0 && (
            <div style={{ textAlign: 'left', background: '#fee2e2', borderRadius: '8px', padding: '12px', marginBottom: '20px', maxHeight: '100px', overflowY: 'auto' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#dc2626', marginBottom: '4px' }}>Log Error:</div>
              {result.errors.map((e, i) => <div key={i} style={{ fontSize: '11px', color: '#991b1b' }}>• {e}</div>)}
            </div>
          )}
          
          <button id="btn-selesai-import" className="btn btn-primary" style={{ width: '100%' }}
            onClick={() => { onSuccess(); onClose() }}>
            Tutup
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminSiswaPage() {
  const router = useRouter()
  const [siswa, setSiswa] = useState<Siswa[]>([])
  const [kelasList, setKelasList] = useState<Kelas[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [kelasFilter, setKelasFilter] = useState('')
  
  // Pagination & Sorting state
  const [page, setPage] = useState(1)
  const itemsPerPage = 20
  type SortKey = 'nis' | 'nama' | 'kelas' | 'totalSetoran' | 'rataRata'
  const [sortKey, setSortKey] = useState<SortKey>('nama')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortOrder('asc') }
  }

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <span style={{ color: '#cbd5e1', marginLeft: '4px', fontSize: '12px' }}>↕</span>
    return <span style={{ color: '#1d4ed8', marginLeft: '4px', fontSize: '12px' }}>{sortOrder === 'asc' ? '↑' : '↓'}</span>
  }

  // Modals
  const [showAdd, setShowAdd]       = useState(false)
  const [showEdit, setShowEdit]     = useState<Siswa | null>(null)
  const [showDelete, setShowDelete] = useState<Siswa | null>(null)
  const [showBulk, setShowBulk]    = useState(false)
  const [showBulkDelete, setShowBulkDelete] = useState(false)
  
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  // Saving/deleting states
  const [saving, setSaving]   = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deletingBulk, setDeletingBulk] = useState(false)
  const [toast, setToast]     = useState('')

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  const fetchKelas = useCallback(async () => {
    try {
      const res = await fetch('/api/akademik')
      const data = await res.json()
      if (data.tahunAjaranList) {
        let classes: Kelas[] = []
        data.tahunAjaranList.forEach((ta: any) => {
          if (ta.isAktif) classes = classes.concat(ta.kelas)
        })
        if (classes.length === 0 && data.tahunAjaranList.length > 0) {
          classes = data.tahunAjaranList[0].kelas
        }
        setKelasList(classes.sort((a,b) => a.nama.localeCompare(b.nama)))
      }
    } catch(e) {}
  }, [])

  const load = useCallback(() => {
    setLoading(true)
    const p = new URLSearchParams({ limit: '2000' })
    fetch(`/api/siswa?${p}&t=${Date.now()}`)
      .then(r => r.json())
      .then(d => { 
        if (d.error) {
          console.error("API error:", d.error)
          setSiswa([])
        } else {
          setSiswa(d.siswa || [])
        }
        setSelectedIds([]) 
      })
      .catch(e => {
        console.error("Fetch error:", e)
        setSiswa([])
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { 
    fetchKelas()
    load() 
  }, [load, fetchKelas])

  // Reset page when search or filter changes
  useEffect(() => {
    setPage(1)
  }, [search, kelasFilter])

  async function handleAdd(form: any) {
    setSaving(true)
    try {
      const res = await fetch('/api/siswa', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { alert(data.error || 'Gagal menambah siswa'); return }
      showToast(`✓ Siswa "${form.nama}" berhasil ditambahkan`)
      setShowAdd(false); load()
    } finally { setSaving(false) }
  }

  async function handleEdit(form: any) {
    if (!showEdit) return
    setSaving(true)
    try {
      const res = await fetch(`/api/siswa/${showEdit.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) { const d = await res.json(); alert(d.error || 'Gagal update'); return }
      showToast(`✓ Data "${form.nama}" berhasil diperbarui`)
      setShowEdit(null); load()
    } finally { setSaving(false) }
  }

  async function handleDelete() {
    if (!showDelete) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/siswa/${showDelete.id}`, { method: 'DELETE' })
      if (!res.ok) { const d = await res.json(); alert(d.error || 'Gagal hapus'); return }
      showToast(`✓ Siswa "${showDelete.nama}" berhasil dihapus`)
      setShowDelete(null); load()
    } finally { setDeleting(false) }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return
    setDeletingBulk(true)
    try {
      const res = await fetch('/api/siswa/bulk-delete', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      })
      if (!res.ok) { const d = await res.json(); alert(d.error || 'Gagal hapus'); return }
      showToast(`✓ ${selectedIds.length} siswa berhasil dihapus`)
      setShowBulkDelete(false)
      load()
    } finally { setDeletingBulk(false) }
  }

  const avgNilai = (s: Siswa['setorans']) =>
    s.length ? Math.round(s.reduce((a, x) => a + x.nilaiAkhir, 0) / s.length) : null

  const getTotalSetoran = (s: Siswa) => s._count?.setorans ?? s.setorans.length
  const getRataRata = (s: Siswa) => (s.rataRataNilai !== undefined ? s.rataRataNilai : avgNilai(s.setorans))

  // Filter data
  const filteredSiswa = siswa.filter(s => {
    let match = true
    if (kelasFilter && s.kelas !== kelasFilter) match = false
    if (search) {
      const q = search.toLowerCase()
      const n = s.nama.toLowerCase()
      const nis = s.nis.toLowerCase()
      const nisn = s.nisn?.toLowerCase() || ''
      if (!n.includes(q) && !nis.includes(q) && !nisn.includes(q)) match = false
    }
    return match
  })

  // Sort data
  const sortedSiswa = [...filteredSiswa].sort((a, b) => {
    let valA: any = ''
    let valB: any = ''
    if (sortKey === 'nis') { valA = a.nis; valB = b.nis }
    else if (sortKey === 'nama') { valA = a.nama; valB = b.nama }
    else if (sortKey === 'kelas') { valA = a.kelas; valB = b.kelas }
    else if (sortKey === 'totalSetoran') { valA = getTotalSetoran(a); valB = getTotalSetoran(b) }
    else if (sortKey === 'rataRata') { valA = getRataRata(a) || 0; valB = getRataRata(b) || 0 }
    
    if (valA < valB) return sortOrder === 'asc' ? -1 : 1
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1
    return 0
  })

  // Calculate pagination
  const totalPages = Math.ceil(sortedSiswa.length / itemsPerPage)
  const currentData = sortedSiswa.slice((page - 1) * itemsPerPage, page * itemsPerPage)

  return (
    <div style={{ padding: '32px', maxWidth: '1280px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#1e293b', marginBottom: '4px' }}>Data Siswa</h1>
          <p style={{ color: '#64748b', fontSize: '14px' }}>
            {filteredSiswa.length === siswa.length ? `${siswa.length} siswa terdaftar` : `Menampilkan ${filteredSiswa.length} dari ${siswa.length} siswa`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <a
            id="btn-admin-cetak-rapor-massal"
            href={`/admin/laporan/rapor-massal${kelasFilter ? `?kelas=${encodeURIComponent(kelasFilter)}` : ''}`}
            className="btn btn-outline"
            style={{ gap: '8px', display: 'flex', alignItems: 'center', color: '#1e3a8a', borderColor: '#1e3a8a', textDecoration: 'none' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
              <rect x="6" y="14" width="12" height="8"/>
            </svg>
            Cetak Rapor Massal
          </a>
          <button id="btn-bulk-upload" className="btn btn-outline"
            onClick={() => setShowBulk(true)}
            style={{ gap: '8px', display: 'flex', alignItems: 'center' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="16 16 12 12 8 16"/>
              <line x1="12" y1="12" x2="12" y2="21"/>
              <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/>
            </svg>
            Import Excel/CSV
          </button>
          <button id="btn-tambah-siswa" className="btn btn-primary"
            onClick={() => setShowAdd(true)}
            style={{ gap: '8px', display: 'flex', alignItems: 'center' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Tambah Siswa
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <div className="input-icon-wrap" style={{ flex: 1, minWidth: '200px' }}>
          <span className="input-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </span>
          <input id="search-siswa" type="search" className="input" placeholder="Cari nama atau NIS..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select id="filter-kelas" className="input" value={kelasFilter}
          onChange={e => setKelasFilter(e.target.value)} style={{ width: '150px' }}>
          <option value="">Semua Kelas</option>
          {kelasList.map(k => <option key={k.id} value={k.nama}>{k.nama}</option>)}
        </select>

        {selectedIds.length > 0 && (
          <button className="btn btn-danger" onClick={() => setShowBulkDelete(true)} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
            Hapus {selectedIds.length} Terpilih
          </button>
        )}
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: '40px', textAlign: 'center' }}>
                <input type="checkbox"
                  style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                  checked={filteredSiswa.length > 0 && selectedIds.length === filteredSiswa.length}
                  onChange={e => setSelectedIds(e.target.checked ? filteredSiswa.map(s => s.id) : [])}
                />
              </th>
              <th style={{ width: '40px' }}>#</th>
              <th onClick={() => handleSort('nis')} style={{ cursor: 'pointer', userSelect: 'none' }}>NIS {renderSortIcon('nis')}</th>
              <th onClick={() => handleSort('nama')} style={{ cursor: 'pointer', userSelect: 'none' }}>Nama Siswa {renderSortIcon('nama')}</th>
              <th onClick={() => handleSort('kelas')} style={{ cursor: 'pointer', userSelect: 'none' }}>Kelas {renderSortIcon('kelas')}</th>
              <th>Orang Tua</th>
              <th onClick={() => handleSort('totalSetoran')} style={{ textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}>Total Setoran {renderSortIcon('totalSetoran')}</th>
              <th onClick={() => handleSort('rataRata')} style={{ textAlign: 'center', cursor: 'pointer', userSelect: 'none' }}>Rata-rata Nilai {renderSortIcon('rataRata')}</th>
              <th style={{ textAlign: 'center', width: '100px' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 9 }).map((_, j) => (
                  <td key={j}><div className="skeleton" style={{ height: '14px', borderRadius: '4px' }} /></td>
                ))}</tr>
              ))
            ) : filteredSiswa.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '48px', color: '#94a3b8' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                      <circle cx="9" cy="7" r="4"/>
                    </svg>
                    <span>Tidak ada siswa ditemukan</span>
                  </div>
                </td>
              </tr>
            ) : (
              currentData.map((s, index) => {
                const idx = (page - 1) * itemsPerPage + index
                const avg = getRataRata(s)
                return (
                  <tr key={s.id} style={{ background: selectedIds.includes(s.id) ? '#f0f9ff' : 'transparent', transition: 'background 0.2s' }}>
                    <td style={{ textAlign: 'center' }}>
                      <input type="checkbox"
                        style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                        checked={selectedIds.includes(s.id)}
                        onChange={e => {
                          if (e.target.checked) setSelectedIds(p => [...p, s.id])
                          else setSelectedIds(p => p.filter(id => id !== s.id))
                        }}
                      />
                    </td>
                    <td style={{ color: '#94a3b8', fontSize: '12px' }}>{idx + 1}</td>
                    <td>
                      <div style={{ fontFamily: 'monospace', fontSize: '13px', color: '#64748b' }}>{s.nis}</div>
                      {s.nisn && <div style={{ fontSize: '10px', color: '#94a3b8', fontFamily: 'monospace' }}>{s.nisn}</div>}
                    </td>
                    <td style={{ fontWeight: 600, color: '#1e293b' }}>{s.nama}</td>
                    <td>
                      <span style={{ padding: '2px 10px', background: '#dbeafe', color: '#1d4ed8', borderRadius: '8px', fontSize: '12px', fontWeight: 700 }}>
                        {s.kelas}
                      </span>
                    </td>
                    <td style={{ fontSize: '13px', color: '#64748b' }}>
                      {s.ortu?.user.name ? (
                        <>
                          <div style={{ color: '#1e293b', fontWeight: 500 }}>{s.ortu.user.name}</div>
                          <div style={{ fontSize: '11px' }}>{s.ortu.user.username}</div>
                        </>
                      ) : <span style={{ color: '#cbd5e1' }}>—</span>}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '3px 10px', background: '#f1f5f9', borderRadius: '8px', fontSize: '13px', fontWeight: 600, color: '#475569' }}>
                        {getTotalSetoran(s)}×
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {avg !== null
                        ? <span style={{ fontWeight: 700, fontSize: '15px', color: avg >= 90 ? '#059669' : avg >= 80 ? '#2563eb' : avg >= 70 ? '#d97706' : '#dc2626' }}>{avg}</span>
                        : <span style={{ color: '#cbd5e1' }}>—</span>}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                        <button title="Cetak Rapor" onClick={() => router.push(`/admin/siswa/${s.id}/rapor`)} style={{
                          width: '34px', height: '34px', borderRadius: '10px',
                          background: '#e0f2fe', border: 'none', cursor: 'pointer',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7',
                          transition: 'all 0.15s'
                        }} onMouseOver={e => (e.currentTarget.style.background = '#bae6fd')} onMouseOut={e => (e.currentTarget.style.background = '#e0f2fe')}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
                            <rect x="6" y="14" width="12" height="8"/>
                          </svg>
                        </button>
                        <button
                          id={`btn-edit-${s.id}`}
                          title="Edit siswa"
                          onClick={() => setShowEdit(s)}
                          style={{
                            width: '34px', height: '34px', borderRadius: '10px',
                            background: '#dbeafe', border: 'none', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1d4ed8',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseOver={e => (e.currentTarget.style.background = '#bfdbfe')}
                          onMouseOut={e => (e.currentTarget.style.background = '#dbeafe')}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                        <button
                          id={`btn-delete-${s.id}`}
                          title="Hapus siswa"
                          onClick={() => setShowDelete(s)}
                          style={{
                            width: '34px', height: '34px', borderRadius: '10px',
                            background: '#fee2e2', border: 'none', cursor: 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseOver={e => (e.currentTarget.style.background = '#fecaca')}
                          onMouseOut={e => (e.currentTarget.style.background = '#fee2e2')}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                            <path d="M10 11v6M14 11v6"/>
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {sortedSiswa.length > 0 && totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', padding: '0 8px' }}>
          <div style={{ fontSize: '13px', color: '#64748b' }}>
            Menampilkan <span style={{ fontWeight: 600, color: '#1e293b' }}>{(page - 1) * itemsPerPage + 1}</span> - <span style={{ fontWeight: 600, color: '#1e293b' }}>{Math.min(page * itemsPerPage, sortedSiswa.length)}</span> dari <span style={{ fontWeight: 600, color: '#1e293b' }}>{sortedSiswa.length}</span> siswa
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className="btn btn-outline" 
              style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '8px' }} 
              disabled={page === 1} 
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              Sebelumnya
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1;
                // Show first, last, and +/- 1 from current
                if (p === 1 || p === totalPages || (p >= page - 1 && p <= page + 1)) {
                  return (
                    <button 
                      key={p} 
                      onClick={() => setPage(p)}
                      style={{ 
                        width: '32px', height: '32px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                        background: page === p ? '#1d4ed8' : 'transparent',
                        color: page === p ? 'white' : '#64748b',
                        fontWeight: page === p ? 700 : 500,
                        transition: 'all 0.15s ease'
                      }}
                      onMouseOver={e => { if (page !== p) e.currentTarget.style.background = '#f1f5f9' }}
                      onMouseOut={e => { if (page !== p) e.currentTarget.style.background = 'transparent' }}
                    >
                      {p}
                    </button>
                  )
                } else if (p === page - 2 || p === page + 2) {
                  return <span key={p} style={{ color: '#94a3b8', padding: '0 4px' }}>...</span>
                }
                return null;
              })}
            </div>
            <button 
              className="btn btn-outline" 
              style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '8px' }} 
              disabled={page === totalPages} 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            >
              Selanjutnya
            </button>
          </div>
        </div>
      )}


      {/* Toast */}
      {toast && (
        <div className="toast" style={{ background: '#1e3a8a', bottom: '24px' }}>
          {toast}
        </div>
      )}

      {/* Add Modal */}
      {showAdd && (
        <Modal title="Tambah Siswa Baru" onClose={() => setShowAdd(false)}>
          <SiswaForm initial={EMPTY_FORM} onSave={handleAdd} onClose={() => setShowAdd(false)} saving={saving} kelasList={kelasList} />
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal title="Edit Data Siswa" onClose={() => setShowEdit(null)}>
          <SiswaForm
            initial={{ 
              nis: showEdit.nis, nisn: showEdit.nisn, nama: showEdit.nama, 
              kelas: showEdit.kelas, kelasId: showEdit.kelasId, halaqahId: showEdit.halaqahId || '',
              namaOrtu: showEdit.ortu?.user.name, password: '', capaianJuz: showEdit.capaianJuz || 0
            }}
            onSave={handleEdit}
            onClose={() => setShowEdit(null)}
            saving={saving}
            kelasList={kelasList}
          />
        </Modal>
      )}

      {/* Delete Confirm */}
      {showDelete && (
        <ConfirmDialog
          message={`Hapus siswa "${showDelete.nama}"? Semua data setoran terkait juga akan dihapus. Tindakan ini tidak dapat dibatalkan.`}
          onConfirm={handleDelete}
          onCancel={() => setShowDelete(null)}
          loading={deleting}
        />
      )}

      {/* Bulk Delete Confirm */}
      {showBulkDelete && (
        <ConfirmDialog
          message={`Hapus ${selectedIds.length} siswa yang dipilih? Semua data terkait juga akan terhapus dan tidak bisa dibatalkan.`}
          onConfirm={handleBulkDelete}
          onCancel={() => setShowBulkDelete(false)}
          loading={deletingBulk}
        />
      )}

      {/* Bulk Upload Modal */}
      {showBulk && (
        <Modal title="Import Siswa dari Excel/CSV" onClose={() => setShowBulk(false)}>
          <BulkUploadPanel onClose={() => setShowBulk(false)} onSuccess={load} kelasList={kelasList} />
        </Modal>
      )}
    </div>
  )
}
