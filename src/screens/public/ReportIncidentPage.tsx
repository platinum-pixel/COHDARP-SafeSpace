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
import { API_CONFIG, computeFileSha256Preview, formatBytes } from '../../lib/api';
import { COMMON_PLATFORMS, INCIDENT_CATEGORIES } from '../../lib/mockData';
import type {
  AppRoute,
  CaseReport,
  EvidenceFile,
  IncidentCategory,
  OngoingStatus,
  ReportFormData,
} from '../../types';

interface ReportIncidentPageProps {
  onSubmitReport: (formData: ReportFormData, evidenceFiles?: File[]) => Promise<CaseReport>;
  onNavigate: (route: AppRoute) => void;
  onTrackSubmitted: (reference: string, verificationCode: string) => void;
}

const STEPS = [
  { num: 1, label: 'Incident Details' },
  { num: 2, label: 'Evidence' },
  { num: 3, label: 'Additional Info' },
  { num: 4, label: 'Review' },
  { num: 5, label: 'Confirmation' },
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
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
  const [selectedEvidenceFiles, setSelectedEvidenceFiles] = useState<Record<string, File>>({});
  const [uploadProgressMap, setUploadProgressMap] = useState<Record<string, number>>({});
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedCase, setSubmittedCase] = useState<CaseReport | null>(null);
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
        nextErrors.contactEmail = 'Please enter a valid email address or choose reference-only tracking.';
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
      setUploadError(
        `You can attach up to ${MAX_FILES} files per submission in this prototype.`
      );
      return;
    }

    const acceptedFiles: EvidenceFile[] = [];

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
        mimeType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png'),
        uploadedAt: new Date().toISOString(),
        sha256Preview,
        previewUrl,
      });

      setSelectedEvidenceFiles((prev) => ({ ...prev, [id]: file }));
      if (API_CONFIG.USE_MOCK_BACKEND) simulateProgress(id);
    }

    if (acceptedFiles.length > 0) {
      setFormData((prev) => ({
        ...prev,
        evidence: [...prev.evidence, ...acceptedFiles],
      }));
    }
  };

  const addSampleEvidencePlaceholder = () => {
    if (formData.evidence.length >= MAX_FILES) {
      setUploadError(`Maximum of ${MAX_FILES} attachments reached.`);
      return;
    }
    const id = `ev-demo-${Date.now()}`;
    const sampleFile: EvidenceFile = {
      id,
      name: `sample_screenshot_capture_${formData.evidence.length + 1}.png`,
      sizeBytes: 742800,
      mimeType: 'image/png',
      uploadedAt: new Date().toISOString(),
      sha256Preview: 'a4c91e07b2d4...99f1c320',
      isMockPlaceholder: true,
    };
    setUploadError('');
    setFormData((prev) => ({
      ...prev,
      evidence: [...prev.evidence, sampleFile],
    }));
    simulateProgress(id);
  };

  const removeEvidence = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      evidence: prev.evidence.filter((item) => {
        if (item.id === id && item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
        return item.id !== id;
      }),
    }));
    setSelectedEvidenceFiles((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError('');
    try {
      const evidenceFiles = formData.evidence.flatMap((evidence) => {
        const file = selectedEvidenceFiles[evidence.id];
        return file ? [file] : [];
      });
      const created = await onSubmitReport(formData, evidenceFiles);
      setSubmittedCase(created);
      setStep(5);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to submit the report. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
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
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)] py-10 sm:py-14">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-8">
          <p className="text-xs font-semibold text-[#158A7E]">Guided Incident Documentation</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A2A4A] mt-1">
            Report an Online Abuse Incident
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#667085] leading-relaxed">
            Take your time. Each stage lets you document what happened clearly and review every
            detail before {API_CONFIG.USE_MOCK_BACKEND ? 'generating a sample report reference' : 'submitting your report'}.
          </p>
        </div>

        {/* Multi-step Progress Indicator */}
        <nav aria-label="Reporting progress" className="mb-8">
          <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {STEPS.map((s) => {
              const isCompleted = step > s.num;
              const isCurrent = step === s.num;
              return (
                <li
                  key={s.num}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-[#1A2A4A] text-white border-[#1A2A4A]'
                      : isCompleted
                      ? 'bg-[#E6F8F6] text-[#1A2A4A] border-[#2EC4B6]/50'
                      : 'bg-white text-[#667085] border-[#D9DEE5]'
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] tabular-nums shrink-0 ${
                      isCurrent
                        ? 'bg-[#2EC4B6] text-[#1A2A4A]'
                        : isCompleted
                        ? 'bg-[#2EC4B6] text-[#1A2A4A]'
                        : 'bg-[#F7F8FA] text-[#667085] border border-[#D9DEE5]'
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

        {/* Main Form Surface */}
        <div className="bg-white rounded-2xl border border-[#D9DEE5] p-6 sm:p-8 shadow-sm">
          {/* STEP 1: INCIDENT DETAILS */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1A2A4A]">
                  1. Incident Details
                </h2>
                <p className="text-sm text-[#667085] mt-1">
                  Tell us what happened and where it took place. Fields marked with * are required
                  to continue.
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
                  className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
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
                helperText="Select a common platform below or type the website, app, or messaging service."
                error={errors.platform}
              >
                <div className="space-y-2.5">
                  <input
                    id="incident-platform"
                    type="text"
                    value={formData.platform}
                    onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                    placeholder="e.g., Instagram, Discord, WhatsApp, or website URL"
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] placeholder:text-[#667085]/70 focus:border-[#2EC4B6] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {COMMON_PLATFORMS.map((plat) => (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => setFormData({ ...formData, platform: plat })}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                          formData.platform === plat
                            ? 'bg-[#1A2A4A] text-white border-[#1A2A4A]'
                            : 'bg-[#F7F8FA] text-[#1A2A4A] border-[#D9DEE5] hover:border-[#2EC4B6]'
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
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                  />
                </FormField>

                <FormField
                  id="incident-time"
                  label="Approximate time"
                  optionalTag
                  helperText="Leave blank if the exact time is unknown or ongoing across days."
                >
                  <input
                    id="incident-time"
                    type="time"
                    value={formData.incidentTime}
                    onChange={(e) => setFormData({ ...formData, incidentTime: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                  />
                </FormField>
              </div>

              <FormField
                id="incident-description"
                label="Incident description"
                required
                helperText="Describe what occurred in your own words (who was involved, what was sent or posted, and any impact). Do not include sensitive passwords or payment numbers."
                error={errors.description}
              >
                <textarea
                  id="incident-description"
                  rows={5}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the incident clearly and calmly…"
                  className="w-full p-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] placeholder:text-[#667085]/70 focus:border-[#2EC4B6] focus:outline-none leading-relaxed"
                />
                <div className="text-right text-xs text-[#667085] tabular-nums">
                  {formData.description.length} characters
                </div>
              </FormField>

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-semibold text-[#1A2A4A]">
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
                        className={`flex items-center gap-2.5 px-4 py-3 rounded-lg border text-sm font-medium cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#E6F8F6] border-[#2EC4B6] text-[#1A2A4A]'
                            : 'bg-[#F7F8FA] border-[#D9DEE5] text-[#1A2A4A] hover:border-[#BFC7D2]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="isOngoing"
                          value={opt.value}
                          checked={checked}
                          onChange={() => setFormData({ ...formData, isOngoing: opt.value })}
                          className="accent-[#1A2A4A]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </div>
          )}

          {/* STEP 2: EVIDENCE SUBMISSION */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1A2A4A]">
                  2. Evidence Submission
                </h2>
                <p className="text-sm text-[#667085] mt-1">
                  {API_CONFIG.USE_MOCK_BACKEND
                    ? 'Attach screenshots, exported threads, or PDF documents if you have them. You can also proceed without files and add notes later.'
                    : 'Evidence is uploaded to private storage after your report is created. Only PNG, JPEG, and PDF files up to 10 MB each are accepted.'}
                </p>
              </div>

              {/* Drag and Drop Area */}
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
                    ? 'border-[#2EC4B6] bg-[#E6F8F6]/60'
                    : 'border-[#D9DEE5] bg-[#F7F8FA] hover:border-[#2EC4B6]'
                }`}
              >
                <div className="mx-auto w-12 h-12 rounded-xl bg-white border border-[#D9DEE5] flex items-center justify-center text-[#158A7E] mb-3">
                  <UploadCloud className="w-6 h-6" aria-hidden="true" />
                </div>
                <p className="font-display text-base font-semibold text-[#1A2A4A]">
                  Drag and drop evidence files here
                </p>
                <p className="text-xs text-[#667085] mt-1">
                  Supported formats: PNG, JPG/JPEG, PDF · Maximum 10 MB per file · Up to 5 files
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
                  <Button
                    variant="navy"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Select Files from Device
                  </Button>
                  {API_CONFIG.USE_MOCK_BACKEND && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={addSampleEvidencePlaceholder}
                    >
                      Attach Sample Placeholder File
                    </Button>
                  )}
                </div>
              </div>

              {uploadError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FFF4E8] border border-[#FF9F45]/60 text-sm text-[#1A2A4A]"
                >
                  <AlertCircle className="w-4 h-4 text-[#C4660E] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Uploaded Files List */}
              {formData.evidence.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#1A2A4A]">
                    Attached Files ({formData.evidence.length}/{MAX_FILES})
                  </h3>

                  <ul className="space-y-2.5">
                    {formData.evidence.map((file) => {
                      const pct = API_CONFIG.USE_MOCK_BACKEND
                        ? uploadProgressMap[file.id] ?? 100
                        : 0;
                      const isPdf = file.mimeType === 'application/pdf';
                      return (
                        <li
                          key={file.id}
                          className="p-3.5 rounded-xl border border-[#D9DEE5] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {file.previewUrl ? (
                              <img
                                src={file.previewUrl}
                                alt={`Preview of ${file.name}`}
                                className="w-11 h-11 rounded-lg object-cover border border-[#D9DEE5] shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-[#F7F8FA] border border-[#D9DEE5] flex items-center justify-center text-[#1A2A4A] shrink-0">
                                {isPdf ? (
                                  <FileText className="w-5 h-5 text-[#5B4EDB]" aria-hidden="true" />
                                ) : (
                                  <ImageIcon className="w-5 h-5 text-[#158A7E]" aria-hidden="true" />
                                )}
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-[#1A2A4A] truncate">
                                  {file.name}
                                </p>
                                {file.isMockPlaceholder && (
                                  <span className="text-[11px] font-medium text-[#5B4EDB] shrink-0">
                                    · Sample File
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#667085] mt-0.5">
                                <span className="tabular-nums">{formatBytes(file.sizeBytes)}</span>
                                {API_CONFIG.USE_MOCK_BACKEND ? (
                                  <span className="font-mono text-[11px] truncate">
                                    Demo fingerprint: {file.sha256Preview}
                                  </span>
                                ) : (
                                  <span>SHA-256 will be calculated by the server on upload</span>
                                )}
                              </div>

                              {API_CONFIG.USE_MOCK_BACKEND && pct < 100 ? (
                                <div className="mt-2 h-1.5 w-full max-w-xs bg-[#F7F8FA] rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#2EC4B6] transition-all duration-150"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              ) : (
                                <p className="text-xs font-medium text-[#158A7E] mt-1 inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>
                                    {API_CONFIG.USE_MOCK_BACKEND
                                      ? 'Ready for review (browser preview only)'
                                      : 'Will upload securely after report submission'}
                                  </span>
                                </p>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeEvidence(file.id)}
                            aria-label={`Remove ${file.name}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D9DEE5] text-xs font-medium text-[#1A2A4A] hover:bg-[#FFF4E8] hover:border-[#FF9F45] transition-colors self-start sm:self-center shrink-0 cursor-pointer"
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

          {/* STEP 3: ADDITIONAL INFORMATION */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1A2A4A]">
                  3. Additional Information
                </h2>
                <p className="text-sm text-[#667085] mt-1">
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
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                  />
                </FormField>

                <FormField
                  id="reporter-alias"
                  label="Your name or preferred pseudonym"
                  optionalTag
                  helperText="Leave blank if you prefer to remain un-named in this record."
                >
                  <input
                    id="reporter-alias"
                    type="text"
                    value={formData.reporterNameOrAlias}
                    onChange={(e) =>
                      setFormData({ ...formData, reporterNameOrAlias: e.target.value })
                    }
                    placeholder="Optional name or alias"
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                  />
                </FormField>
              </div>

              <fieldset className="space-y-3">
                <legend className="text-sm font-semibold text-[#1A2A4A]">
                  How would you prefer to check updates?
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                      formData.preferredContactMethod === 'secure-reference'
                        ? 'bg-[#E6F8F6] border-[#2EC4B6]'
                        : 'bg-[#F7F8FA] border-[#D9DEE5]'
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
                      className="mt-1 accent-[#1A2A4A]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#1A2A4A]">
                        Reference & Verification Code only
                      </p>
                      <p className="text-xs text-[#667085] mt-0.5">
                        No email required. Check status directly on the Track a Report page.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                      formData.preferredContactMethod === 'email'
                        ? 'bg-[#E6F8F6] border-[#2EC4B6]'
                        : 'bg-[#F7F8FA] border-[#D9DEE5]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="contactMethod"
                      value="email"
                      checked={formData.preferredContactMethod === 'email'}
                      onChange={() => setFormData({ ...formData, preferredContactMethod: 'email' })}
                      className="mt-1 accent-[#1A2A4A]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#1A2A4A]">
                        Include an email address
                      </p>
                      <p className="text-xs text-[#667085] mt-0.5">
                        Useful in production deployments when follow-up guidance is requested.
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
                  helperText="Note: No real emails are sent in this frontend prototype."
                >
                  <input
                    id="contact-email"
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                  />
                </FormField>
              )}

              <FormField
                id="safety-needs"
                label="Safety guidance or support preferences"
                optionalTag
                helperText="Let us know if you would like platform takedown steps or privacy recommendations prioritised."
              >
                <textarea
                  id="safety-needs"
                  rows={3}
                  value={formData.immediateSafetyNeeds}
                  onChange={(e) =>
                    setFormData({ ...formData, immediateSafetyNeeds: e.target.value })
                  }
                  placeholder="Optional notes on the type of guidance you need…"
                  className="w-full p-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                />
              </FormField>
            </div>
          )}

          {/* STEP 4: REVIEW */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1A2A4A]">
                  4. Review Your Report
                </h2>
                <p className="text-sm text-[#667085] mt-1">
                  Please check the summary below. You can return to any stage to make edits before
                  {API_CONFIG.USE_MOCK_BACKEND
                    ? 'generating your sample report reference.'
                    : 'submitting your report.'}
                </p>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-xl bg-[#F0EEFE] border border-[#7C6FF0]/35 text-xs sm:text-sm text-[#1A2A4A]">
                <Info className="w-4 h-4 text-[#5B4EDB] mt-0.5 shrink-0" aria-hidden="true" />
                <p className="leading-relaxed">
                  {API_CONFIG.USE_MOCK_BACKEND ? (
                    <>
                      <strong>Frontend Prototype Notice:</strong> Confirming creates a simulated
                      report record locally in this browser session.
                    </>
                  ) : (
                    <>
                      <strong>Development Backend Notice:</strong> Confirming stores report details
                      in the configured development database. Evidence uploads and email
                      notifications are not connected; do not submit real sensitive reports.
                    </>
                  )}
                </p>
              </div>

              <div className="divide-y divide-[#D9DEE5] border border-[#D9DEE5] rounded-xl overflow-hidden">
                <div className="p-5 bg-[#F7F8FA]/60">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="font-display text-sm font-bold text-[#1A2A4A]">
                      Incident Details
                    </h3>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs font-semibold text-[#158A7E] hover:underline cursor-pointer"
                    >
                      Edit Details
                    </button>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                    <div>
                      <dt className="text-xs text-[#667085]">Category</dt>
                      <dd className="font-medium text-[#1A2A4A]">{formData.category}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#667085]">Platform / Website</dt>
                      <dd className="font-medium text-[#1A2A4A]">{formData.platform}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#667085]">Date & Approximate Time</dt>
                      <dd className="font-medium text-[#1A2A4A] tabular-nums">
                        {formData.incidentDate}
                        {formData.incidentTime ? ` at ${formData.incidentTime}` : ' (Time unspecified)'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#667085]">Ongoing Status</dt>
                      <dd className="font-medium text-[#1A2A4A] capitalize">{formData.isOngoing}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-[#667085]">Description</dt>
                      <dd className="text-[#1A2A4A] mt-0.5 leading-relaxed whitespace-pre-wrap">
                        {formData.description}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="p-5 bg-white">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="font-display text-sm font-bold text-[#1A2A4A]">
                      Supporting Evidence ({formData.evidence.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-xs font-semibold text-[#158A7E] hover:underline cursor-pointer"
                    >
                      Edit Evidence
                    </button>
                  </div>
                  {formData.evidence.length === 0 ? (
                    <p className="text-sm text-[#667085]">No files attached.</p>
                  ) : (
                    <ul className="space-y-2 text-sm">
                      {formData.evidence.map((ev) => (
                        <li
                          key={ev.id}
                          className="flex items-center justify-between gap-3 py-1.5 text-[#1A2A4A]"
                        >
                          <span className="truncate font-medium">{ev.name}</span>
                          <span className="text-xs text-[#667085] tabular-nums shrink-0">
                            {formatBytes(ev.sizeBytes)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="p-5 bg-[#F7F8FA]/60">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="font-display text-sm font-bold text-[#1A2A4A]">
                      Additional Information
                    </h3>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="text-xs font-semibold text-[#158A7E] hover:underline cursor-pointer"
                    >
                      Edit Info
                    </button>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                    <div>
                      <dt className="text-xs text-[#667085]">Involved Handle</dt>
                      <dd className="font-medium text-[#1A2A4A]">
                        {formData.involvedHandle || 'Not provided'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#667085]">Follow-up Preference</dt>
                      <dd className="font-medium text-[#1A2A4A]">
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

          {/* STEP 5: CONFIRMATION */}
          {step === 5 && submittedCase && (
            <div className="py-4 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#E6F8F6] text-[#158A7E] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#1A2A4A]">
                    {API_CONFIG.USE_MOCK_BACKEND ? 'Prototype Report Recorded' : 'Report Submitted'}
                  </h2>
                  <p className="text-sm text-[#667085] mt-1 leading-relaxed">
                    {API_CONFIG.USE_MOCK_BACKEND
                      ? 'Your sample incident record has been generated locally in this frontend demonstration.'
                      : 'Your report was saved by the reporting service. Save both values below to look it up again.'}
                  </p>
                </div>
              </div>

              {submittedCase.evidenceUploadWarnings &&
                submittedCase.evidenceUploadWarnings.length > 0 && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#FF9F45]/60 bg-[#FFF4E8] p-4 text-sm text-[#1A2A4A]"
                  >
                    <p className="font-semibold">Your report was saved, but some files were not uploaded.</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {submittedCase.evidenceUploadWarnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                    <p className="mt-2">
                      Keep your report reference and verification code. Do not assume the missing
                      files were received.
                    </p>
                  </div>
                )}

              <div className="p-6 rounded-xl bg-[#1A2A4A] text-white grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
                <div>
                  <p className="text-xs text-white/70">
                    {API_CONFIG.USE_MOCK_BACKEND ? 'Sample Report Reference' : 'Report Reference'}
                  </p>
                  <p className="font-mono text-2xl font-bold tracking-tight tabular-nums text-[#2EC4B6] mt-1">
                    {submittedCase.reference}
                  </p>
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-[#F7F8FA] border border-[#D9DEE5] space-y-2.5 text-sm text-[#1A2A4A]">
                <h3 className="font-display font-bold">What happens next?</h3>
                <ul className="space-y-1.5 text-[#667085] list-disc pl-5">
                  <li>
                    Keep your report reference and verification code private; both are required to view this record.
                  </li>
                  <li>
                    You can use the tracking page to view this record and submit follow-up information.
                  </li>
                  {API_CONFIG.USE_MOCK_BACKEND && (
                    <li>
                      Because no backend server is attached to this prototype, closing your browser
                      session clears locally generated demonstration records.
                    </li>
                  )}
                </ul>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  variant="primary"
                  onClick={() =>
                    onTrackSubmitted(submittedCase.reference, submittedCase.verificationCode)
                  }
                >
                  <span>Track This Report</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
                <Button variant="secondary" onClick={() => onNavigate('safety-resources')}>
                  <span>Browse Safety Resources</span>
                </Button>
                <Button variant="ghost" onClick={() => onNavigate('home')}>
                  <span>Return Home</span>
                </Button>
              </div>
            </div>
          )}

          {submitError && step === 4 && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FFF4E8] border border-[#FF9F45]/60 text-sm text-[#1A2A4A]"
            >
              <AlertCircle className="w-4 h-4 text-[#C4660E] mt-0.5 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Step Navigation Controls */}
          {step < 5 && (
            <div className="mt-8 pt-6 border-t border-[#D9DEE5] flex items-center justify-between gap-4">
              {step > 1 ? (
                <Button variant="secondary" onClick={handleBack}>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Previous Step</span>
                </Button>
              ) : (
                <Button variant="ghost" onClick={() => onNavigate('home')}>
                  <span>Cancel</span>
                </Button>
              )}

              {step < 4 ? (
                <Button variant="primary" onClick={handleNext}>
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={handleConfirmSubmit}
                  disabled={isSubmitting}
                >
                  <span>
                    {isSubmitting
                      ? API_CONFIG.USE_MOCK_BACKEND
                        ? 'Recording Prototype…'
                        : 'Submitting…'
                      : API_CONFIG.USE_MOCK_BACKEND
                        ? 'Submit Prototype Report'
                        : 'Submit Report'}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
