// Define Cloudinary response types
interface CloudinaryError {
  message?: string;
}

interface CloudinaryResponse {
  secure_url?: string;
  error?: CloudinaryError;
}

const ALLOWED_ATTACHMENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/jpg',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'application/zip',
  'application/x-7z-compressed',
  'application/x-rar-compressed',
  'application/x-tar',
  'application/x-log', // optional custom mime-type
];

// max file size definition 
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function uploadAttachment(file: File): Promise<string> {

  // file type validation 
  if (!ALLOWED_ATTACHMENT_TYPES.includes(file.type)) {
    throw new Error('Unsupported file type. Allowed: images, PDFs, DOCs, TXT, and log archives.');
  }

  // Size validation
  if (file.size > MAX_FILE_SIZE) {
    //  NOTE: file.size is always in bytes
    throw new Error(`File size exceeds limit of ${MAX_FILE_SIZE / (1024 * 1024)} MB`);
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', 'attachments');
  formData.append('folder', 'complaints');

  console.log('[uploadAttachment] FormData entries:', Array.from(formData.entries()));

  const res = await fetch('https://api.cloudinary.com/v1_1/ddrcc3pf0/auto/upload', {
    method: 'POST',
    body: formData,
  });


  const data = await res.json() as CloudinaryResponse;


  if (data.error) {
    throw new Error(data.error.message ?? 'Cloudinary upload failed');
  }

  if (!data.secure_url) {
    throw new Error('Cloudinary upload failed: No URL returned');
  }


  return data.secure_url;
}
