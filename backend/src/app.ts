import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { reportsRouter } from './routes/reports.js';

export const app = express();

app.use(cors({ origin: config.webOrigin }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.status(200).json({ status: 'ok', service: 'cohdarp-api' });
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
