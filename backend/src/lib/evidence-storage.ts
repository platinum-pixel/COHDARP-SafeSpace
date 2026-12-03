import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

const EVIDENCE_BUCKET = 'evidence';

const storageClient =
  process.env.AWS_ACCESS_KEY_ID &&
  process.env.AWS_SECRET_ACCESS_KEY &&
  process.env.AWS_ENDPOINT_URL_S3 &&
  process.env.AWS_REGION
    ? new S3Client({
        region: process.env.AWS_REGION,
        endpoint: process.env.AWS_ENDPOINT_URL_S3,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
        forcePathStyle: true,
        requestChecksumCalculation: 'WHEN_REQUIRED',
      })
    : null;

export async function checkEvidenceStorage(): Promise<void> {
  if (!storageClient) {
    throw new Error('Evidence storage is not configured for this environment.');
  }

  await storageClient.send(new HeadBucketCommand({ Bucket: EVIDENCE_BUCKET }));
}

export async function storeEvidence(
  key: string,
  body: Buffer,
  contentType: string
): Promise<void> {
  if (!storageClient) {
    throw new Error('Evidence storage is not configured for this environment.');
  }

  await storageClient.send(
    new PutObjectCommand({
      Bucket: EVIDENCE_BUCKET,
      Key: key,
      Body: body,
      ContentLength: body.byteLength,
      ContentType: contentType,
    })
  );
}

export async function deleteEvidence(key: string): Promise<void> {
  if (!storageClient) {
    throw new Error('Evidence storage is not configured for this environment.');
  }

  await storageClient.send(
    new DeleteObjectCommand({
      Bucket: EVIDENCE_BUCKET,
      Key: key,
    })
  );
}

export async function readEvidence(key: string): Promise<{ body: Buffer; contentType?: string }> {
  if (!storageClient) {
    throw new Error('Evidence storage is not configured for this environment.');
  }

  const result = await storageClient.send(
    new GetObjectCommand({
      Bucket: EVIDENCE_BUCKET,
      Key: key,
    })
  );
  if (!result.Body) {
    throw new Error('The evidence object returned no content.');
  }

  return {
    body: Buffer.from(await result.Body.transformToByteArray()),
    contentType: result.ContentType,
  };
}
