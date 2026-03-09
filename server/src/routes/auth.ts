import { Router, Response } from 'express';
import { z } from 'zod';
import { query, queryOne } from '../db/client';
import { hashPassword, verifyPassword } from '../utils/password';
import { authMiddleware, generateToken, AuthRequest } from '../middleware/auth';

const router = Router();

const signupSchema = z.object({
  full_name: z.string().min(1, 'Full name is required').max(255),
  pharmacy_name: z.string().min(1, 'Pharmacy name is required').max(255),
  address: z.string().min(1, 'Address is required'),
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirm_password: z.string(),
}).refine((data) => data.password === data.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/signup', async (req, res): Promise<void> => {
  try {
    const body = signupSchema.parse(req.body);

    const existing = await queryOne<{ id: string }>('SELECT id FROM users WHERE email = $1', [body.email]);
    if (existing) {
      res.status(400).json({ error: 'Email already exists' });
      return;
    }

    const passwordHash = await hashPassword(body.password);

    const pharmacy = await queryOne<{ id: string }>(
      'INSERT INTO pharmacies (pharmacy_name, address) VALUES ($1, $2) RETURNING id',
      [body.pharmacy_name, body.address]
    );
    if (!pharmacy) throw new Error('Failed to create pharmacy');

    const user = await queryOne<{ id: string }>(
      `INSERT INTO users (full_name, email, password_hash, role, pharmacy_id)
       VALUES ($1, $2, $3, 'pharmacy_admin', $4) RETURNING id`,
      [body.full_name, body.email, passwordHash, pharmacy.id]
    );
    if (!user) throw new Error('Failed to create user');

    const token = generateToken({
      userId: user.id,
      email: body.email,
      pharmacyId: pharmacy.id,
      role: 'pharmacy_admin',
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        full_name: body.full_name,
        email: body.email,
        role: 'pharmacy_admin',
        pharmacy_id: pharmacy.id,
      },
      pharmacy: {
        id: pharmacy.id,
        pharmacy_name: body.pharmacy_name,
        address: body.address,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: err.errors });
      return;
    }
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res): Promise<void> => {
  try {
    const body = loginSchema.parse(req.body);

    const user = await queryOne<{
      id: string;
      full_name: string;
      email: string;
      password_hash: string;
      role: string;
      pharmacy_id: string;
    }>('SELECT id, full_name, email, password_hash, role, pharmacy_id FROM users WHERE email = $1', [body.email]);

    if (!user || !(await verifyPassword(body.password, user.password_hash))) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      pharmacyId: user.pharmacy_id,
      role: user.role,
    });

    res.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        pharmacy_id: user.pharmacy_id,
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: err.errors });
      return;
    }
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/forgot-password', (_req, res): Promise<void> => {
  res.status(501).json({
    error: 'Password reset not yet implemented',
    message: 'Please contact your pharmacy administrator or support.',
  });
  return Promise.resolve();
});

router.get('/me', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user!;
  const userRow = await queryOne<{
    id: string;
    full_name: string;
    email: string;
    role: string;
    pharmacy_id: string;
    created_at: string;
    updated_at: string;
  }>('SELECT id, full_name, email, role, pharmacy_id, created_at, updated_at FROM users WHERE id = $1', [user.userId]);
  if (!userRow) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const pharmacy = await queryOne<{ id: string; pharmacy_name: string; address: string }>(
    'SELECT id, pharmacy_name, address FROM pharmacies WHERE id = $1',
    [userRow.pharmacy_id]
  );
  res.json({
    user: userRow,
    pharmacy: pharmacy || null,
  });
});

export default router;
