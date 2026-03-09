import { Router } from 'express';
import { queryOne } from '../db/client';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.post('/pdf', async (req: AuthRequest, res): Promise<void> => {
  const user = req.user!;
  const { incident_id, file_path } = req.body;
  if (!incident_id) {
    res.status(400).json({ error: 'incident_id is required' });
    return;
  }
  const result = await queryOne<{ id: string }>(
    `INSERT INTO pdf_exports (incident_id, exported_by_user_id, file_path)
     SELECT $1, $2, $3
     FROM incidents WHERE id = $1 AND pharmacy_id = $4
     RETURNING id`,
    [incident_id, user.userId, file_path || null, user.pharmacyId]
  );
  if (!result) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  res.status(201).json({ id: result.id });
});

export default router;
