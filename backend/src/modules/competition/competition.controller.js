import {
  addCompetition,
  deleteCompetition,
  editCompetition,
  fetchCompetitions,
} from "./competition.service.js";
import { successResponse } from "../../utils/errorResponse.js";
import { HTTP_STATUS } from "../../templates/http.template.js";

export const fetchCompetitionsController = async (req, res, next) => {
  try {
    const data = await fetchCompetitions(req.query);
    return successResponse(
      res,
      data,
      "Berhasil mengambil daftar turnamen",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const addCompetitionController = async (req, res, next) => {
  try {
    const data = await addCompetition(req.body, req.user.uidUser);
    return successResponse(
      res,
      data,
      "Turnamen berhasil ditambahkan",
      HTTP_STATUS.CREATED,
    );
  } catch (error) {
    next(error);
  }
};

export const editCompetitionController = async (req, res, next) => {
  try {
    const data = await editCompetition(
      req.params.id,
      req.body,
      req.user.uidUser,
    );
    return successResponse(
      res,
      data,
      "Turnamen berhasil diperbarui",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};

export const deleteCompetitionController = async (req, res, next) => {
  try {
    const data = await deleteCompetition(req.params.id, req.user.uidUser);
    return successResponse(
      res,
      data,
      "Turnamen berhasil dihapus",
      HTTP_STATUS.OK,
    );
  } catch (error) {
    next(error);
  }
};
