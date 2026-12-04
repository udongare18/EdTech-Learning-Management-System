import asyncHandler from 'express-async-handler';
import Certificate from '../models/Certificate.js';
import Enrollment from '../models/Enrollment.js';
import AppError from '../utils/AppError.js';
import { evaluateAndIssueCertificate } from '../services/certificates.js';

export const myCertificates = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id }).populate('course', 'title');
  const evaluations = await Promise.all(enrollments.filter(item => item.course).map(async enrollment => ({
    courseId: enrollment.course._id,
    courseName: enrollment.course.title,
    ...(await evaluateAndIssueCertificate(req.user, enrollment.course._id))
  })));
  res.json({
    certificates: evaluations.map(item => item.certificate).filter(Boolean),
    eligibility: evaluations.map(({ courseId, courseName, eligible, requirements, certificate }) => ({
      courseId,
      courseName,
      eligible,
      certificateId: certificate?.certificateId || null,
      requirements
    }))
  });
});

export const getCertificate = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findOne({
    certificateId: req.params.certificateId,
    student: req.user._id
  });
  if (!certificate) throw new AppError('Certificate not found.', 404);
  res.json({ certificate });
});
