import express from 'express';

export const availabilityRouter = express.Router();

availabilityRouter.get('/', (req, res) => {
  res.send('server is available');
});
availabilityRouter.get('/events', (req, res) => {
  res.send('Baler events');
});