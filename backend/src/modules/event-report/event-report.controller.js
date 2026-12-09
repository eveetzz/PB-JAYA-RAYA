import { successResponse } from "../../utils/errorResponse.js";
import { HTTP_STATUS } from "../../templates/http.template.js";
import {
  fetchEventReport,
  fetchEventReportList,
  fetchPetugasOptions,
  saveEventReport,
} from "./event-report.service.js";

export const fetchEventReportsController = async (req, res, next) => {
  try {
    const data = await fetchEventReportList(req.query);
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

export const fetchEventReportController = async (req, res, next) => {
  try {
    const data = await fetchEventReport(req.params.uidTurnamen);
    return successResponse(
      res,
      data,
      "Berhasil mengambil laporan pertandingan",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const fetchPetugasOptionsController = async (req, res, next) => {
  try {
    const data = await fetchPetugasOptions();
    return successResponse(
      res,
      data,
      "Berhasil mengambil pilihan petugas",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const saveEventReportController = async (req, res, next) => {
  try {
    const data = await saveEventReport(
      req.params.uidTurnamen,
      req.body,
      req.user.uidUser,
    );
    return successResponse(
      res,
      data,
      "Laporan kegiatan berhasil disimpan",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};
