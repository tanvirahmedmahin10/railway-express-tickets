import express, { type Express, type Request, type Response } from 'express';
import { toNodeHandler } from 'better-auth/node';

import { auth } from './lib/auth.ts';
import router from './routes/index.ts';

const app: Express = express();

// Better Auth must be mounted before the body parsers so it can read the raw
// request stream. Mounting express.json() first makes auth POSTs hang.
app.all('/api/auth/*splat', toNodeHandler(auth));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/v1', router);
app.get('/', (req: Request, res: Response) => {
  res.send('Railway Express!');
});

export default app;
