import { Router } from 'express';
import { queryOne } from '../db/client';
import { authMiddleware, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

router.get('/me', async (req: AuthRequest, res): Promise<void> => {
  const user = req.user!;
  const pharmacy = await queryOne(
    'SELECT id, pharmacy_name, address, created_at, updated_at FROM pharmacies WHERE id = $1',
    [user.pharmacyId]
  );
  if (!pharmacy) {
    res.status(404).json({ error: 'Pharmacy not found' });
    return;
  }
  res.json(pharmacy);
});

router.put('/me', requireRole('pharmacy_admin'), async (req: AuthRequest, res): Promise<void> => {
  const user = req.user!;
  const { pharmacy_name, address } = req.body;
  if (!pharmacy_name || !address) {
    res.status(400).json({ error: 'pharmacy_name and address are required' });
    return;
  }
  await queryOne(
    'UPDATE pharmacies SET pharmacy_name = $1, address = $2, updated_at = NOW() WHERE id = $3',
    [pharmacy_name, address, user.pharmacyId]
  );
  const pharmacy = await queryOne(
    'SELECT id, pharmacy_name, address FROM pharmacies WHERE id = $1',
    [user.pharmacyId]
  );
  res.json(pharmacy);
});

export default router;
