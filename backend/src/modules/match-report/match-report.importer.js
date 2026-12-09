import ExcelJS from "exceljs";
import {
  ROUND_ORDER,
  SECTOR_META,
  SECTOR_VALUES,
} from "./match-report.constants.js";

// Urutan kolom template. Header di file boleh memakai spasi, garis miring,
// atau huruf besar/kecil; normalisasi menghapus semua pemisah.
export const MATCH_REPORT_EXCEL_COLUMNS = [
  "namaAtletPasangan",
  "sektor",
  "usia",
  "lawan",
  "asalKlubLawan",
  "round",
  "skorSet1",
  "skorSet2",
  "skorSet3",
];

export const MATCH_REPORT_COLUMN_LABELS = {
  namaAtletPasangan: "Nama Atlet / Pasangan",
  sektor: "Sektor",
  usia: "Usia",
  lawan: "Lawan",
  asalKlubLawan: "Asal Klub Lawan",
  round: "Round",
  skorSet1: "Skor Set 1",
  skorSet2: "Skor Set 2",
  skorSet3: "Skor Set 3",
};

export const REQUIRED_COLUMNS = [
  "namaAtletPasangan",
  "sektor",
  "usia",
  "lawan",
  "round",
  "skorSet1",
  "skorSet2",
];

// Alias header yang lazim dipakai di sheet laporan.
const HEADER_ALIASES = {
  namaatlet: "namaAtletPasangan",
  namaatletpasangan: "namaAtletPasangan",
  nama: "namaAtletPasangan",
  namapemain: "namaAtletPasangan",
  sektor: "sektor",
  sektorpertandingan: "sektor",
  usia: "usia",
  kelompokusia: "usia",
  lawan: "lawan",
  namalawan: "lawan",
  asalklublawan: "asalKlubLawan",
  klublawan: "asalKlubLawan",
  round: "round",
  babak: "round",
  skorset1: "skorSet1",
  set1: "skorSet1",
  skorset2: "skorSet2",
  set2: "skorSet2",
  skorset3: "skorSet3",
  set3: "skorSet3",
};

const normalizeKey = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const HEADER_MAP = Object.entries(HEADER_ALIASES).reduce((acc, [key, value]) => {
  acc[key] = value;
  return acc;
}, {});

const text = (value) => {
  if (value === null || value === undefined) return "";
  return String(value).trim();
};

// Ambil nilai sel, prioritaskan text untuk sel formula.
const getCellValue = (cell) => {
  if (!cell) return null;
  if (cell.value && typeof cell.value === "object") {
    if ("result" in cell.value) return cell.value.result;
    if ("text" in cell.value) return cell.value.text;
    if ("richText" in cell.value) {
      return cell.value.richText.map((part) => part.text).join("");
    }
  }
  return cell.value;
};

const KATEGORI_ALIASES = {
  tunggal: "Tunggal",
  single: "Tunggal",
  ganda: "Ganda",
  double: "Ganda",
};

const GENDER_ALIASES = {
  putra: "Putra",
  putera: "Putra",
  pria: "Putra",
  laki: "Putra",
  lakilaki: "Putra",
  putri: "Putri",
  wanita: "Putri",
  perempuan: "Putri",
  campuran: "Campuran",
  mixed: "Campuran",
};

// Bucket usia. Kelompok U berarti "under": U16 tetap masuk kelompok U17.
// U20 ke atas tidak punya kode sektor, jadi dikembalikan apa adanya agar
// validasi menolaknya.
const AGE_BUCKETS = [
  { max: 15, key: "U15" },
  { max: 17, key: "U17" },
  { max: 19, key: "U19" },
];

const normalizeAge = (value) => {
  const cleaned = normalizeKey(value).toUpperCase();
  const match = cleaned.match(/^U?(\d{1,2})$/);
  if (!match) return cleaned;

  const age = Number(match[1]);
  const bucket = AGE_BUCKETS.find((item) => age <= item.max);
  return bucket ? bucket.key : `U${age}`;
};

