import PDFDocument from 'pdfkit';

const formatCurrency = (num) =>
  `INR ${Number(num || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Streams a polished PDF salary slip directly to the Express response.
 */
export const streamPayslipPDF = (res, payroll) => {
  const emp = payroll.employee || {};
  const deptName = emp.department?.name || 'General';
  const doc = new PDFDocument({ margin: 48, size: 'A4' });

  const safeId = (emp.employeeId || 'EMP').replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `SalarySlip_${safeId}_${payroll.month}_${payroll.year}.pdf`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  doc.pipe(res);

  // Header Banner
  doc.rect(0, 0, doc.page.width, 96).fill('#1e3a5f');
  doc.fillColor('#ffffff').fontSize(22).font('Helvetica-Bold').text('HRMS Workspace', 48, 28);
  doc.fontSize(11).font('Helvetica').fillColor('#cbd5e1').text('Human Resource Management System — Official Salary Slip', 48, 56);
  doc.fillColor('#ffffff').fontSize(13).font('Helvetica-Bold').text(payroll.payPeriod, 380, 38, { align: 'right', width: 165 });

  // Status badge
  const statusColor = payroll.status === 'Paid' ? '#059669' : '#d97706';
  doc.fillColor(statusColor).fontSize(10).font('Helvetica-Bold').text(`STATUS: ${payroll.status.toUpperCase()}`, 380, 58, {
    align: 'right',
    width: 165,
  });

  // Reset color
  doc.fillColor('#0f172a');

  // Employee Details Box
  let y = 122;
  doc.roundedRect(48, y, 499, 108, 6).fillAndStroke('#f8fafc', '#cbd5e1');
  doc.fillColor('#334155').fontSize(10).font('Helvetica-Bold').text('EMPLOYEE INFORMATION', 64, y + 14);
  doc.moveTo(64, y + 29).lineTo(531, y + 29).stroke('#e2e8f0');

  const leftPairs = [
    ['Employee Name', emp.name || '-'],
    ['Employee ID', emp.employeeId || '-'],
    ['Department', deptName],
    ['Designation', emp.designation || '-'],
  ];
  const rightPairs = [
    ['Email', emp.email || '-'],
    ['Pay Period', payroll.payPeriod],
    ['Working / Present Days', `${payroll.presentDays ?? 22} / ${payroll.workingDays ?? 22}`],
    ['Payment Date', payroll.paymentDate ? new Date(payroll.paymentDate).toLocaleDateString('en-IN') : 'Pending'],
  ];

  doc.fontSize(9.5);
  leftPairs.forEach(([label, value], i) => {
    const ry = y + 40 + i * 16;
    doc.font('Helvetica').fillColor('#64748b').text(`${label}:`, 64, ry, { width: 95 });
    doc.font('Helvetica-Bold').fillColor('#0f172a').text(String(value), 160, ry, { width: 135 });
  });
  rightPairs.forEach(([label, value], i) => {
    const ry = y + 40 + i * 16;
    doc.font('Helvetica').fillColor('#64748b').text(`${label}:`, 310, ry, { width: 115 });
    doc.font('Helvetica-Bold').fillColor('#0f172a').text(String(value), 422, ry, { width: 115 });
  });

  // Earnings & Deductions Table
  y = 258;
  const colW = 242;

  // Earnings header
  doc.rect(48, y, colW, 28).fill('#0f172a');
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10).text('EARNINGS', 60, y + 9);
  doc.text('AMOUNT', 200, y + 9, { width: 78, align: 'right' });

  // Deductions header
  doc.rect(305, y, colW, 28).fill('#0f172a');
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10).text('DEDUCTIONS', 317, y + 9);
  doc.text('AMOUNT', 457, y + 9, { width: 78, align: 'right' });

  const earningsRows = [
    ['Basic Salary', payroll.earnings?.basic || 0],
    ['House Rent Allowance (HRA)', payroll.earnings?.hra || 0],
    ['Other Allowances', payroll.earnings?.allowances || 0],
    ['Bonus / Incentives', payroll.earnings?.bonus || 0],
  ];
  const deductionRows = [
    ['Provident Fund (PF)', payroll.deductions?.pf || 0],
    ['Income Tax / TDS', payroll.deductions?.tax || 0],
    ['Other Deductions', payroll.deductions?.other || 0],
    ['', null],
  ];

  y += 28;
  earningsRows.forEach(([label, amount], idx) => {
    const rowY = y + idx * 28;
    const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
    doc.rect(48, rowY, colW, 28).fillAndStroke(bg, '#e2e8f0');
    doc.fillColor('#334155').font('Helvetica').fontSize(9.5).text(label, 60, rowY + 9);
    doc.fillColor('#0f172a').font('Helvetica-Bold').text(formatCurrency(amount), 185, rowY + 9, { width: 93, align: 'right' });

    const [dLabel, dAmount] = deductionRows[idx];
    doc.rect(305, rowY, colW, 28).fillAndStroke(bg, '#e2e8f0');
    if (dLabel) {
      doc.fillColor('#334155').font('Helvetica').text(dLabel, 317, rowY + 9);
      doc.fillColor('#0f172a').font('Helvetica-Bold').text(formatCurrency(dAmount), 442, rowY + 9, { width: 93, align: 'right' });
    }
  });

  // Totals row
  y += earningsRows.length * 28;
  doc.rect(48, y, colW, 30).fillAndStroke('#e2e8f0', '#cbd5e1');
  doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(10).text('Gross Earnings', 60, y + 9);
  doc.text(formatCurrency(payroll.grossEarnings), 185, y + 9, { width: 93, align: 'right' });

  doc.rect(305, y, colW, 30).fillAndStroke('#e2e8f0', '#cbd5e1');
  doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(10).text('Total Deductions', 317, y + 9);
  doc.text(formatCurrency(payroll.totalDeductions), 442, y + 9, { width: 93, align: 'right' });

  // Net Pay Banner
  y += 54;
  doc.roundedRect(48, y, 499, 54, 6).fill('#1e3a5f');
  doc.fillColor('#cbd5e1').font('Helvetica').fontSize(10).text('NET PAYABLE SALARY (TAKE HOME)', 66, y + 12);
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(20).text(formatCurrency(payroll.netPay), 66, y + 26);

  if (payroll.notes) {
    y += 72;
    doc.fillColor('#475569').font('Helvetica-Bold').fontSize(9.5).text('Notes:', 48, y);
    doc.font('Helvetica').text(payroll.notes, 48, y + 14, { width: 499 });
  }

  // Footer
  doc.fontSize(8.5).fillColor('#94a3b8').font('Helvetica').text(
    'This is a computer-generated salary slip produced by HRMS Workspace and does not require a physical signature.',
    48,
    doc.page.height - 64,
    { align: 'center', width: 499 }
  );

  doc.end();
};
