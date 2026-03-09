import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Incident } from '../types';

export async function generateIncidentPdf(incident: Incident): Promise<Uint8Array> {
  const doc = new jsPDF();
  const inc = incident as Incident & { reporter_name?: string };

  doc.setFontSize(18);
  doc.text('Pharmanet Reportly - Incident Report', 14, 20);
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

  const rows: [string, string][] = [
    ['Incident ID', inc.incident_code || inc.id.slice(0, 8)],
    ['Date', inc.incident_date ? new Date(inc.incident_date).toLocaleString() : '-'],
    ['Status', inc.status],
    ['Level', inc.incident_level?.replace('_', ' ') || '-'],
    ['Medication', inc.medication_name || '-'],
    ['DIN', inc.din || '-'],
    ['Strength', inc.strength || '-'],
    ['Dosage Form', inc.dosage_form || '-'],
    ['Incident Type', inc.incident_type || '-'],
    ['Reported by', inc.reporter_name || '-'],
  ];

  autoTable(doc, {
    head: [['Field', 'Value']],
    body: rows,
    startY: 35,
    theme: 'grid',
  });

  let y = (doc as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 35;
  y += 10;

  doc.setFontSize(12);
  doc.text('Description', 14, y);
  y += 6;
  doc.setFontSize(10);
  const descLines = doc.splitTextToSize(inc.description || '-', 180);
  doc.text(descLines, 14, y);
  y += descLines.length * 5 + 8;

  if (inc.contributing_factors) {
    doc.setFontSize(12);
    doc.text('Contributing Factors', 14, y);
    y += 6;
    doc.setFontSize(10);
    const cfLines = doc.splitTextToSize(inc.contributing_factors, 180);
    doc.text(cfLines, 14, y);
    y += cfLines.length * 5 + 8;
  }

  if (inc.immediate_action) {
    doc.setFontSize(12);
    doc.text('Immediate Action Taken', 14, y);
    y += 6;
    doc.setFontSize(10);
    const iaLines = doc.splitTextToSize(inc.immediate_action, 180);
    doc.text(iaLines, 14, y);
    y += iaLines.length * 5 + 8;
  }

  if (inc.outcome) {
    doc.setFontSize(12);
    doc.text('Outcome', 14, y);
    y += 6;
    doc.setFontSize(10);
    const outLines = doc.splitTextToSize(inc.outcome, 180);
    doc.text(outLines, 14, y);
    y += outLines.length * 5 + 8;
  }

  if (inc.preventive_action) {
    doc.setFontSize(12);
    doc.text('Preventive Action', 14, y);
    y += 6;
    doc.setFontSize(10);
    doc.text(doc.splitTextToSize(inc.preventive_action, 180), 14, y);
  }

  const output = doc.output('arraybuffer');
  return new Uint8Array(output);
}
