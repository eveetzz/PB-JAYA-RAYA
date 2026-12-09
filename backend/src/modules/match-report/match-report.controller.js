import {
  addReport,
  addReportRound,
  deleteReportRound,
  downloadMatchReportTemplate,
  editReportRound,
  fetchAthleteReports,
  fetchReportDetail,
  fetchReportDetailByUid,
  fetchReports,
  importExcelReports,
} from "./match-report.service.js";
import { successResponse } from "../../utils/errorResponse.js";
import { appError } from "../../utils/errorHandler.js";
import { HTTP_STATUS } from "../../templates/http.template.js";

export const fetchReportsController = async (req, res, next) => {
  try {
    const data = await fetchReports(req.query, req.user);
    return successResponse(
      res,
      data,
      "Berhasil mengambil daftar laporan pertandingan",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const fetchAthleteReportsController = async (req, res, next) => {
  try {
    const data = await fetchAthleteReports(
      req.params.uidAtlet,
      req.query,
      req.user,
    );
    return successResponse(
      res,
      data,
      "Berhasil mengambil riwayat pertandingan atlet",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const fetchReportDetailController = async (req, res, next) => {
  try {
    const data = await fetchReportDetailByUid(req.params.uidHistori, req.user);
    return successResponse(
      res,
      data,
      "Berhasil mengambil detail laporan pertandingan",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const fetchAthleteReportDetailController = async (req, res, next) => {
  try {
    const data = await fetchReportDetail(
      req.params.uidAtlet,
      req.params.uidHistori,
      req.user,
    );
    return successResponse(
      res,
      data,
      "Berhasil mengambil detail laporan pertandingan",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const addReportController = async (req, res, next) => {
  try {
    const data = await addReport(req.params.uidAtlet, req.body, req.user);
    return successResponse(
      res,
      data,
      "Laporan pertandingan berhasil dibuat",
      HTTP_STATUS.CREATED,
    );
  } catch (error) {
    next(error);
  }
};

export const addReportRoundController = async (req, res, next) => {
  try {
    const data = await addReportRound(
      req.params.uidHistori,
      req.body,
      req.user,
    );
    return successResponse(
      res,
      data,
      "Babak pertandingan berhasil disimpan",
      HTTP_STATUS.CREATED,
    );
  } catch (error) {
    next(error);
  }
};

export const editReportRoundController = async (req, res, next) => {
  try {
    const data = await editReportRound(
      req.params.uidHistori,
      req.params.uidBabak,
      req.body,
      req.user,
    );
    return successResponse(
      res,
      data,
      "Babak pertandingan berhasil diperbarui",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const deleteReportRoundController = async (req, res, next) => {
  try {
    const data = await deleteReportRound(
      req.params.uidHistori,
      req.params.uidBabak,
      req.user,
    );
    return successResponse(
      res,
      data,
      "Babak pertandingan berhasil dihapus",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const importMatchReportController = async (req, res, next) => {
  try {
    const dryRun = String(req.body?.dryRun ?? req.query?.dryRun) !== "false";
    const uidTurnamen = req.body?.uidTurnamen || req.query?.uidTurnamen;

    if (!uidTurnamen) {
      throw appError("Turnamen wajib dipilih", 400);
    }

    const data = await importExcelReports(
      req.file,
      uidTurnamen,
      req.user,
      { dryRun },
    );

    return successResponse(
      res,
      data,
      dryRun
        ? "Cek data selesai"
        : `Berhasil mengimport ${data.reportsCreated} laporan dan ${data.roundsCreated} babak`,
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const downloadMatchReportTemplateController = async (req, res, next) => {
  try {
    const buffer = await downloadMatchReportTemplate();

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="template-import-laporan-pertandingan.xlsx"',
    );

    return res.send(buffer);
  } catch (error) {
    next(error);
  }
};
