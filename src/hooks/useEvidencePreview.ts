import { useEffect, useState } from 'react';
import { backendApi } from '../lib/backend-api';
import type { EvidenceFile } from '../types';

export function useEvidencePreview(
  reference: string | null,
  file: EvidenceFile | null,
  active: boolean
) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!active || !reference || !file) {
      setPreviewUrl(null);
      setLoading(false);
      setError('');
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;
    setPreviewUrl(null);
    setLoading(true);
    setError('');

    void backendApi
      .staffEvidence(reference, file.id)
      .then((blob) => {
        if (!['image/png', 'image/jpeg', 'application/pdf'].includes(blob.type)) {
          throw new Error('The evidence file has an unsupported content type.');
        }
        objectUrl = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setPreviewUrl(objectUrl);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Evidence could not be loaded.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [active, file, reference]);

  return { previewUrl, loading, error };
}
