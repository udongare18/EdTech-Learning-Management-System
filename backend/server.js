import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import learningRoutes from './routes/learningRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be set in backend/.env');

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api', learningRoutes);
app.use('/api/certificates', certificateRoutes);
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;
connectDB().then(() => app.listen(port, () => console.log(`LMS API listening on port ${port}`)))
  .catch(error => {
    console.error('Unable to start LMS API:', error);
    process.exit(1);
  });
