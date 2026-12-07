import { successResponse } from "../../utils/errorResponse.js";
import { HTTP_STATUS } from "../../templates/http.template.js";
import {
  addRanking,
  editRanking,
  fetchAthleteOptions,
  fetchAthleteRanking,
  fetchRankingByUid,
  fetchRankings,
  removeRanking,
} from "./ranking.service.js";

const respond = (res, data, message, statusCode = HTTP_STATUS.OK) =>
  successResponse(res, data, message, statusCode);

export const fetchRankingsController = async (req, res, next) => {
  try {
    const data = await fetchRankings(req.query, req.user);
    return respond(res, data, "Berhasil mengambil daftar ranking");
  } catch (error) {
    next(error);
  }
};

export const fetchRankingController = async (req, res, next) => {
  try {
    const data = await fetchRankingByUid(req.params.uidRanking, req.user);
    return respond(res, data, "Berhasil mengambil detail ranking");
  } catch (error) {
    next(error);
  }
};

export const fetchAthleteRankingController = async (req, res, next) => {
  try {
    const data = await fetchAthleteRanking(
      req.params.uidAtlet,
      req.query,
      req.user,
    );
    return respond(res, data, "Berhasil mengambil riwayat ranking atlet");
  } catch (error) {
    next(error);
  }
};

export const fetchAthleteOptionsController = async (req, res, next) => {
  try {
    const data = await fetchAthleteOptions(req.query);
    return respond(res, data, "Berhasil mengambil daftar atlet");
  } catch (error) {
    next(error);
  }
};

export const addRankingController = async (req, res, next) => {
  try {
    const data = await addRanking(req.body, req.user);
    return respond(res, data, "Data ranking berhasil ditambahkan", HTTP_STATUS.CREATED);
  } catch (error) {
    next(error);
  }
};

export const editRankingController = async (req, res, next) => {
  try {
    const data = await editRanking(req.params.uidRanking, req.body, req.user);
    return respond(res, data, "Data ranking berhasil diperbarui");
  } catch (error) {
    next(error);
  }
};

export const deleteRankingController = async (req, res, next) => {
  try {
    const data = await removeRanking(req.params.uidRanking, req.user);
    return respond(res, data, "Data ranking berhasil dihapus");
  } catch (error) {
    next(error);
  }
};
