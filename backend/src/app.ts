import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { checkEvidenceStorage } from './lib/evidence-storage.js';
import { getPrismaClient } from './lib/prisma.js';
import { reportsRouter } from './routes/reports.js';

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);
app.use(helmet());
app.use(cors({ origin: config.webOrigins }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.status(200).json({ status: 'ok', service: 'cohdarp-api' });
});

app.get('/api/ready', async (_request, response, next) => {
  try {
    await getPrismaClient().$queryRaw`SELECT 1`;
    await checkEvidenceStorage();
    response.status(200).json({ status: 'ready', service: 'cohdarp-api' });
  } catch (error) {
    next(error);
  }
});

app.use('/api/reports', reportsRouter);

app.use((_request, response) => {
  response.status(404).json({ error: 'Not found.' });
});

app.use(
  (
    error: unknown,
    _request: express.Request,
    response: express.Response,
    _next: express.NextFunction
  ) => {
    if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
      response.status(400).json({ error: 'Request body must contain valid JSON.' });
      return;
    }

    console.error('Unhandled API error:', error);
    response.status(500).json({ error: 'Internal server error.' });
  }
);
