export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
];

export const ALLOWED_IMAGE_ACCEPT = ALLOWED_IMAGE_TYPES.join(',');
export const ALLOWED_IMAGE_FORMATS = 'JPG, PNG, GIF, WEBP';
export const MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024;

export const ALLOWED_VIDEO_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/x-msvideo',
  'video/webm',
  'video/x-matroska',
];

export const MAX_VIDEO_FILE_SIZE = 100 * 1024 * 1024;
export const ALLOWED_POST_MEDIA_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES];
export const ALLOWED_POST_MEDIA_ACCEPT = ALLOWED_POST_MEDIA_TYPES.join(',');
