import { Router, Response } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../db/client';
import { authMiddleware, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

const incidentSchema = z.object({
  incident_code: z.string().optional(),
  incident_date: z.string(),
  medication_name: z.string().optional(),
  din: z.string().optional(),
  strength: z.string().optional(),
  dosage_form: z.string().optional(),
  incident_type: z.string().optional(),
  incident_level: z.enum(['near_miss', 'actual']),
  description: z.string().min(1, 'Description is required'),
  contributing_factors: z.string().optional(),
  immediate_action: z.string().optional(),
  outcome: z.string().optional(),
  preventive_action: z.string().optional(),
  status: z.enum(['draft', 'submitted', 'under_review', 'closed', 'archived']).default('draft'),
  notes: z.string().optional(),
});

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const { status, search } = req.query;
  let sql = `
    SELECT i.*, u.full_name as reporter_name
    FROM incidents i
    LEFT JOIN users u ON i.reported_by_user_id = u.id
    WHERE i.pharmacy_id = $1
  `;
  const params: unknown[] = [user.pharmacyId];
  let idx = 2;
  if (status && typeof status === 'string') {
    sql += ` AND i.status = $${idx}`;
    params.push(status);
    idx++;
  }
  if (search && typeof search === 'string') {
    sql += ` AND (i.medication_name ILIKE $${idx} OR i.description ILIKE $${idx} OR i.incident_code ILIKE $${idx})`;
    params.push(`%${search}%`);
    idx++;
  }
  sql += ` ORDER BY i.incident_date DESC`;
  const incidents = await query(sql, params);
  res.json(incidents);
});

router.get('/stats', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const stats = await queryOne<{
    total: string;
    near_misses: string;
    drafts: string;
    this_month: string;
  }>(
    `SELECT
      (SELECT COUNT(*) FROM incidents WHERE pharmacy_id = $1) as total,
      (SELECT COUNT(*) FROM incidents WHERE pharmacy_id = $1 AND incident_level = 'near_miss') as near_misses,
      (SELECT COUNT(*) FROM incidents WHERE pharmacy_id = $1 AND status = 'draft') as drafts,
      (SELECT COUNT(*) FROM incidents WHERE pharmacy_id = $1 AND incident_date >= date_trunc('month', CURRENT_DATE)) as this_month`,
    [user.pharmacyId]
  );
  res.json(stats || { total: 0, near_misses: 0, drafts: 0, this_month: 0 });
});

router.get('/recent', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const incidents = await query(
    `SELECT i.*, u.full_name as reporter_name
     FROM incidents i
     LEFT JOIN users u ON i.reported_by_user_id = u.id
     WHERE i.pharmacy_id = $1
     ORDER BY i.updated_at DESC
     LIMIT 10`,
    [user.pharmacyId]
  );
  res.json(incidents);
});

router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const { id } = req.params;
  const incident = await queryOne(
    `SELECT i.*, u.full_name as reporter_name
     FROM incidents i
     LEFT JOIN users u ON i.reported_by_user_id = u.id
     WHERE i.id = $1 AND i.pharmacy_id = $2`,
    [id, user.pharmacyId]
  );
  if (!incident) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  res.json(incident);
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const body = incidentSchema.parse(req.body);
  const result = await queryOne<{ id: string }>(
    `INSERT INTO incidents (
      pharmacy_id, reported_by_user_id, incident_code, incident_date,
      medication_name, din, strength, dosage_form, incident_type, incident_level,
      description, contributing_factors, immediate_action, outcome, preventive_action,
      status, notes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
    RETURNING id`,
    [
      user.pharmacyId,
      user.userId,
      body.incident_code || null,
      body.incident_date,
      body.medication_name || null,
      body.din || null,
      body.strength || null,
      body.dosage_form || null,
      body.incident_type || null,
      body.incident_level,
      body.description,
      body.contributing_factors || null,
      body.immediate_action || null,
      body.outcome || null,
      body.preventive_action || null,
      body.status,
      body.notes || null,
    ]
  );
  if (!result) throw new Error('Failed to create incident');
  const incident = await queryOne('SELECT * FROM incidents WHERE id = $1', [result.id]);
  res.status(201).json(incident);
});

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const { id } = req.params;
  const existing = await queryOne<{ reported_by_user_id: string }>('SELECT * FROM incidents WHERE id = $1 AND pharmacy_id = $2', [id, user.pharmacyId]);
  if (!existing) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  if (user.role === 'staff_user' && existing.reported_by_user_id !== user.userId) {
    res.status(403).json({ error: 'You can only edit your own incidents' });
    return;
  }
  const body = incidentSchema.parse(req.body);
  await query(
    `UPDATE incidents SET
      incident_code = $1, incident_date = $2, medication_name = $3, din = $4,
      strength = $5, dosage_form = $6, incident_type = $7, incident_level = $8,
      description = $9, contributing_factors = $10, immediate_action = $11,
      outcome = $12, preventive_action = $13, status = $14, notes = $15, updated_at = NOW()
    WHERE id = $16`,
    [
      body.incident_code || null,
      body.incident_date,
      body.medication_name || null,
      body.din || null,
      body.strength || null,
      body.dosage_form || null,
      body.incident_type || null,
      body.incident_level,
      body.description,
      body.contributing_factors || null,
      body.immediate_action || null,
      body.outcome || null,
      body.preventive_action || null,
      body.status,
      body.notes || null,
      id,
    ]
  );
  const incident = await queryOne('SELECT * FROM incidents WHERE id = $1', [id]);
  res.json(incident);
});

router.delete('/:id', requireRole('pharmacy_admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const { id } = req.params;
  const result = await query('DELETE FROM incidents WHERE id = $1 AND pharmacy_id = $2 RETURNING id', [
    id,
    user.pharmacyId,
  ]);
  if (result.length === 0) {
    res.status(404).json({ error: 'Incident not found' });
    return;
  }
  res.status(204).send();
});

// Drafts
router.get('/drafts/list', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const drafts = await query(
    'SELECT * FROM incident_drafts WHERE user_id = $1 ORDER BY updated_at DESC',
    [user.userId]
  );
  res.json(drafts);
});

router.post('/drafts', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const { draft_data_json } = req.body;
  const draftData = typeof draft_data_json === 'object' ? draft_data_json : {};
  const result = await queryOne<{ id: string }>(
    `INSERT INTO incident_drafts (user_id, pharmacy_id, draft_data_json)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [user.userId, user.pharmacyId, JSON.stringify(draftData)]
  );
  if (!result) {
    res.status(500).json({ error: 'Failed to save draft' });
    return;
  }
  const draft = await queryOne('SELECT * FROM incident_drafts WHERE id = $1', [result.id]);
  res.status(201).json(draft);
});

router.put('/drafts/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const { id } = req.params;
  const { draft_data_json } = req.body;
  const draftData = typeof draft_data_json === 'object' ? draft_data_json : {};
  await query(
    'UPDATE incident_drafts SET draft_data_json = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
    [JSON.stringify(draftData), id, user.userId]
  );
  const draft = await queryOne('SELECT * FROM incident_drafts WHERE id = $1', [id]);
  res.json(draft);
});

router.delete('/drafts/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const { id } = req.params;
  await query('DELETE FROM incident_drafts WHERE id = $1 AND user_id = $2', [id, user.userId]);
  res.status(204).send();
});

export default router;
