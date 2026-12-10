"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const node_path_1 = __importDefault(require("node:path"));
const decideController_1 = require("./controllers/decideController");
const healthController_1 = require("./controllers/healthController");
function createApp() {
    const app = (0, express_1.default)();
    // CORS support so an external frontend can also connect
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
    app.get('/health', healthController_1.healthController);
    app.get('/decide', (_req, res) => {
        res.status(200).json({
            info: 'Night Watch decision endpoint. Send a POST /decide request with an event JSON body.',
        });
    });
    app.post('/decide', (req, res, next) => {
        (0, decideController_1.decideController)(req, res).catch(next);
    });
    // Serve the unified frontend dashboard on / (works in both src/ and dist/)
    const publicDir = node_path_1.default.resolve(__dirname, '../public');
    app.use(express_1.default.static(publicDir));
    return app;
}
if (require.main === module) {
    const port = Number(process.env.PORT ?? 3000);
    const app = createApp();
    app.listen(port, '0.0.0.0', () => {
        console.log(`Night Watch backend listening on http://0.0.0.0:${port}`);
    });
}
