export function certificateFilename(courseName) {
  const safeName = String(courseName || 'Course').trim()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '') || 'Course';
  return `Learnwell-Certificate-${safeName}.pdf`;
}

export async function createCertificatePdf(certificate) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const width = pdf.internal.pageSize.getWidth();
  const center = width / 2;

  pdf.setFillColor(250, 252, 250);
  pdf.rect(0, 0, width, pdf.internal.pageSize.getHeight(), 'F');
  pdf.setDrawColor(37, 109, 89);
  pdf.setLineWidth(1.3);
  pdf.rect(9, 9, width - 18, pdf.internal.pageSize.getHeight() - 18);
  pdf.setDrawColor(211, 226, 216);
  pdf.setLineWidth(0.35);
  pdf.rect(14, 14, width - 28, pdf.internal.pageSize.getHeight() - 28);

  pdf.setFillColor(37, 109, 89);
  pdf.circle(center, 28, 8, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.text('L', center, 34, { align: 'center' });

  pdf.setTextColor(37, 109, 89);
  pdf.setFontSize(13);
  pdf.text('LEARNWELL LMS', center, 45, { align: 'center' });
  pdf.setTextColor(29, 48, 43);
  pdf.setFontSize(26);
  pdf.text('Certificate of Completion', center, 62, { align: 'center' });

  pdf.setTextColor(116, 129, 124);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(12);
  pdf.text('This is to certify that', center, 77, { align: 'center' });
  pdf.setTextColor(37, 109, 89);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(22);
  pdf.text(pdf.splitTextToSize(certificate.studentName, 240), center, 91, { align: 'center' });

  pdf.setTextColor(77, 95, 86);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  const description = `has successfully completed ${certificate.courseName} and fulfilled the required learning and assessment criteria.`;
  pdf.text(pdf.splitTextToSize(description, 235), center, 108, { align: 'center' });

  const completedDate = new Date(certificate.completedAt).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });
  pdf.setTextColor(29, 48, 43);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text(`Completed on ${completedDate}`, center, 137, { align: 'center' });
  if (certificate.instructorName) {
    pdf.setTextColor(116, 129, 124);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(`Instructor: ${certificate.instructorName}`, center, 147, { align: 'center' });
  }

  pdf.setDrawColor(201, 218, 206);
  pdf.setLineWidth(0.5);
  pdf.line(center - 45, 164, center + 45, 164);
  pdf.setFillColor(233, 244, 239);
  pdf.setDrawColor(37, 109, 89);
  pdf.circle(center, 176, 12, 'FD');
  pdf.setTextColor(37, 109, 89);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7);
  pdf.text('COMPLETED', center, 178, { align: 'center' });
  pdf.setTextColor(116, 129, 124);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.text(`Certificate ID: ${certificate.certificateId}`, center, 198, { align: 'center' });

  return pdf;
}

export async function downloadCertificatePdf(certificate) {
  const pdf = await createCertificatePdf(certificate);
  pdf.save(certificateFilename(certificate.courseName));
}
