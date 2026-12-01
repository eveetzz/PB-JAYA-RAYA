import { successResponse } from "../../utils/errorResponse.js";
import { HTTP_STATUS } from "../../templates/http.template.js";
import {
  addPeriod,
  addStandard,
  addSubTest,
  addTest,
  fetchAthleteAnthropometry,
  fetchPeriodAnthropometry,
  editPeriod,
  editStandard,
  editSubTest,
  editTest,
  fetchAthleteResults,
  fetchPeriod,
  fetchPeriodAthletes,
  fetchPeriodResults,
  fetchPeriods,
  fetchStandards,
  fetchTests,
  previewResult,
  removePeriod,
  removeResult,
  removeStandard,
  removeSubTest,
  removeTest,
  saveAnthropometry,
  saveResult,
  validateStandard,
} from "./physical-test.service.js";

const respond = (res, data, message, statusCode = HTTP_STATUS.OK) =>
  successResponse(res, data, message, statusCode);

export const fetchTestsController = async (req, res, next) => {
  try {
    const data = await fetchTests(req.query);
    return respond(res, data, "Berhasil mengambil daftar jenis tes");
  } catch (error) {
    next(error);
  }
};

export const addTestController = async (req, res, next) => {
  try {
    const data = await addTest(req.body, req.user.uidUser);
    return respond(res, data, "Jenis tes berhasil ditambahkan", HTTP_STATUS.CREATED);
  } catch (error) {
    next(error);
  }
};

export const editTestController = async (req, res, next) => {
  try {
    const data = await editTest(
      req.params.uidJenisTes,
      req.body,
      req.user.uidUser,
    );
    return respond(res, data, "Jenis tes berhasil diperbarui");
  } catch (error) {
    next(error);
  }
};

export const deleteTestController = async (req, res, next) => {
  try {
    const data = await removeTest(req.params.uidJenisTes, req.user.uidUser);
    return respond(res, data, "Jenis tes berhasil dihapus");
  } catch (error) {
    next(error);
  }
};

export const addSubTestController = async (req, res, next) => {
  try {
    const data = await addSubTest(req.body, req.user.uidUser);
    return respond(res, data, "Sub tes berhasil ditambahkan", HTTP_STATUS.CREATED);
  } catch (error) {
    next(error);
  }
};

export const editSubTestController = async (req, res, next) => {
  try {
    const data = await editSubTest(
      req.params.uidSubTes,
      req.body,
      req.user.uidUser,
    );
    return respond(res, data, "Sub tes berhasil diperbarui");
  } catch (error) {
    next(error);
  }
};

export const deleteSubTestController = async (req, res, next) => {
  try {
    const data = await removeSubTest(req.params.uidSubTes, req.user.uidUser);
    return respond(res, data, "Sub tes berhasil dihapus");
  } catch (error) {
    next(error);
  }
};

export const fetchStandardsController = async (req, res, next) => {
  try {
    const data = await fetchStandards(req.query);
    return respond(res, data, "Berhasil mengambil daftar standar tes");
  } catch (error) {
    next(error);
  }
};

export const addStandardController = async (req, res, next) => {
  try {
    const data = await addStandard(req.body, req.user.uidUser);
    return respond(res, data, "Standar tes berhasil ditambahkan", HTTP_STATUS.CREATED);
  } catch (error) {
    next(error);
  }
};

export const editStandardController = async (req, res, next) => {
  try {
    const data = await editStandard(
      req.params.uidStandarTes,
      req.body,
      req.user.uidUser,
    );
    return respond(res, data, "Standar tes berhasil diperbarui");
  } catch (error) {
    next(error);
  }
};

export const deleteStandardController = async (req, res, next) => {
  try {
    const data = await removeStandard(
      req.params.uidStandarTes,
      req.user.uidUser,
    );
    return respond(res, data, "Standar tes berhasil dihapus");
  } catch (error) {
    next(error);
  }
};

export const validateStandardController = async (req, res, next) => {
  try {
    const data = await validateStandard(req.body);
    return respond(res, data, "Standar tes valid");
  } catch (error) {
    next(error);
  }
};

