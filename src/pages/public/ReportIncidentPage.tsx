import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Image as ImageIcon,
  Info,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { computeFileSha256Preview, formatBytes } from '../../lib/api';
import { COMMON_PLATFORMS, INCIDENT_CATEGORIES } from '../../lib/mockData';
import type {
  AppPath,
  CaseReport,
  EvidenceFile,
  IncidentCategory,
  OngoingStatus,
  ReportFormData,
} from '../../types';

interface ReportIncidentPageProps {
  onSubmitReport: (formData: ReportFormData, evidenceFiles: File[]) => Promise<CaseReport>;
  onNavigate: (path: AppPath) => void;
  onTrackSubmitted: (reference: string, verificationCode: string) => void;
}

const STEPS = [
  { num: 1, label: 'Incident Details' },
  { num: 2, label: 'Evidence' },
  { num: 3, label: 'Additional Info' },
  { num: 4, label: 'Review' },
  { num: 5, label: 'Confirmation' },
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_FILES = 5;
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'application/pdf'];

export function ReportIncidentPage({
  onSubmitReport,
  onNavigate,
  onTrackSubmitted,
}: ReportIncidentPageProps) {
  const [step, setStep] = useState<number>(1);
  const [formData, setFormData] = useState<ReportFormData>({
    category: '',
    platform: '',
    incidentDate: new Date().toISOString().slice(0, 10),
    incidentTime: '',
    description: '',
    isOngoing: 'unsure',
    evidence: [],
    reporterNameOrAlias: '',
    preferredContactMethod: 'secure-reference',
    contactEmail: '',
    involvedHandle: '',
    immediateSafetyNeeds: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string>('');
  const [uploadProgressMap, setUploadProgressMap] = useState<Record<string, number>>({});
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionError, setSubmissionError] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<Array<{ id: string; file: File }>>([]);
  const [submittedCase, setSubmittedCase] = useState<CaseReport | null>(null);
  const [copiedReferenceNumber, setCopiedReferenceNumber] = useState<boolean>(false);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const validateStep1 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!formData.category) {
      nextErrors.category = 'Please select the category that best describes this incident.';
    }
    if (!formData.platform.trim()) {
      nextErrors.platform = 'Please specify the platform, app, or website involved.';
    }
    if (!formData.incidentDate) {
      nextErrors.incidentDate = 'Please provide the date or approximate date of the incident.';
    }
    if (!formData.description.trim() || formData.description.trim().length < 20) {
      nextErrors.description =
        'Please share a brief description of at least 20 characters so the context is clear.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep3 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (formData.preferredContactMethod === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.contactEmail.trim())) {
        nextErrors.contactEmail =
          'Please enter a valid email address or choose reference-only tracking.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 3 && !validateStep3()) return;
    setErrors({});
    setStep((prev) => Math.min(5, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    setStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const simulateProgress = (fileId: string) => {
    let progress = 25;
    setUploadProgressMap((prev) => ({ ...prev, [fileId]: progress }));
    const timer = window.setInterval(() => {
      progress += 25;
      setUploadProgressMap((prev) => ({
        ...prev,
        [fileId]: Math.min(100, progress),
      }));
      if (progress >= 100) {
        window.clearInterval(timer);
      }
    }, 90);
  };

  const processSelectedFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError('');

    const existingCount = formData.evidence.length;
    if (existingCount + fileList.length > MAX_FILES) {
      setUploadError(`You can attach up to ${MAX_FILES} files per submission.`);
      return;
    }

    const acceptedFiles: EvidenceFile[] = [];
    const acceptedUploads: Array<{ id: string; file: File }> = [];

    for (const file of Array.from(fileList)) {
      const extValid = /\.(png|jpe?g|pdf)$/i.test(file.name);
      if (!ALLOWED_MIME_TYPES.includes(file.type) && !extValid) {
        setUploadError(
          `"${file.name}" is not a supported format. Please upload PNG, JPG/JPEG, or PDF files.`
        );
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setUploadError(
          `"${file.name}" exceeds the 10 MB per-file limit (${formatBytes(file.size)}).`
        );
        continue;
      }

      const id = `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const sha256Preview = await computeFileSha256Preview(file);
      const previewUrl =
        file.type.startsWith('image/') || /\.(png|jpe?g)$/i.test(file.name)
          ? URL.createObjectURL(file)
          : undefined;

      acceptedFiles.push({
        id,
        name: file.name,
        sizeBytes: file.size,
        mimeType:
          file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png'),
        uploadedAt: new Date().toISOString(),
        sha256Preview,
        previewUrl,
      });
      acceptedUploads.push({ id, file });

      simulateProgress(id);
    }

    if (acceptedFiles.length > 0) {
      setSelectedFiles((previous) => [...previous, ...acceptedUploads]);
      setFormData((prev) => ({
        ...prev,
        evidence: [...prev.evidence, ...acceptedFiles],
      }));
    }
  };

  const removeEvidence = (id: string) => {
    setSelectedFiles((previous) => previous.filter((item) => item.id !== id));
    setFormData((prev) => ({
      ...prev,
      evidence: prev.evidence.filter((item) => {
        if (item.id === id && item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
        return item.id !== id;
      }),
    }));
  };

  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    setSubmissionError('');
    try {
      const created = await onSubmitReport(
        formData,
        selectedFiles.map((item) => item.file)
      );
      setSubmittedCase(created);
      setStep(5);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setSubmissionError(
        error instanceof Error ? error.message : 'Unable to submit the report. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyReferenceNumber = async () => {
    if (!submittedCase) return;
    try {
      await navigator.clipboard.writeText(submittedCase.reference);
      setCopiedReferenceNumber(true);
      window.setTimeout(() => setCopiedReferenceNumber(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const copyReferencePair = async () => {
    if (!submittedCase) return;
    const text = `Reference: ${submittedCase.reference} | Verification Code: ${submittedCase.verificationCode}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[#E5E9F0]">
        <p className="text-xs font-semibold text-[#174EA6]">Guided Incident Documentation</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#172033] mt-1">
          Report an Incident
        </h1>
        <p className="mt-1.5 text-sm text-[#667085] leading-relaxed">
          Take your time. Each stage guides you through documenting what happened clearly and
          reviewing every detail before generating a report reference.
        </p>
      </div>

      {/* Stepper */}
      <nav aria-label="Reporting progress">
        <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {STEPS.map((s) => {
            const isCompleted = step > s.num;
            const isCurrent = step === s.num;
            return (
              <li
                key={s.num}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-xs font-medium transition-all duration-200 ${
                  isCurrent
                    ? 'bg-[#0B1F45] text-white border-[#0B1F45] shadow-[0_2px_8px_rgba(11,31,69,0.12)]'
                    : isCompleted
                    ? 'bg-[#EDF7F2] text-[#0B1F45] border-[#16865B]/30'
                    : 'bg-[#F5F7FA] text-[#667085] border-[#E5E9F0]'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-semibold tabular-nums shrink-0 ${
                    isCurrent
                      ? 'bg-[#F5B800] text-[#0B1F45]'
                      : isCompleted
                      ? 'bg-[#16865B] text-white'
                      : 'bg-white text-[#667085] border border-[#E5E9F0]'
                  }`}
                >
                  {isCompleted ? <Check className="w-3 h-3" aria-hidden="true" /> : s.num}
                </span>
                <span className="truncate">{s.label}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main Card Surface */}
      <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 sm:p-8 shadow-[0_1px_3px_rgba(11,31,69,0.04)]">
        {submissionError && (
          <div role="alert" className="mb-5 text-sm text-[#D64545]">
            {submissionError}
          </div>
        )}
        {/* STEP 1 */}
        {step === 1 && (
          <div key="step-1" className="space-y-6 animate-section-enter">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#172033]">
                1. Incident Details
              </h2>
              <p className="text-xs text-[#667085] mt-1">
                Describe what happened and where it occurred. Fields marked with * are required.
              </p>
            </div>

            <FormField
              id="incident-category"
              label="Incident category"
              required
              error={errors.category}
            >
              <select
                id="incident-category"
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value as IncidentCategory })
                }
                className="form-control w-full h-10 px-3 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
              >
                <option value="">Select a category…</option>
                {INCIDENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="incident-platform"
              label="Platform or website involved"
              required
              helperText="Choose a common platform or type the website, app, or messaging service."
              error={errors.platform}
            >
              <div className="space-y-2.5">
                <input
                  id="incident-platform"
                  type="text"
                  value={formData.platform}
                  onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                  placeholder="e.g., Instagram, Discord, WhatsApp, or website URL"
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033] placeholder:text-[#667085]/70"
                />
                <div className="flex flex-wrap gap-1.5">
                  {COMMON_PLATFORMS.map((plat) => (
                    <button
                      key={plat}
                      type="button"
                      onClick={() => setFormData({ ...formData, platform: plat })}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors duration-150 cursor-pointer ${
                        formData.platform === plat
                          ? 'bg-[#174EA6] text-white border-[#174EA6]'
                          : 'bg-[#F5F7FA] text-[#172033] border-[#E5E9F0] hover:border-[#174EA6]/50'
                      }`}
                    >
                      {plat}
                    </button>
                  ))}
                </div>
              </div>
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <FormField
                id="incident-date"
                label="Date of incident"
                required
                error={errors.incidentDate}
              >
                <input
                  id="incident-date"
                  type="date"
                  value={formData.incidentDate}
                  onChange={(e) => setFormData({ ...formData, incidentDate: e.target.value })}
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                />
              </FormField>

              <FormField
                id="incident-time"
                label="Approximate time"
                optionalTag
                helperText="Leave blank if exact time is unknown or ongoing across days."
              >
                <input
                  id="incident-time"
                  type="time"
                  value={formData.incidentTime}
                  onChange={(e) => setFormData({ ...formData, incidentTime: e.target.value })}
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                />
              </FormField>
            </div>

            <FormField
              id="incident-description"
              label="Incident description"
              required
              helperText="Share what happened in your own words. Do not include account passwords or payment numbers."
              error={errors.description}
            >
              <textarea
                id="incident-description"
                rows={5}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the incident clearly and calmly…"
                className="form-control w-full p-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033] placeholder:text-[#667085]/70 leading-relaxed"
              />
              <div className="text-right text-xs text-[#667085] tabular-nums">
                {formData.description.length} characters
              </div>
            </FormField>

            <fieldset className="space-y-2.5">
              <legend className="text-sm font-medium text-[#172033]">
                Is this incident still ongoing?
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { value: 'yes', label: 'Yes, it is ongoing' },
                    { value: 'no', label: 'No, it has stopped' },
                    { value: 'unsure', label: 'I am not sure' },
                  ] as { value: OngoingStatus; label: string }[]
                ).map((opt) => {
                  const checked = formData.isOngoing === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#EEF4FD] border-[#174EA6] text-[#0B1F45]'
                          : 'bg-[#F5F7FA] border-[#E5E9F0] text-[#172033] hover:border-[#D0D7E2]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="isOngoing"
                        value={opt.value}
                        checked={checked}
                        onChange={() => setFormData({ ...formData, isOngoing: opt.value })}
                        className="accent-[#174EA6]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div key="step-2" className="space-y-6 animate-section-enter">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#172033]">
                2. Evidence Submission
              </h2>
              <p className="text-xs text-[#667085] mt-1">
                Attach screenshots, message captures, or PDF documents if available. Uploaded files
                are stored privately and are not exposed through public URLs.
              </p>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void processSelectedFiles(e.dataTransfer.files);
              }}
              className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                isDragging
                  ? 'border-[#174EA6] bg-[#EEF4FD]/60'
                  : 'border-[#E5E9F0] bg-[#F5F7FA] hover:border-[#174EA6]/50'
              }`}
            >
              <div className="mx-auto w-11 h-11 rounded-xl bg-white border border-[#E5E9F0] flex items-center justify-center text-[#174EA6] mb-3">
                <UploadCloud className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="font-display text-sm font-semibold text-[#172033]">
                Drag and drop evidence files here
              </p>
              <p className="text-xs text-[#667085] mt-1">
                PNG, JPG/JPEG, PDF · Maximum 10 MB per file · Up to 5 files
              </p>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
                className="sr-only"
                onChange={(e) => {
                  void processSelectedFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Button variant="blue" size="sm" onClick={() => fileInputRef.current?.click()}>
                  Select Files from Device
                </Button>
              </div>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="animate-feedback-in flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FDF0F0] border border-[#D64545]/35 text-xs text-[#172033]"
              >
                <AlertCircle className="w-4 h-4 text-[#D64545] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{uploadError}</span>
              </div>
            )}

            {formData.evidence.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-[#172033]">
                  Attached Files ({formData.evidence.length}/{MAX_FILES})
                </h3>

                <ul className="space-y-2.5">
                  {formData.evidence.map((file) => {
                    const pct = uploadProgressMap[file.id] ?? 100;
                    const isPdf = file.mimeType === 'application/pdf';
                    return (
                      <li
                        key={file.id}
                        className="p-3.5 rounded-xl border border-[#E5E9F0] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {file.previewUrl ? (
                            <img
                              src={file.previewUrl}
                              alt={`Preview of ${file.name}`}
                              className="w-10 h-10 rounded-lg object-cover border border-[#E5E9F0] shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-[#F5F7FA] border border-[#E5E9F0] flex items-center justify-center text-[#174EA6] shrink-0">
                              {isPdf ? (
                                <FileText className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <ImageIcon className="w-4 h-4" aria-hidden="true" />
                              )}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-[#172033] truncate">
                                {file.name}
                              </p>
                              {file.isMockPlaceholder && (
                                <span className="text-[11px] font-medium text-[#174EA6] shrink-0">
                                  · Sample
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#667085] mt-0.5">
                              <span className="tabular-nums">{formatBytes(file.sizeBytes)}</span>
                              <span className="font-mono text-[11px] truncate">
                                SHA-256: {file.sha256Preview}
                              </span>
                            </div>

                            {pct < 100 ? (
                              <div className="mt-2 h-1.5 w-full max-w-xs bg-[#F5F7FA] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#174EA6] transition-all duration-150"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            ) : (
                              <p className="text-xs font-medium text-[#16865B] mt-1 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Ready for submission</span>
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeEvidence(file.id)}
                          aria-label={`Remove ${file.name}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E9F0] text-xs font-medium text-[#172033] hover:bg-[#FDF0F0] hover:border-[#D64545]/45 transition-colors self-start sm:self-center shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div key="step-3" className="space-y-6 animate-section-enter">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#172033]">
                3. Additional Information
              </h2>
              <p className="text-xs text-[#667085] mt-1">
                All fields below are optional. Share only the details you feel comfortable
                providing.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <FormField
                id="involved-handle"
                label="Account handle or URL involved"
                optionalTag
                helperText="Helps identify impersonation or offending accounts if known."
              >
                <input
                  id="involved-handle"
                  type="text"
                  value={formData.involvedHandle}
                  onChange={(e) => setFormData({ ...formData, involvedHandle: e.target.value })}
                  placeholder="e.g., @account_handle"
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                />
              </FormField>

              <FormField
                id="reporter-alias"
                label="Your name or preferred pseudonym"
                optionalTag
                helperText="Leave blank if you prefer not to include a name."
              >
                <input
                  id="reporter-alias"
                  type="text"
                  value={formData.reporterNameOrAlias}
                  onChange={(e) =>
                    setFormData({ ...formData, reporterNameOrAlias: e.target.value })
                  }
                  placeholder="Optional name or alias"
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                />
              </FormField>
            </div>

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-[#172033]">
                How would you prefer to check updates?
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    formData.preferredContactMethod === 'secure-reference'
                      ? 'bg-[#EEF4FD] border-[#174EA6]'
                      : 'bg-[#F5F7FA] border-[#E5E9F0]'
                  }`}
                >
                  <input
                    type="radio"
                    name="contactMethod"
                    value="secure-reference"
                    checked={formData.preferredContactMethod === 'secure-reference'}
                    onChange={() =>
                      setFormData({ ...formData, preferredContactMethod: 'secure-reference' })
                    }
                    className="mt-1 accent-[#174EA6]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#172033]">
                      Reference &amp; Verification Code only
                    </p>
                    <p className="text-xs text-[#667085] mt-0.5">
                      No email required. Check status directly on Track a Report.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    formData.preferredContactMethod === 'email'
                      ? 'bg-[#EEF4FD] border-[#174EA6]'
                      : 'bg-[#F5F7FA] border-[#E5E9F0]'
                  }`}
                >
                  <input
                    type="radio"
                    name="contactMethod"
                    value="email"
                    checked={formData.preferredContactMethod === 'email'}
                    onChange={() => setFormData({ ...formData, preferredContactMethod: 'email' })}
                    className="mt-1 accent-[#174EA6]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#172033]">Include an email address</p>
                    <p className="text-xs text-[#667085] mt-0.5">
                      Used in connected deployments when follow-up guidance is requested.
                    </p>
                  </div>
                </label>
              </div>
            </fieldset>

            {formData.preferredContactMethod === 'email' && (
              <FormField
                id="contact-email"
                label="Contact email address"
                required
                error={errors.contactEmail}
                helperText="Your email address will be recorded as your preferred contact method. You can check report updates using your reference number and verification code."
              >
                <input
                  id="contact-email"
                  type="email"
                  value={formData.contactEmail}
                  onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                  placeholder="name@example.com"
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                />
              </FormField>
            )}

            <FormField
              id="safety-needs"
              label="Safety guidance or support preferences"
              optionalTag
              helperText="Let us know if you would like platform takedown steps or privacy checklists prioritised."
            >
              <textarea
                id="safety-needs"
                rows={3}
                value={formData.immediateSafetyNeeds}
                onChange={(e) =>
                  setFormData({ ...formData, immediateSafetyNeeds: e.target.value })
                }
                placeholder="Optional notes on the type of guidance you need…"
                className="form-control w-full p-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
              />
            </FormField>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div key="step-4" className="space-y-6 animate-section-enter">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#172033]">
                4. Review Your Report
              </h2>
              <p className="text-xs text-[#667085] mt-1">
                Review the details below. You can jump back to edit any section before submitting.
              </p>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-[#EEF4FD] border border-[#2873C8]/25 text-xs text-[#172033]">
              <Info className="w-4 h-4 text-[#2873C8] mt-0.5 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed">
                Submitting securely stores this report and its attachments. Your reference and
                verification code are shown once; keep them somewhere private.
              </p>
            </div>

            <div className="divide-y divide-[#E5E9F0] border border-[#E5E9F0] rounded-xl overflow-hidden">
              <div className="p-5 bg-[#F5F7FA]/70">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="font-display text-sm font-semibold text-[#172033]">
                    Incident Details
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-medium text-[#174EA6] hover:underline cursor-pointer"
                  >
                    Edit Details
                  </button>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#667085]">Category</dt>
                    <dd className="font-medium text-[#172033]">{formData.category}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#667085]">Platform / Website</dt>
                    <dd className="font-medium text-[#172033]">{formData.platform}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#667085]">Date &amp; Approximate Time</dt>
                    <dd className="font-medium text-[#172033] tabular-nums">
                      {formData.incidentDate}
                      {formData.incidentTime ? ` at ${formData.incidentTime}` : ' (Time unspecified)'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#667085]">Ongoing Status</dt>
                    <dd className="font-medium text-[#172033] capitalize">{formData.isOngoing}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#667085]">Description</dt>
                    <dd className="text-[#172033] mt-0.5 leading-relaxed whitespace-pre-wrap">
                      {formData.description}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="p-5 bg-white">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="font-display text-sm font-semibold text-[#172033]">
                    Supporting Evidence ({formData.evidence.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="text-xs font-medium text-[#174EA6] hover:underline cursor-pointer"
                  >
                    Edit Evidence
                  </button>
                </div>
                {formData.evidence.length === 0 ? (
                  <p className="text-sm text-[#667085]">No files attached.</p>
                ) : (
                  <ul className="space-y-1.5 text-sm">
                    {formData.evidence.map((ev) => (
                      <li key={ev.id} className="flex items-center justify-between gap-3 py-1">
                        <span className="truncate font-medium text-[#172033]">{ev.name}</span>
                        <span className="text-xs text-[#667085] tabular-nums shrink-0">
                          {formatBytes(ev.sizeBytes)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-5 bg-[#F5F7FA]/70">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="font-display text-sm font-semibold text-[#172033]">
                    Additional Information
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="text-xs font-medium text-[#174EA6] hover:underline cursor-pointer"
                  >
                    Edit Info
                  </button>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-[#667085]">Involved Handle</dt>
                    <dd className="font-medium text-[#172033]">
                      {formData.involvedHandle || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#667085]">Follow-up Preference</dt>
                    <dd className="font-medium text-[#172033]">
                      {formData.preferredContactMethod === 'email'
                        ? `Email (${formData.contactEmail})`
                        : 'Reference & Verification Code only'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5 */}
        {step === 5 && submittedCase && (
          <div key="step-5" className="py-2 space-y-6 animate-section-enter">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#EDF7F2] border border-[#16865B]/25 text-[#16865B] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-[#172033]">
                  Report Submitted
                </h2>
                <p className="text-sm text-[#667085] mt-1 leading-relaxed">
                  Your report has been received. Save both values below to track it or access its
                  attached evidence later.
                </p>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-[#0B1F45] text-white grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
              <div>
                <p className="text-xs text-white/70">Report Reference</p>
                <div className="flex items-center justify-between gap-3 mt-1">
                  <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-[#F5B800]">
                    {submittedCase.reference}
                  </p>
                  <button
                    type="button"
                    onClick={copyReferenceNumber}
                    aria-label="Copy report reference number"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer shrink-0"
                  >
                    {copiedReferenceNumber ? (
                      <Check className="w-3.5 h-3.5 text-[#F5B800]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedReferenceNumber ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
              <div className="sm:border-l sm:border-white/15 sm:pl-6">
                <p className="text-xs text-white/70">Verification Code</p>
                <div className="flex items-center justify-between gap-3 mt-1">
                  <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-white">
                    {submittedCase.verificationCode}
                  </p>
                  <button
                    type="button"
                    onClick={copyReferencePair}
                    aria-label="Copy reference and verification code"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer shrink-0"
                  >
                    {copiedRef ? (
                      <Check className="w-3.5 h-3.5 text-[#F5B800]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>

            {submittedCase.evidenceUploadWarnings &&
              submittedCase.evidenceUploadWarnings.length > 0 && (
                <div role="alert" className="p-4 rounded-xl bg-[#FFF4E8] border border-[#FF9F45]/40 text-xs text-[#172033]">
                  Some evidence files could not be uploaded. Your report is saved; keep the
                  reference and verification code above, then attach those files later.
                  <ul className="mt-2 list-disc pl-5">
                    {submittedCase.evidenceUploadWarnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}

            <div className="p-5 rounded-xl bg-[#F5F7FA] border border-[#E5E9F0] space-y-2 text-sm">
              <h3 className="font-display font-semibold text-[#172033]">What happens next?</h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#667085] list-disc pl-5">
                <li>
                  A case officer will triage the submission and verify file integrity digests.
                </li>
                <li>
                  Use both your reference number and verification code on Track a Report to check
                  milestones or add clarification.
                </li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <Button
                variant="primary"
                onClick={() =>
                  onTrackSubmitted(submittedCase.reference, submittedCase.verificationCode)
                }
              >
                <span>Track This Report</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button variant="secondary" onClick={() => onNavigate('/resources')}>
                <span>Browse Safety Resources</span>
              </Button>
              <Button variant="ghost" onClick={() => onNavigate('/dashboard')}>
                <span>Open My Dashboard</span>
              </Button>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        {step < 5 && (
          <div className="mt-8 pt-6 border-t border-[#E5E9F0] flex items-center justify-between gap-4">
            {step > 1 ? (
              <Button variant="secondary" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Previous Step</span>
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => onNavigate('/')}>
                <span>Cancel</span>
              </Button>
            )}

            {step < 4 ? (
              <Button variant="primary" onClick={handleNext}>
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button variant="primary" onClick={handleConfirmSubmit} disabled={isSubmitting}>
                <span>{isSubmitting ? 'Submitting…' : 'Submit Report'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
