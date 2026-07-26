import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { PredictionInput, PredictionResult } from '@/lib/stressModel';

interface ReportData {
  userName: string;
  input: PredictionInput;
  result: PredictionResult;
  generatedAt: Date;
}

export function generateStressReport({ userName, input, result, generatedAt }: ReportData) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header bar
  doc.setFillColor(15, 23, 42); // dark navy
  doc.rect(0, 0, pageWidth, 40, 'F');

  doc.setTextColor(56, 189, 248); // cyan
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('NeuroStress', 14, 18);

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('AI-Powered Stress Prediction Report', 14, 26);

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8);
  doc.text(`Generated: ${generatedAt.toLocaleString()}`, 14, 34);
  doc.text(`Report ID: NSR-${Date.now().toString(36).toUpperCase()}`, pageWidth - 60, 34);

  // Patient info
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Patient Information', 14, 52);

  doc.setDrawColor(56, 189, 248);
  doc.setLineWidth(0.5);
  doc.line(14, 55, pageWidth - 14, 55);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(`Name: ${userName}`, 14, 63);
  doc.text(`Date of Assessment: ${generatedAt.toLocaleDateString()}`, 14, 70);

  // Stress Assessment Result
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Stress Assessment Results', 14, 84);
  doc.setDrawColor(56, 189, 248);
  doc.line(14, 87, pageWidth - 14, 87);

  // Result box
  const levelColor = result.prediction === 'Low' ? [34, 197, 94] : result.prediction === 'Medium' ? [234, 179, 8] : [239, 68, 68];
  doc.setFillColor(levelColor[0], levelColor[1], levelColor[2]);
  doc.roundedRect(14, 92, 50, 20, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`${result.prediction}`, 24, 104);

  doc.setTextColor(51, 65, 85);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Stress Percentage: ${result.stress_percentage}%`, 72, 98);
  doc.text(`ML Confidence: ${result.confidence_score}%`, 72, 105);
  doc.text(`Hidden Stress: ${result.hidden_stress ? 'Detected' : 'Not Detected'}`, 72, 112);

  // Input Parameters Table
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Input Parameters', 14, 128);
  doc.setDrawColor(56, 189, 248);
  doc.line(14, 131, pageWidth - 14, 131);

  autoTable(doc, {
    startY: 135,
    head: [['Parameter', 'Value', 'Unit']],
    body: [
      ['SDNN', String(input.sdnn), 'ms'],
      ['RMSSD', String(input.rmssd), 'ms'],
      ['Mean RR', String(input.mean_rr), 'ms'],
      ['Sleep Duration', String(input.sleep_hours), 'hours'],
      ['Caffeine Intake', String(input.caffeine_mg), 'mg'],
      ['Exercise', String(input.exercise_min), 'min'],
      ['Screen Time', String(input.screen_hours), 'hours'],
      ['Water Intake', String(input.water_liters), 'L'],
      ['Social Wellbeing', String(input.social_score), '/10'],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: [56, 189, 248], fontSize: 9 },
    bodyStyles: { textColor: [51, 65, 85], fontSize: 9 },
    alternateRowStyles: { fillColor: [241, 245, 249] },
    margin: { left: 14, right: 14 },
  });

  // Doctor Interpretation - new page
  doc.addPage();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 20, 'F');
  doc.setTextColor(56, 189, 248);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('NeuroStress — Clinical Report (continued)', 14, 13);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Doctor Interpretation', 14, 34);
  doc.setDrawColor(56, 189, 248);
  doc.line(14, 37, pageWidth - 14, 37);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);

  let y = 44;
  const clinicalSummary = result.prediction === 'Low'
    ? 'Patient presents with healthy autonomic nervous system function. HRV metrics and lifestyle indicators are within normal physiological ranges.'
    : result.prediction === 'Medium'
    ? 'Patient shows moderate stress markers. HRV analysis reveals borderline autonomic balance. Lifestyle modifications are recommended.'
    : 'Patient exhibits significant stress biomarkers. HRV analysis indicates sympathetic dominance with reduced parasympathetic activity.';

  const lines = doc.splitTextToSize(clinicalSummary, pageWidth - 28);
  doc.text(lines, 14, y);
  y += lines.length * 5 + 8;

  doc.text(doc.splitTextToSize(result.explanation, pageWidth - 28), 14, y);
  y += 15;

  if (result.hidden_stress) {
    doc.setTextColor(234, 179, 8);
    doc.setFont('helvetica', 'bold');
    doc.text('⚠ Hidden Stress Advisory', 14, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(doc.splitTextToSize(result.hidden_stress_message, pageWidth - 28), 14, y);
    y += 15;
  }

  // Recommendations
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Prescribed Recommendations', 14, y);
  y += 3;
  doc.setDrawColor(56, 189, 248);
  doc.line(14, y, pageWidth - 14, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);

  result.recommendations.forEach((rec, i) => {
    const recLines = doc.splitTextToSize(`${i + 1}. ${rec}`, pageWidth - 28);
    doc.text(recLines, 14, y);
    y += recLines.length * 5 + 3;
  });

  // Footer
  y += 10;
  doc.setDrawColor(200, 200, 200);
  doc.line(14, y, pageWidth - 14, y);
  y += 8;
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('This report is generated by NeuroStress AI and is intended for informational purposes only.', 14, y);
  doc.text('Consult a healthcare professional for medical advice.', 14, y + 5);

  doc.save(`NeuroStress_Report_${userName.replace(/\s+/g, '_')}_${generatedAt.toISOString().slice(0, 10)}.pdf`);
}
