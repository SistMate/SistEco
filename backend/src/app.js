import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import interestRoutes from './routes/interestRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', interestRoutes);

  // En producción/deploy, sirve el build del frontend si existe
  const frontendDist = path.resolve(__dirname, '../../frontend/dist');
  const distIndex = path.join(frontendDist, 'index.html');
  if (fs.existsSync(distIndex)) {
    app.use(express.static(frontendDist));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(distIndex);
    });
  }

  app.use((err, _req, res, _next) => {
    const status = err.statusCode || 500;
    res.status(status).json({
      error: err.message || 'Error interno del servidor',
    });
  });

  return app;
}
