import { Router } from 'express';
import { all } from '../db/query.js';

const router = Router();

router.get('/mexico', (_req, res) => {
  const airports = all(
    "SELECT code, name, city, region FROM airports WHERE country = 'México' ORDER BY city"
  );
  res.json(airports);
});

router.get('/china', (_req, res) => {
  const airports = all(
    "SELECT code, name, city, region FROM airports WHERE country = 'China' ORDER BY city"
  );
  res.json(airports);
});

export default router;