const SECTOR_BY_KEY = SECTOR_VALUES.reduce((acc, code) => {
  const meta = SECTOR_META[code];
  const key = `${normalizeKey(meta.kategori)}-${normalizeKey(
    meta.gender,
  )}-${normalizeKey(meta.kelompokUsia)}`;
  acc[key] = code;
  return acc;
}, {});

// Terima kode sektor langsung (TPA) atau teks "Tunggal Putra".
const resolveSectorCode = (sektorText, usiaText) => {
  const raw = text(sektorText);
  if (!raw) return { error: "Sektor wajib diisi" };

  const codeCandidate = raw.toUpperCase().replace(/\s+/g, "");
  if (SECTOR_VALUES.includes(codeCandidate)) {
    const meta = SECTOR_META[codeCandidate];
    const age = usiaText ? normalizeAge(usiaText) : meta.kelompokUsia;
    if (age && age !== meta.kelompokUsia) {
      return {
        error: `Usia ${age} tidak sesuai dengan sektor ${codeCandidate} (${meta.kelompokUsia})`,
      };
    }
    return { code: codeCandidate };
  }

  // Teks sektor bisa menyertakan usia di dalamnya: "Tunggal Putra U17".
  let kategori = null;
  let gender = null;
  let ageFromSector = "";

  raw
    .split(/[\s/,-]+/)
    .filter(Boolean)
    .forEach((token) => {
      const key = normalizeKey(token);
      if (KATEGORI_ALIASES[key]) kategori = KATEGORI_ALIASES[key];
      else if (GENDER_ALIASES[key]) gender = GENDER_ALIASES[key];
      else if (/^u?\d{2}$/i.test(key)) ageFromSector = normalizeAge(key);
    });

  if (!kategori || !gender) {
    return {
      error: `Sektor "${raw}" tidak dikenali. Gunakan contoh: Tunggal Putra, Ganda Putri, Ganda Campuran`,
    };
  }

  const age = usiaText ? normalizeAge(usiaText) : ageFromSector;
  if (!age) return { error: "Usia wajib diisi" };

  const code = SECTOR_BY_KEY[`${normalizeKey(kategori)}-${normalizeKey(gender)}-${normalizeKey(age)}`];
  if (!code) {
    return {
      error: `Kombinasi ${kategori} ${gender} ${age} tidak memiliki kode sektor`,
    };
  }

  return { code };
};

const ROUND_ALIASES = {
  SEMIFINAL: "SF",
  SEMI: "SF",
  PEREMPATFINAL: "QF",
  QUARTERFINAL: "QF",
  FINAL: "FINAL",
  F: "FINAL",
};

const normalizeRound = (value) => {
  const cleaned = normalizeKey(value).toUpperCase();
  if (!cleaned) return "";
  const alias = ROUND_ALIASES[cleaned];
  if (alias) return alias;
  if (ROUND_ORDER.includes(cleaned)) return cleaned;
  return cleaned;
};

const parseScorePair = (value) => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    return [value, null];
  }

  const raw = text(value);
  if (!raw) return null;

  const parts = raw.split(/[-:–—]/).map((part) => part.trim());
  if (parts.length !== 2) return null;

  const kita = Number(parts[0]);
  const lawan = Number(parts[1]);
  if (!Number.isInteger(kita) || !Number.isInteger(lawan)) return null;
  return [kita, lawan];
};

const splitNames = (value) => {
  const raw = text(value);
  if (!raw) return { namaAtlet: "", namaPasangan: "" };
  const parts = raw
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
  return {
    namaAtlet: parts[0] || "",
    namaPasangan: parts[1] || "",
  };
};

