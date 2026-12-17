import { Router } from 'express';
import { HttpError } from '../middleware/errors.js';
import { reportRoutes } from './reports.js';

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export function doctorRoutes(pool, config, redis) {
  const router = Router();

  router.get('/patients', async (req, res) => {
    const { rows } = await pool.query(`
      SELECT users.id, users.name, users.email FROM doctor_patients
      JOIN users ON users.id = doctor_patients.patient_id AND users.role = 'patient'
      WHERE doctor_id = $1 ORDER BY users.name, users.id
    `, [req.session.userId]);
    res.json({ data: rows });
  });

  router.use('/patients/:patientId/reports', async (req, res, next) => {
    const { patientId } = req.params;
    if (!uuid.test(patientId)) throw new HttpError(400, 'INVALID_ID', 'Enter a valid patient ID.');
    const { rows: [assigned] } = await pool.query(`
      SELECT users.id FROM doctor_patients
      JOIN users ON users.id = doctor_patients.patient_id AND users.role = 'patient'
      WHERE doctor_id = $1 AND patient_id = $2
    `, [req.session.userId, patientId]);
    if (!assigned) throw new HttpError(404, 'PATIENT_NOT_FOUND', 'Assigned patient not found.');
    req.reportUserId = assigned.id;
    next();
  }, reportRoutes(pool, config, redis));

  return router;
}
