import { exportMasterData } from "./export.service.js";
import { getExportDefinition } from "./export.constants.js";
import { appError } from "../../utils/errorHandler.js";

export const exportDataController = async (req, res, next) => {
  try {
    const { type } = req.query;

    if (!getExportDefinition(type)) {
      throw appError("Tipe export tidak dikenali", 400);
    }

    const { buffer, fileName } = await exportMasterData(type);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${fileName}"`,
    );

    return res.send(buffer);
  } catch (error) {
    next(error);
  }
};