// Parse workbook menjadi baris mentah. Header berulang dilewati.
export const parseMatchReportWorkbook = async (buffer) => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);

  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount < 2) {
    return { rows: [], missingColumns: REQUIRED_COLUMNS };
  }

  const headerRow = sheet.getRow(1);
  const columnIndex = {};
  const missingColumns = [];

  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const key = HEADER_MAP[normalizeKey(getCellValue(cell))];
    if (key && !columnIndex[key]) columnIndex[key] = colNumber;
  });

  REQUIRED_COLUMNS.forEach((key) => {
    if (!columnIndex[key]) missingColumns.push(key);
  });

  const rows = [];
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;

    const raw = { row: rowNumber };
    let hasValue = false;

    MATCH_REPORT_EXCEL_COLUMNS.forEach((key) => {
      const col = columnIndex[key];
      const value = col ? getCellValue(row.getCell(col)) : null;
      raw[key] = value === undefined || value === "" ? null : value;
      if (raw[key] !== null) hasValue = true;
    });

    if (!hasValue) return;

    // Header berulang di tengah sheet dilewati.
    const firstCell = normalizeKey(raw.namaAtletPasangan);
    if (firstCell === "namaatletpasangan" || firstCell === "namaatlet") return;

    rows.push(raw);
  });

  return { rows, missingColumns };
};

const isWalkoverToken = (value) => {
  const key = normalizeKey(value);
  return key === "wo" || key === "walkover" || key === "w";
};

// Validasi struktur baris. Pencocokan nama atlet dilakukan di service karena
// membutuhkan akses database.
export const validateMatchReportRows = (rows) => {
  const valid = [];
  const errors = [];

  const addError = (row, field, message, value = null) => {
    errors.push({
      row,
      field: MATCH_REPORT_COLUMN_LABELS[field] || field,
      message,
      value,
    });
  };

  rows.forEach((row) => {
    const { namaAtlet, namaPasangan } = splitNames(row.namaAtletPasangan);
    const lawan = text(row.lawan);
    const round = normalizeRound(row.round);
    const sectorResult = resolveSectorCode(row.sektor, row.usia);

    let rowValid = true;
    const fail = (field, message, value) => {
      addError(row.row, field, message, value);
      rowValid = false;
    };

    if (!namaAtlet) {
      fail("namaAtletPasangan", "Nama atlet wajib diisi", null);
    }

    if (sectorResult.error) {
      fail("sektor", sectorResult.error, text(row.sektor) || null);
    }

    if (!round) {
      fail("round", "Round wajib diisi", null);
    } else if (!ROUND_ORDER.includes(round)) {
      fail(
        "round",
        `Round "${text(row.round)}" tidak dikenali. Gunakan R512 sampai FINAL`,
        text(row.round),
      );
    }

    if (!lawan) {
      fail("lawan", "Nama lawan wajib diisi. Isi Bye bila tanpa lawan", null);
    }

    const isBye = lawan.toLowerCase() === "bye";
    // WO pada kolom skor berarti lawan WO, jadi kita menang.
    const isWalkover =
      !isBye &&
      [row.skorSet1, row.skorSet2, row.skorSet3].some(isWalkoverToken);
    const skorSet1 = isWalkover ? null : parseScorePair(row.skorSet1);
    const skorSet2 = isWalkover ? null : parseScorePair(row.skorSet2);
    const skorSet3 = isWalkover ? null : parseScorePair(row.skorSet3);

    const hasAnyScore = Boolean(skorSet1 || skorSet2 || skorSet3);

    if (!isBye && !isWalkover) {
      if (!skorSet1) {
        fail(
          "skorSet1",
          "Skor set 1 wajib diisi dengan format kita - lawan, contoh 21 - 15",
          text(row.skorSet1) || null,
        );
      }
      if (!skorSet2) {
        fail(
          "skorSet2",
          "Skor set 2 wajib diisi dengan format kita - lawan, contoh 21 - 15",
          text(row.skorSet2) || null,
        );
      }
      if (skorSet1 && skorSet1[1] === null) {
        fail(
          "skorSet1",
          "Skor set 1 harus berisi skor kita dan lawan, contoh 21 - 15",
          text(row.skorSet1),
        );
      }
      if (skorSet2 && skorSet2[1] === null) {
        fail(
          "skorSet2",
          "Skor set 2 harus berisi skor kita dan lawan, contoh 21 - 15",
          text(row.skorSet2),
        );
      }
      if (skorSet3 && skorSet3[1] === null) {
        fail(
          "skorSet3",
          "Skor set 3 harus berisi skor kita dan lawan, contoh 21 - 15",
          text(row.skorSet3),
        );
      }
    } else if (hasAnyScore) {
      // Skor pada baris Bye/WO diabaikan, bukan error.
    }

    if (!rowValid) return;

    const meta = SECTOR_META[sectorResult.code];

    valid.push({
      row: row.row,
      namaAtlet,
      namaPasangan: namaPasangan || null,
      sektor: sectorResult.code,
      kelompokUsia: meta.kelompokUsia,
      lawan,
      isBye,
      isWalkover,
      asalKlubLawan: text(row.asalKlubLawan) || null,
      babak: round,
      skor:
        isBye || isWalkover
          ? null
          : {
              skorSet1Kita: skorSet1[0],
              skorSet1Lawan: skorSet1[1],
              skorSet2Kita: skorSet2[0],
              skorSet2Lawan: skorSet2[1],
              skorSet3Kita: skorSet3 ? skorSet3[0] : null,
              skorSet3Lawan: skorSet3 ? skorSet3[1] : null,
            },
    });
  });

  return { valid, errors };
};

