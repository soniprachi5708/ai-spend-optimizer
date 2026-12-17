import mongoose, { Schema, Document } from 'mongoose';

export interface IReport extends Document {
  slug: string;
  workload: {
    currentModelId: string;
    monthlyRequests: number;
    avgInputTokens: number;
    avgOutputTokens: number;
    useCase: string;
    qualityRequirement: string;
    cacheablePromptRatio?: number;
    isBatchEligible?: boolean;
  };
  analysis: any;
  createdAt: Date;
}

const ReportSchema = new Schema<IReport>({
  slug: { type: String, required: true, unique: true, index: true },
  workload: { type: Object, required: true },
  analysis: { type: Object, required: true },
  createdAt: { type: Date, default: Date.now },
});

export interface ILead extends Document {
  email: string;
  company?: string;
  reportSlug: string;
  createdAt: Date;
}

const LeadSchema = new Schema<ILead>({
  email: { type: String, required: true },
  company: { type: String },
  reportSlug: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export const ReportModel = mongoose.model<IReport>('Report', ReportSchema);
export const LeadModel = mongoose.model<ILead>('Lead', LeadSchema);