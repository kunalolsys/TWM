import { Router } from "express";
import {
  buildNeutralSchemasFromModels,
  inspectSchemaViaMediator,
  syncProjectSchemasToMediator,
  syncBetweenDbsViaMediator,
} from "../services/mediatorQueryService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

// Preview neutral schema generated from HIMAIRA Mongoose models
router.get(
  "/models",
  asyncHandler(async (_req, res) => {
    res.json({ ok: true, schemas: buildNeutralSchemasFromModels() });
  }),
);

// Inspect existing MongoDB or MySQL DB schema via Mediator v5-prod
router.post(
  "/inspect",
  asyncHandler(async (req, res) => {
    const result = await inspectSchemaViaMediator(
      req.body?.target,
      req.body?.dbConfig || null,
    );
    res.json(result);
  }),
);

// Sync HIMAIRA model schemas (tables/collections only — DB must exist manually)
router.post(
  "/sync",
  asyncHandler(async (req, res) => {
    const result = await syncProjectSchemasToMediator(
      req.body?.target,
      req.body?.dbConfig || null,
    );
    res.json(result);
  }),
);

// Cross-stack sync: PHP/MySQL <-> Node/MongoDB
router.post(
  "/sync-between-dbs",
  asyncHandler(async (req, res) => {
    const result = await syncBetweenDbsViaMediator({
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