// Template Excel berisi header, contoh baris, dan sheet petunjuk.
export const generateMatchReportTemplate = async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Laporan Pertandingan");

  sheet.columns = MATCH_REPORT_EXCEL_COLUMNS.map((key) => ({
    header: MATCH_REPORT_COLUMN_LABELS[key],
    key,
    width: Math.max(16, MATCH_REPORT_COLUMN_LABELS[key].length + 4),
  }));

  sheet.addRow({
    namaAtletPasangan: "Contoh Nama Atlet",
    sektor: "Tunggal Putra",
    usia: "U17",
    lawan: "Nama Lawan",
    asalKlubLawan: "PB Contoh",
    round: "R16",
    skorSet1: "21 - 15",
    skorSet2: "18 - 21",
    skorSet3: "21 - 19",
  });

  sheet.addRow({
    namaAtletPasangan: "Contoh Atlet A / Contoh Atlet B",
    sektor: "Ganda Putri",
    usia: "U19",
    lawan: "Bye",
    asalKlubLawan: "",
    round: "QF",
    skorSet1: "",
    skorSet2: "",
    skorSet3: "",
  });

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFD3E4FE" },
  };

  const guide = workbook.addWorksheet("Petunjuk");
  guide.getCell("A1").value = "Petunjuk Import Laporan Pertandingan";
  guide.getCell("A1").font = { bold: true, size: 13 };
  const lines = [
    `Kolom wajib: ${REQUIRED_COLUMNS.map((key) => MATCH_REPORT_COLUMN_LABELS[key]).join(", ")}.`,
    "Nama atlet dan pasangan dipisah garis miring. Contoh: Andi / Budi.",
    "Sektor: Tunggal Putra, Tunggal Putri, Ganda Putra, Ganda Putri, atau Ganda Campuran. Kode sektor (TPA, GTC, dan seterusnya) juga diterima.",
    "Usia: U15, U17, atau U19. Usia di bawah 15 dihitung U15; 16-17 dihitung U17; 18-19 dihitung U19. U20 ke atas ditolak. Ganda Campuran tidak memiliki kelas U15.",
    "Round: R512, R256, R128, R64, R32, R16, QF, SF, atau FINAL.",
    "Skor ditulis kita - lawan. Contoh 21 - 15 berarti kita 21, lawan 15.",
    "Isi Lawan dengan Bye bila atlet menang tanpa bertanding. Skor boleh dikosongkan.",
    "Tulis WO pada kolom skor bila lawan mundur. Atlet dihitung menang, skor disimpan 21 - 0, 21 - 0.",
    "Skor set 3 hanya perlu diisi bila kedudukan set 1 dan set 2 sama kuat (1-1).",
    "Header boleh diulang di tengah sheet; baris header berulang akan dilewati.",
    "Hapus baris contoh sebelum melakukan import.",
  ];
  lines.forEach((line, index) => {
    guide.getCell(`A${index + 3}`).value = line;
  });
  guide.getColumn(1).width = 110;

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
};
