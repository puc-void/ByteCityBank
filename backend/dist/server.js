"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const decideController_1 = require("./controllers/decideController");
const healthController_1 = require("./controllers/healthController");
function createApp() {
    const app = (0, express_1.default)();
    // CORS support so a separate frontend can connect cleanly
    app.use((req, res, next) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        if (req.method === 'OPTIONS') {
            res.status(204).end();
            return;
        }
        next();
    });
    app.use(express_1.default.json({ limit: '2mb' }));
    // Handle invalid JSON body -> 400 MALFORMED_JSON
    app.use((err, _req, res, next) => {
        if (err instanceof SyntaxError && 'body' in err) {
            res.status(400).json({ error: 'MALFORMED_JSON' });
            return;
        }
        next(err);
    });
    app.get('/', (_req, res) => {
        res.status(200).json({
            service: 'Night Watch',
            status: 'ok',
            endpoints: ['GET /health', 'POST /decide'],
        });
    });
    app.get('/health', healthController_1.healthController);
    app.post('/decide', (req, res, next) => {
        (0, decideController_1.decideController)(req, res).catch(next);
    });
    return app;
}
if (require.main === module) {
    const port = Number(process.env.PORT ?? 3000);
    const app = createApp();
    app.listen(port, '0.0.0.0', () => {
        console.log(`Night Watch backend listening on http://0.0.0.0:${port}`);
    });
}
