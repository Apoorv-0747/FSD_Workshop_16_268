import mongoose from 'mongoose';

const payrollSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
      min: 2020,
      max: 2100,
    },
    payPeriod: {
      type: String, // e.g., "December 2026"
      required: true,
    },
    earnings: {
      basic: { type: Number, required: true, min: 0 },
      hra: { type: Number, default: 0, min: 0 },
      allowances: { type: Number, default: 0, min: 0 },
      bonus: { type: Number, default: 0, min: 0 },
    },
    deductions: {
      pf: { type: Number, default: 0, min: 0 },
      tax: { type: Number, default: 0, min: 0 },
      other: { type: Number, default: 0, min: 0 },
    },
    grossEarnings: {
      type: Number,
      required: true,
      min: 0,
    },
    totalDeductions: {
      type: Number,
      required: true,
      min: 0,
    },
    netPay: {
      type: Number,
      required: true,
      min: 0,
    },
    workingDays: {
      type: Number,
      default: 22,
      min: 0,
    },
    presentDays: {
      type: Number,
      default: 22,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Pending', 'Paid'],
      default: 'Pending',
    },
    paymentDate: {
      type: Date,
      default: null,
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

payrollSchema.index({ employee: 1, month: 1, year: 1 }, { unique: true });

const Payroll = mongoose.model('Payroll', payrollSchema);
export default Payroll;
