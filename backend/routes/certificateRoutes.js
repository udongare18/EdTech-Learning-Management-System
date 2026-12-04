import { Router } from 'express';
import { getCertificate, myCertificates } from '../controllers/certificateController.js';
import { allowRoles, protect } from '../middleware/auth.js';

const router = Router();
router.use(protect, allowRoles('STUDENT'));
router.get('/me', myCertificates);
router.get('/:certificateId', getCertificate);
export default router;
