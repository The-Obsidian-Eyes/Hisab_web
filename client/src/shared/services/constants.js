export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  ME: '/auth/me',
  PROFILE: '/auth/profile',
  
  // Channels
  CHANNELS_CREATE: '/channels/create',
  CHANNELS_JOIN: '/channels/join',
  CHANNELS_USER: '/channels/user',
  CHANNEL_DETAILS: (channelId) => `/channels/${channelId}`,
  CHANNEL_UPDATE: (channelId) => `/channels/${channelId}`,
  CHANNEL_DELETE: (channelId) => `/channels/${channelId}`,
  CHANNEL_REMOVE_MEMBER: (channelId, memberId) => `/channels/${channelId}/members/${memberId}`,
  
  // Files
  FILES_UPLOAD: '/files/upload',
  FILES_LIST: (channelId) => `/files/${channelId}`,
  FILES_DOWNLOAD: (fileId) => `/files/download/${fileId}`,
  FILES_DELETE: (fileId) => `/files/${fileId}`,
  FILES_INFO: (fileId) => `/files/info/${fileId}`,
};

export const FILE_TYPES = {
  ALLOWED_EXTENSIONS: ['.doc', '.docx', '.pdf', '.txt', '.md'],
  ALLOWED_MIME_TYPES: [
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/pdf',
    'text/plain',
    'text/markdown'
  ],
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
};

export const ROLES = {
  ADMIN: 'admin',
  MEMBER: 'member'
};

export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const generateInviteCode = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

export const validateFile = (file) => {
  const errors = [];
  
  if (!file) {
    errors.push('No file selected');
    return errors;
  }
  
  if (file.size > FILE_TYPES.MAX_SIZE) {
    errors.push(`File size must be less than ${formatFileSize(FILE_TYPES.MAX_SIZE)}`);
  }
  
  const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
  if (!FILE_TYPES.ALLOWED_EXTENSIONS.includes(fileExtension)) {
    errors.push(`File type not allowed. Supported formats: ${FILE_TYPES.ALLOWED_EXTENSIONS.join(', ')}`);
  }
  
  return errors;
};