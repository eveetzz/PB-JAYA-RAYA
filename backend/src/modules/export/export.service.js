import ExcelJS from "exceljs";
import { toDateOnlyString } from "../../utils/matchDate.js";
import { findRowsForExport } from "./export.repository.js";
import {
  EXPORT_TYPES,
  getExportDefinition,
} from "./export.constants.js";

// Tanggal database -> dd-mm-yyyy, format yang sama dengan template import.
const formatDate = (value) => {
  const dateOnly = toDateOnlyString(value);
  if (!dateOnly) return "";
  const [year, month, day] = dateOnly.split("-");
  return `${day}-${month}-${year}`;
};

const formatValue = (value) => {
  if (value === null || value === undefined) return "";
  return value;
};

// Nama sektor aktif pelatih digabung dengan koma, sama seperti format yang
// dibaca importer pada kolom `sektor`.
const resolveSektorNames = (coach) => {
  const list = Array.isArray(coach.pelatihSektorList)
    ? coach.pelatihSektorList
    : [];
  return list
    .map((item) => item?.sektor?.namaSektor)
    .filter(Boolean)
    .join(", ");
};

// Ubah satu baris database menjadi objek dengan key sesuai kolom export.
const buildRow = (type, row) => {
  if (type === EXPORT_TYPES.PELATIH) {
    return {
      nik: row.nik,
      namaLengkap: row.namaLengkap,
      jenisKelamin: row.jenisKelamin,
      tanggalLahir: formatDate(row.tanggalLahir),
      tahunBergabung: row.tahunBergabung,
      kewarganegaraan: row.kewarganegaraan,
      statusPelatih: row.statusPelatih,
      pernahMelatihSebelumnya: row.pernahMelatihSebelumnya ? "true" : "false",
      klubNegaraSebelumnya: row.klubNegaraSebelumnya,
      sektor: resolveSektorNames(row),
    };
  }

  if (type === EXPORT_TYPES.OFFICIAL) {
    return {
      nik: row.nik,
      namaLengkap: row.namaLengkap,
      nomorTelp: row.nomorTelp,
      tempatLahir: row.tempatLahir,
      tanggalLahir: formatDate(row.tanggalLahir),
      jenisKelamin: row.jenisKelamin,
      statusOfficial: row.statusOfficial,
    };
  }

  return {
    nik: row.nik,
    idPbsi: row.idPbsi,
    namaLengkap: row.namaLengkap,
    namaIbu: row.namaIbu,
    tempatLahir: row.tempatLahir,
    tanggalLahir: formatDate(row.tanggalLahir),
    alamat: row.alamat,
    jenisKelamin: row.jenisKelamin,
    peganganRaket: row.peganganRaket,
    provinsi: row.provinsi,
    klubSaatIni: row.klubSaatIni,
    asalKlubSebelumnya: row.asalKlubSebelumnya,
    gabungSatelitPada: row.gabungSatelitPada,
    gabungJayaRayaPada: row.gabungJayaRayaPada,
  };
};

// Bangun workbook .xlsx berisi header tebal dan seluruh baris data.
const buildWorkbook = (type, rows) => {
  const definition = getExportDefinition(type);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(definition.sheetName);

  sheet.columns = definition.columns.map((key) => ({
    header: key,
    key,
    width: Math.max(14, key.length + 4),
  }));

  rows.forEach((row) => {
    const mapped = buildRow(type, row);
    const output = {};
    definition.columns.forEach((key) => {
      output[key] = formatValue(mapped[key]);
    });
    sheet.addRow(output);
  });

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFD3E4FE" },
  };

  return workbook;
};

export const exportMasterData = async (type) => {
  const definition = getExportDefinition(type);
  const rows = await findRowsForExport(type);

  const workbook = buildWorkbook(type, rows);
  const buffer = await workbook.xlsx.writeBuffer();

  return {
    buffer: Buffer.from(buffer),
    fileName: `${definition.fileBaseName}.xlsx`,
  };
};
