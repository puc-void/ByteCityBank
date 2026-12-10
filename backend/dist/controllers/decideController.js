"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decideController = decideController;
const neonClient_1 = require("../db/neonClient");
const sessionManager_1 = require("../services/sessionManager");
const requestValidator_1 = require("../validators/requestValidator");
async function decideController(req, res) {
    const validationError = (0, requestValidator_1.validateEventStructure)(req.body);
    if (validationError) {
        res.status(validationError.status).json({ error: validationError.error });
        return;
    }
    const event = req.body;
    const result = await sessionManager_1.sessionManager.handleEvent(event);
    (0, neonClient_1.logDecisionAsync)(event, result);
    res.status(result.status).json(result.body);
}
