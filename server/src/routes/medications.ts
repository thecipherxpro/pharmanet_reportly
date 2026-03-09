import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const DPD_BASE = 'https://health-products.canada.ca/api/drug';
const RATE_LIMIT = 60; // per minute
const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const window = 60000; // 1 minute
  const entry = rateMap.get(userId);
  if (!entry) {
    rateMap.set(userId, { count: 1, resetAt: now + window });
    return true;
  }
  if (now > entry.resetAt) {
    entry.count = 1;
    entry.resetAt = now + window;
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

interface DPDDrug {
  drug_code?: string;
  drug_identification_number?: string;
  brand_name?: string;
  descriptor?: string;
  class_name?: string;
  product_categorization?: string;
  [key: string]: unknown;
}

function normalizeDrug(raw: DPDDrug) {
  const din = raw.drug_identification_number || raw.din || '';
  const brand = raw.brand_name || '';
  const descriptor = raw.descriptor || '';
  return {
    drug_code: raw.drug_code || '',
    din: String(din),
    brand_name: brand,
    descriptor,
    strength: extractStrength(descriptor),
    dosage_form: raw.dosage_form || extractDosageForm(descriptor),
    product_class: raw.class_name || raw.product_categorization || raw.class || '',
  };
}

function extractStrength(descriptor: string): string {
  const m = descriptor.match(/(\d+[\s]*(mg|mcg|g|ml|iu|units?))/i);
  return m ? m[1].trim() : '';
}

function extractDosageForm(descriptor: string): string {
  const forms = ['tablet', 'capsule', 'injection', 'solution', 'cream', 'ointment', 'suppository', 'patch', 'inhaler', 'spray'];
  const lower = descriptor.toLowerCase();
  for (const f of forms) {
    if (lower.includes(f)) return f.charAt(0).toUpperCase() + f.slice(1);
  }
  return '';
}

const router = Router();
router.use(authMiddleware);

router.get('/search', async (req: AuthRequest, res: Response): Promise<void> => {
  const user = req.user;
  if (!user?.userId || !checkRateLimit(user.userId)) {
    res.status(429).json({ error: 'Too many medication searches. Try again in a minute.' });
    return;
  }

  const q = (req.query.q as string)?.trim();
  const din = (req.query.din as string)?.trim();
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
  const status = (req.query.status as string) || '2'; // 2 = marketed, 1 = approved

  if (!q && !din) {
    res.status(400).json({ error: 'Provide q (search term) or din' });
    return;
  }

  try {
    let url: string;
    if (din && /^\d{8}$/.test(din)) {
      url = `${DPD_BASE}/drugproduct?din=${encodeURIComponent(din)}&lang=en&type=json`;
    } else {
      const searchTerm = q || din;
      url = `${DPD_BASE}/drugproduct?brandname=${encodeURIComponent(searchTerm)}&lang=en&type=json&status=${status}`;
    }

    const resp = await fetch(url);
    if (!resp.ok) {
      res.status(502).json({ error: 'Medication database unavailable' });
      return;
    }

    const data = await resp.json();
    let items: DPDDrug[] = [];
    if (Array.isArray(data)) {
      items = data;
    } else if (data?.drugproduct) {
      items = Array.isArray(data.drugproduct) ? data.drugproduct : [data.drugproduct];
    } else if (data?.drug_product) {
      items = Array.isArray(data.drug_product) ? data.drug_product : [data.drug_product];
    } else if (typeof data === 'object' && data !== null) {
      const keys = Object.keys(data);
      const arr = keys.find((k) => Array.isArray(data[k]));
      if (arr) items = data[arr];
      else items = [data];
    }

    const normalized = items
      .filter((d: DPDDrug) => d && (d.brand_name || d.drug_identification_number || d.din))
      .slice(0, limit)
      .map(normalizeDrug);

    res.json(normalized);
  } catch (err) {
    console.error('DPD API error:', err);
    res.status(502).json({ error: 'Failed to search medication database' });
  }
});

export default router;