export const fetchPeriodsController = async (req, res, next) => {
  try {
    const data = await fetchPeriods(req.query);
    return respond(res, data, "Berhasil mengambil daftar periode tes");
  } catch (error) {
    next(error);
  }
};

export const fetchPeriodController = async (req, res, next) => {
  try {
    const data = await fetchPeriod(req.params.uidPeriodeTes);
    return respond(res, data, "Berhasil mengambil periode tes");
  } catch (error) {
    next(error);
  }
};

export const addPeriodController = async (req, res, next) => {
  try {
    const data = await addPeriod(req.body, req.user.uidUser);
    return respond(res, data, "Periode tes berhasil didaftarkan", HTTP_STATUS.CREATED);
  } catch (error) {
    next(error);
  }
};

export const editPeriodController = async (req, res, next) => {
  try {
    const data = await editPeriod(
      req.params.uidPeriodeTes,
      req.body,
      req.user.uidUser,
    );
    return respond(res, data, "Periode tes berhasil diperbarui");
  } catch (error) {
    next(error);
  }
};

export const deletePeriodController = async (req, res, next) => {
  try {
    const data = await removePeriod(req.params.uidPeriodeTes, req.user.uidUser);
    return respond(res, data, "Periode tes berhasil dihapus");
  } catch (error) {
    next(error);
  }
};

export const fetchPeriodAthletesController = async (req, res, next) => {
  try {
    const data = await fetchPeriodAthletes(
      req.params.uidPeriodeTes,
      req.query,
    );
    return respond(res, data, "Berhasil mengambil daftar atlet periode");
  } catch (error) {
    next(error);
  }
};

export const fetchPeriodAnthropometryController = async (req, res, next) => {
  try {
    const data = await fetchPeriodAnthropometry(req.params.uidPeriodeTes);
    return respond(res, data, "Berhasil mengambil data antropometri periode");
  } catch (error) {
    next(error);
  }
};

export const saveAnthropometryController = async (req, res, next) => {
  try {
    const data = await saveAnthropometry(
      req.params.uidPeriodeTes,
      req.body,
      req.user.uidUser,
    );
    return respond(res, data, "Data antropometri berhasil disimpan");
  } catch (error) {
    next(error);
  }
};

export const fetchAthleteAnthropometryController = async (req, res, next) => {
  try {
    const data = await fetchAthleteAnthropometry(
      req.params.uidAtlet,
      req.query,
    );
    return respond(res, data, "Berhasil mengambil riwayat antropometri atlet");
  } catch (error) {
    next(error);
  }
};

export const fetchPeriodResultsController = async (req, res, next) => {
  try {
    const data = await fetchPeriodResults(
      req.params.uidPeriodeTes,
      req.query,
    );
    return respond(res, data, "Berhasil mengambil hasil tes periode");
  } catch (error) {
    next(error);
  }
};

export const previewResultController = async (req, res, next) => {
  try {
    const data = await previewResult(req.params.uidPeriodeTes, req.body);
    return respond(res, data, "Pratinjau hasil tes berhasil dihitung");
  } catch (error) {
    next(error);
  }
};

export const saveResultController = async (req, res, next) => {
  try {
    const data = await saveResult(
      req.params.uidPeriodeTes,
      req.body,
      req.user.uidUser,
    );
    return respond(res, data, "Hasil tes berhasil disimpan");
  } catch (error) {
    next(error);
  }
};

export const deleteResultController = async (req, res, next) => {
  try {
    const data = await removeResult(req.params.uidHasilTes, req.user.uidUser);
    return respond(res, data, "Hasil tes berhasil dihapus");
  } catch (error) {
    next(error);
  }
};

export const fetchAthleteResultsController = async (req, res, next) => {
  try {
    const data = await fetchAthleteResults(req.params.uidAtlet, req.query);
    return respond(res, data, "Berhasil mengambil riwayat tes fisik atlet");
  } catch (error) {
    next(error);
  }
};
