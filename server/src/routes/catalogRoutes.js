import { Router } from "express";
import { formatError } from "../utils/responseFormatter.js";

export function createCatalogRouter({ catalogService }) {
  const router = Router();

  router.get("/catalog/departments", (_req, res) => {
    const items = catalogService.listDepartments();
    res.status(200).json({ success: true, count: items.length, departments: items });
  });

  router.get("/catalog/departments/:id", (req, res) => {
    const item = catalogService.getDepartment(req.params.id);
    if (!item) return res.status(404).json(formatError("NOT_FOUND", "Department not found."));
    return res.status(200).json({ success: true, department: item });
  });

  router.get("/catalog/roles", (req, res) => {
    const items = catalogService.listRoles({
      deptId: req.query.deptId,
      level: req.query.level
    });
    res.status(200).json({ success: true, count: items.length, roles: items });
  });

  router.get("/catalog/roles/:id", (req, res) => {
    const item = catalogService.getRole(req.params.id);
    if (!item) return res.status(404).json(formatError("NOT_FOUND", "Role not found."));
    return res.status(200).json({ success: true, role: item });
  });

  router.get("/catalog/labs", (req, res) => {
    const items = catalogService.listLabs({ deptId: req.query.deptId });
    res.status(200).json({ success: true, count: items.length, labs: items });
  });

  router.get("/catalog/labs/:id", (req, res) => {
    const item = catalogService.getLab(req.params.id);
    if (!item) return res.status(404).json(formatError("NOT_FOUND", "Lab not found."));
    return res.status(200).json({ success: true, lab: item });
  });

  router.get("/catalog/companies", (req, res) => {
    const items = catalogService.listCompanies({
      sector: req.query.sector,
      type: req.query.type
    });
    res.status(200).json({ success: true, count: items.length, companies: items });
  });

  router.get("/catalog/companies/:id", (req, res) => {
    const item = catalogService.getCompany(req.params.id);
    if (!item) return res.status(404).json(formatError("NOT_FOUND", "Company not found."));
    return res.status(200).json({ success: true, ...item });
  });

  router.get("/catalog/search", (req, res) => {
    const results = catalogService.searchAll(req.query.q || "");
    return res.status(200).json({ success: true, count: results.length, results });
  });

  return router;
}
