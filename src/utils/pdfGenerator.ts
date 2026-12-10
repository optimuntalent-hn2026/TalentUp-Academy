import { jsPDF } from 'jspdf';
import { Certificate, DiplomaDesignConfig } from '../types';
import { getDiplomaDesignConfig, formatSignatureName, splitInstitutionBrandLines } from './diplomaDesignStorage';

interface PDFGeneratorOptions {
  directorName?: string;
  directorTitle?: string;
  designConfig?: DiplomaDesignConfig;
}

function hexToRgb(hex: string, fallback: [number, number, number] = [19, 60, 78]): [number, number, number] {
  if (!hex) return fallback;
  let c = hex.replace('#', '').trim();
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  if (c.length !== 6) return fallback;
  const num = parseInt(c, 16);
  if (isNaN(num)) return fallback;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function generateCertificatePDF(cert: Certificate, options?: PDFGeneratorOptions): void {
  const design = options?.designConfig || getDiplomaDesignConfig();
  const directorName = options?.directorName || design.directorName || 'HECTOR J. SUAZO';
  const directorTitle = options?.directorTitle || design.directorTitle || 'Gerente General';
  const instructorTitle = design.instructorTitleLabel || 'Capacitador';

  const [prR, prG, prB] = hexToRgb(design.primaryColor, [19, 60, 78]);
  const [secR, secG, secB] = hexToRgb(design.secondaryColor, [200, 147, 62]);
  const [accR, accG, accB] = hexToRgb(design.accentColor, [10, 24, 35]);
  const [bgR, bgG, bgB] = hexToRgb(design.backgroundColor, [255, 255, 255]);

  // A4 Landscape: 297 x 210 mm
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const width = 297;
  const height = 210;

  // 1. Background Fill
  doc.setFillColor(bgR, bgG, bgB);
  doc.rect(0, 0, width, height, 'F');

  let contentX = 148.5; // Default center for full-width designs

  // 2. BORDER & GRAPHICS ACCORDING TO BORDER STYLE
  if (design.borderStyle === 'GEOMETRIC_SIDEBAR') {
    contentX = 186; // Shifted center due to left geometric sidebar

    // Dark Accent Polygon
    doc.setFillColor(accR, accG, accB);
    doc.triangle(0, 0, 0, height, 65, height, 'F');
    doc.triangle(0, 30, 78, 110, 65, height, 'F');

    // Primary Petroleum / Main Color Shape
    doc.setFillColor(prR, prG, prB);
    doc.triangle(0, 0, 42, 0, 84, 65, 'F');
    doc.triangle(0, 0, 84, 65, 76, 120, 'F');
    doc.triangle(0, 0, 76, 120, 38, height, 'F');
    doc.triangle(0, 0, 38, height, 0, height, 'F');

    // Optional Golden Rosette Medal at Top-Left
    if (design.showRosetteMedal) {
      const medalX = 35;
      const medalY = 46;

      // Golden Ribbon Tails
      doc.setFillColor(secR, secG, secB);
      doc.triangle(medalX - 7, medalY + 2, medalX - 13, medalY + 28, medalX - 5, medalY + 22, 'F');
      doc.triangle(medalX - 5, medalY + 22, medalX - 1, medalY + 28, medalX - 1, medalY + 2, 'F');
      doc.triangle(medalX + 1, medalY + 2, medalX - 3, medalY + 28, medalX + 5, medalY + 22, 'F');
      doc.triangle(medalX + 5, medalY + 22, medalX + 11, medalY + 28, medalX + 7, medalY + 2, 'F');

      // Rosette Fluted Outer Disc
      doc.setFillColor(245, 208, 117);
      doc.circle(medalX, medalY, 14, 'F');

      // Gold Ring Inlay
      doc.setDrawColor(secR, secG, secB);
      doc.setLineWidth(0.6);
      doc.circle(medalX, medalY, 11, 'S');

      // Inner Metallic Center
      doc.setFillColor(secR, secG, secB);
      doc.circle(medalX, medalY, 8.5, 'F');

      doc.setFillColor(255, 247, 214);
      doc.circle(medalX, medalY, 4, 'F');
    }
  } else if (design.borderStyle === 'DOUBLE_GOLD_BORDER') {
    // Elegant Double Gold Perimeter Frame
    doc.setDrawColor(secR, secG, secB);
    doc.setLineWidth(1.6);
    doc.rect(8, 8, width - 16, height - 16, 'S');

    doc.setLineWidth(0.6);
    doc.rect(11.5, 11.5, width - 23, height - 23, 'S');

    // Corner Ornaments
    const cornerSize = 7;
    doc.setFillColor(secR, secG, secB);
    // 4 Corner diamonds
    doc.triangle(11.5, 11.5, 11.5 + cornerSize, 11.5, 11.5, 11.5 + cornerSize, 'F');
    doc.triangle(width - 11.5, 11.5, width - 11.5 - cornerSize, 11.5, width - 11.5, 11.5 + cornerSize, 'F');
    doc.triangle(11.5, height - 11.5, 11.5 + cornerSize, height - 11.5, 11.5, height - 11.5 - cornerSize, 'F');
    doc.triangle(width - 11.5, height - 11.5, width - 11.5 - cornerSize, height - 11.5, width - 11.5, height - 11.5 - cornerSize, 'F');

    if (design.showRosetteMedal) {
      doc.setFillColor(secR, secG, secB);
      doc.circle(28, 28, 9, 'F');
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(0.6);
      doc.circle(28, 28, 7, 'S');
    }
  } else if (design.borderStyle === 'ORNATE_FRAME') {
    // Rich Royal Navy & Accent Ornate Frame
    doc.setDrawColor(prR, prG, prB);
    doc.setLineWidth(3);
    doc.rect(7, 7, width - 14, height - 14, 'S');

    doc.setDrawColor(secR, secG, secB);
    doc.setLineWidth(0.9);
    doc.rect(11, 11, width - 22, height - 22, 'S');

    // Corner rosettes
    if (design.showRosetteMedal) {
      doc.setFillColor(secR, secG, secB);
      doc.circle(25, 25, 8, 'F');
    }
  } else {
    // CLEAN_MINIMAL
    // Modern Top Accent Band
    doc.setFillColor(prR, prG, prB);
    doc.rect(0, 0, width, 5, 'F');
    doc.setFillColor(secR, secG, secB);
    doc.rect(0, 5, width, 1.2, 'F');

    // Subtle modern outer frame
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.rect(10, 10, width - 20, height - 20, 'S');
  }

  // 3. TITLE & SUBTITLE
  doc.setFont('times', 'bold');
  doc.setFontSize(31);
  doc.setTextColor(17, 24, 39);
  doc.text(design.mainTitle || 'CERTIFICADO', contentX, 36, { align: 'center' });

  // Subtitle
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(secR, secG, secB);
  doc.text(design.subtitle || 'DE RECONOCIMIENTO', contentX, 46, { align: 'center' });

  // Pre-name: Otorgado a
  doc.setFont('times', 'italic');
  doc.setFontSize(12);
  doc.setTextColor(75, 85, 99);
  doc.text(design.presentedToText || 'Otorgado a', contentX, 58, { align: 'center' });

  // 4. STUDENT NAME
  const fontChoice = design.fontFamily || 'GREAT_VIBES';
  if (fontChoice === 'MONTSERRAT') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(23);
  } else if (fontChoice === 'CINZEL' || fontChoice === 'PLAYFAIR') {
    doc.setFont('times', 'bold');
    doc.setFontSize(25);
  } else {
    doc.setFont('times', 'bolditalic');
    doc.setFontSize(26);
  }
  doc.setTextColor(17, 24, 39);
  doc.text(cert.studentName, contentX, 75, { align: 'center' });

  // Underline under student name
  const nameWidth = doc.getTextWidth(cert.studentName);
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.8);
  doc.line(contentX - (nameWidth / 2) - 4, 78, contentX + (nameWidth / 2) + 4, 78);

  // 5. BODY PARAGRAPHS
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(31, 41, 55);
  doc.text(design.completionText || 'Por haber completado satisfactoriamente la capacitación', contentX, 96, { align: 'center' });

  // Course Title line
  const modality = design.modalityText || 'en la modalidad virtual';
  const courseStr = `de ${cert.courseTitle} ${modality}`;
  doc.text(courseStr, contentX, 103, { align: 'center' });

  // Underline under course title
  doc.setFont('helvetica', 'bold');
  const courseSegmentWidth = doc.getTextWidth(cert.courseTitle);
  doc.setDrawColor(31, 41, 55);
  doc.setLineWidth(0.6);
  doc.line(contentX - (courseSegmentWidth / 2), 104.5, contentX + (courseSegmentWidth / 2), 104.5);

  // Duration line
  doc.setFont('helvetica', 'normal');
  const prefix = design.durationPrefix || 'con duración de';
  const durStr = `${prefix} ${cert.durationHours} horas`;
  doc.text(durStr, contentX, 111, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  const durSegmentWidth = doc.getTextWidth(`${cert.durationHours} horas`);
  doc.line(contentX - 4, 112.5, contentX + (durSegmentWidth / 2) + 12, 112.5);

  // Date in Warm Gold / Secondary color
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(secR, secG, secB);
  doc.text(cert.issueDate, contentX, 128, { align: 'center' });

  // 6. BOTTOM SIGNATURES & INSTITUTIONAL EMBLEM
  const sigY = 160;

  // Calculate signature positions depending on layout center
  const leftX = design.borderStyle === 'GEOMETRIC_SIDEBAR' ? 125 : 85;
  const centerX = contentX;
  const rightX = design.borderStyle === 'GEOMETRIC_SIDEBAR' ? 247 : 212;

  // Left Signature: Capacitador / Instructor
  // 1. Signature name in cursive/italic script above line
  const formattedInstructorSig = formatSignatureName(cert.instructorName);
  doc.setFont('times', 'italic');
  doc.setFontSize(15);
  doc.setTextColor(prR, prG, prB);
  doc.text(formattedInstructorSig, leftX, sigY - 2.5, { align: 'center' });

  // Signature line
  doc.setDrawColor(secR, secG, secB);
  doc.setLineWidth(0.75);
  doc.line(leftX - 22, sigY, leftX + 22, sigY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 24, 39);
  const instructorText = cert.instructorName.toUpperCase();
  doc.text(instructorText, leftX, sigY + 5.5, { align: 'center' });

  // Underline for instructor name
  const instW = doc.getTextWidth(instructorText);
  doc.setDrawColor(17, 24, 39);
  doc.setLineWidth(0.5);
  doc.line(leftX - (instW / 2), sigY + 6.5, leftX + (instW / 2), sigY + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);
  doc.text(instructorTitle, leftX, sigY + 11, { align: 'center' });

  // Center: Institution Branding
  const [instPart1, instPart2] = splitInstitutionBrandLines(design.institutionName);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(prR, prG, prB);
  doc.text(instPart1.toUpperCase(), centerX, sigY + 4, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setTextColor(secR, secG, secB);
  doc.text(instPart2.toUpperCase(), centerX, sigY + 8.5, { align: 'center' });

  // Right Signature: Gerente General / Dirección
  // 2. Signature name in cursive/italic script above line
  const formattedDirectorSig = formatSignatureName(directorName);
  doc.setFont('times', 'italic');
  doc.setFontSize(15);
  doc.setTextColor(prR, prG, prB);
  doc.text(formattedDirectorSig, rightX, sigY - 2.5, { align: 'center' });

  if (design.showSignatureCurve) {
    // Subtle authentic handwritten flourish
    doc.setDrawColor(prR, prG, prB);
    doc.setLineWidth(0.35);
    doc.line(rightX - 14, sigY - 1.5, rightX + 16, sigY - 1);
  }

  // Signature line
  doc.setDrawColor(secR, secG, secB);
  doc.setLineWidth(0.75);
  doc.line(rightX - 22, sigY, rightX + 22, sigY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(17, 24, 39);
  doc.text(directorName.toUpperCase(), rightX, sigY + 5.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(75, 85, 99);
  doc.text(directorTitle, rightX, sigY + 11, { align: 'center' });

  // 7. QR CODE / VERIFICATION BADGE (If enabled)
  if (design.showQrCode) {
    const qrX = width - 36;
    const qrY = height - 36;
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(qrX, qrY, 24, 24, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(prR, prG, prB);
    doc.text('VALIDACIÓN QR', qrX + 12, qrY + 8, { align: 'center' });

    doc.setFont('courier', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(71, 85, 105);
    doc.text(cert.certificateCode, qrX + 12, qrY + 15, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    doc.setTextColor(148, 163, 184);
    doc.text('VERIFICADO', qrX + 12, qrY + 20, { align: 'center' });
  }

  // 8. FOOTER NOTE (Subtle)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  const footerNote = design.validityFooterText || `Código de Autenticidad: ${cert.certificateCode} • Validez Curricular Honduras`;
  doc.text(footerNote, contentX, height - 10, { align: 'center' });

  // 9. Save file
  const sanitizedName = cert.studentName.replace(/\s+/g, '_');
  const sanitizedTitle = cert.courseTitle.substring(0, 20).replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Diploma_TalentUpAcademy_${sanitizedName}_${sanitizedTitle}_${cert.certificateCode}.pdf`);
}

