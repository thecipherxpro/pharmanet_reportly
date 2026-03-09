import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import incidentRoutes from './routes/incidents';
import pharmacyRoutes from './routes/pharmacies';
import exportRoutes from './routes/exports';
import medicationRoutes from './routes/medications';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || origin === 'null') return cb(null, true);
    if (['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000', 'http://127.0.0.1:3000'].some(o => origin?.startsWith(o))) return cb(null, true);
    return cb(null, true);
  },
  credentials: true,
}));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/pharmacies', pharmacyRoutes);
app.use('/api/exports', exportRoutes);
app.use('/api/medications', medicationRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`Pharmanet Reportly API running on http://localhost:${PORT}`);
});
