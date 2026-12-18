/**
 * Student Adventure — Backend Google Apps Script
 * Fungsi:
 *  1. doGet  ?action=questions&level=1|2  -> mengirim soal dari sheet level1 / level2
 *  2. doGet  ?action=developer            -> mengirim data sheet "pengembang"
 *  3. doPost                              -> menyimpan hasil level ke sheet "Hasil" dan "Rekap"
 */
const SPREADSHEET_ID = '1eFSk_jExc8aznOr6uJ_Fu4gLHEvDXAxQ'; // ganti jika Anda memakai salinan Google Sheets baru
const SHEET_HASIL = 'Hasil';
const SHEET_REKAP = 'Rekap';
const HASIL_HEADER = ['Waktu','Nama','Kelas','Absen','Level','Jumlah Soal','Benar','Salah','Skor','Nilai','Sisa Nyawa','Koin'];

function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }
function norm_(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** Cari sheet dengan nama yang mirip (tidak peka huruf besar/kecil, spasi diabaikan). */
function findSheet_(candidates) {
  const sheets = ss_().getSheets();
  for (const c of candidates) {
    const t = norm_(c);
    const s = sheets.find(sh => norm_(sh.getName()) === t);
    if (s) return s;
  }
  return null;
}

/** Baca sheet menjadi array objek {header: nilai}. Sel berhyperlink memakai URL-nya. */
function readSheet_(sh) {
  const range = sh.getDataRange();
  const disp = range.getDisplayValues();
  const rich = range.getRichTextValues();
  if (disp.length < 2) return [];
  const head = disp[0].map(h => String(h).trim());
  const rows = [];
  for (let r = 1; r < disp.length; r++) {
    if (!disp[r].some(v => String(v).trim() !== '')) continue;
    const o = {};
    head.forEach((h, c) => {
      if (!h) return;
      let v = disp[r][c];
      const link = rich[r][c] ? rich[r][c].getLinkUrl() : null;
      if (link && !/^https?:\/\//i.test(String(v))) v = link;
      else if (link && /foto|gambar|drive/i.test(h)) v = link;
      o[h] = v;
    });
    rows.push(o);
  }
  return rows;
}

function doGet(e) {
  try {
    const action = (e.parameter.action || '').toLowerCase();
    if (action === 'questions') {
      const level = parseInt(e.parameter.level, 10) || 1;
      const names = level === 1 ? ['level1', 'level 1'] : ['level2', 'level 2', 'level'];
      const sh = findSheet_(names);
      if (!sh) return json_({ ok: false, error: 'Sheet soal level ' + level + ' tidak ditemukan' });
      return json_({ ok: true, rows: readSheet_(sh) });
    }
    if (action === 'developer') {
      const sh = findSheet_(['pengembang']);
      if (!sh) return json_({ ok: false, error: 'Sheet pengembang tidak ditemukan' });
      return json_({ ok: true, rows: readSheet_(sh) });
    }
    return json_({ ok: true, message: 'Student Adventure API aktif' });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    const nama = String(d.nama || '').trim(), kelas = String(d.kelas || '').trim(), absen = String(d.absen || '').trim();
    const level = Number(d.level);
    if (!nama || !kelas || !absen || !(level === 1 || level === 2)) return json_({ ok: false, error: 'Data tidak lengkap' });

    const ss = ss_();
    let sh = ss.getSheetByName(SHEET_HASIL);
    if (!sh) {
      sh = ss.insertSheet(SHEET_HASIL);
      sh.getRange(1, 1, 1, HASIL_HEADER.length).setValues([HASIL_HEADER]).setFontWeight('bold').setBackground('#ffe08a');
      sh.setFrozenRows(1);
    }
    const jml = Number(d.jumlahSoal) || 0, benar = Number(d.benar) || 0;
    const nilai = jml ? Math.round(benar / jml * 10000) / 100 : 0; // dihitung ulang di server
    const row = [new Date(), nama, kelas, "'" + absen, level, jml, benar, Number(d.salah) || 0, Number(d.skor) || 0, nilai, Number(d.nyawa) || 0, Number(d.koin) || 0];

    // Perbarui baris yang sama (nama + kelas + absen + level) agar tidak dobel
    const data = sh.getDataRange().getValues();
    let target = -1;
    for (let r = 1; r < data.length; r++) {
      if (String(data[r][1]).trim().toLowerCase() === nama.toLowerCase() &&
          String(data[r][2]).trim().toLowerCase() === kelas.toLowerCase() &&
          String(data[r][3]).replace(/^'/, '').trim() === absen &&
          Number(data[r][4]) === level) { target = r + 1; break; }
    }
    if (target > 0) sh.getRange(target, 1, 1, row.length).setValues([row]);
    else sh.appendRow(row);

    updateRekap_();
    return json_({ ok: true, nilai: nilai });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/** Membuat/menyegarkan sheet Rekap: satu baris per siswa berisi nilai Level 1, Level 2, dan rata-rata. */
function updateRekap_() {
  const ss = ss_();
  const src = ss.getSheetByName(SHEET_HASIL);
  if (!src) return;
  const data = src.getDataRange().getValues().slice(1);
  const map = {};
  data.forEach(r => {
    const key = [r[1], r[2], String(r[3]).replace(/^'/, '')].map(v => String(v).trim().toLowerCase()).join('|');
    if (!map[key]) map[key] = { nama: r[1], kelas: r[2], absen: String(r[3]).replace(/^'/, ''), n1: '', n2: '' };
    if (Number(r[4]) === 1) map[key].n1 = r[9];
    if (Number(r[4]) === 2) map[key].n2 = r[9];
  });
  const out = Object.values(map).map(m => {
    const vals = [m.n1, m.n2].filter(v => v !== '' && v !== null);
    const avg = vals.length ? Math.round(vals.reduce((a, b) => a + Number(b), 0) / vals.length * 100) / 100 : '';
    return [m.nama, m.kelas, "'" + m.absen, m.n1, m.n2, avg];
  });
  let sh = ss.getSheetByName(SHEET_REKAP);
  if (!sh) sh = ss.insertSheet(SHEET_REKAP);
  sh.clear();
  sh.getRange(1, 1, 1, 6).setValues([['Nama', 'Kelas', 'Absen', 'Nilai Level 1', 'Nilai Level 2', 'Rata-rata']]).setFontWeight('bold').setBackground('#b7f5b8');
  if (out.length) sh.getRange(2, 1, out.length, 6).setValues(out);
  sh.setFrozenRows(1);
}

/** Jalankan sekali dari editor Apps Script untuk memberi izin & mengecek koneksi ke spreadsheet. */
function uji() {
  const ss = ss_();
  Logger.log('Terhubung ke: ' + ss.getName());
  Logger.log('Sheet: ' + ss.getSheets().map(s => s.getName()).join(', '));
}
