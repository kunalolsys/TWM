import { Router } from "express";
import { mediator } from "../services/mediatorClient.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.post(
  "/inspect",
  asyncHandler(async (req, res) => {
    const result = await mediator.inspect(
      req.body?.target,
      req.body?.dbConfig,
    );
    res.json(result);
  }),
);

router.post(
  "/sync",
  asyncHandler(async (req, res) => {
    const result = await mediator.sync(
      req.body?.schemas || {},
      req.body?.target,
      req.body?.dbConfig,
    );
    res.json(result);
  }),
);

router.post(
  "/sync-between-dbs",
  asyncHandler(async (req, res) => {
    const result = await mediator.syncBetween({
      sourceTarget: req.body?.sourceTarget,
      sourceDbConfig: req.body?.sourceDbConfig || {},
      destTarget: req.body?.destTarget,
      destDbConfig: req.body?.destDbConfig || {},
      tableMap: req.body?.tableMap || {},
    });
    res.json(result);
  }),
);

export default router;
