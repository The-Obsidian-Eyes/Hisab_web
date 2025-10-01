import api from './api';
import { API_ENDPOINTS } from './constants';

// Auth services
export const authService = {
  login: async (username, password) => {
    const response = await api.post(API_ENDPOINTS.LOGIN, { username, password });
    return response.data;
  },

  register: async (username, password) => {
    const response = await api.post(API_ENDPOINTS.REGISTER, { username, password });
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get(API_ENDPOINTS.ME);
    return response.data;
  },

  updateProfile: async (userData) => {
    const response = await api.put(API_ENDPOINTS.PROFILE, userData);
    return response.data;
  }
};

// Channel services
export const channelService = {
  createChannel: async (name, description) => {
    const response = await api.post(API_ENDPOINTS.CHANNELS_CREATE, { name, description });
    return response.data;
  },

  joinChannel: async (inviteCode) => {
    const response = await api.post(API_ENDPOINTS.CHANNELS_JOIN, { inviteCode });
    return response.data;
  },

  getUserChannels: async () => {
    const response = await api.get(API_ENDPOINTS.CHANNELS_USER);
    return response.data;
  },

  getChannelDetails: async (channelId) => {
    const response = await api.get(API_ENDPOINTS.CHANNEL_DETAILS(channelId));
    return response.data;
  },

  updateChannel: async (channelId, updates) => {
    const response = await api.put(API_ENDPOINTS.CHANNEL_UPDATE(channelId), updates);
    return response.data;
  },

  deleteChannel: async (channelId) => {
    const response = await api.delete(API_ENDPOINTS.CHANNEL_DELETE(channelId));
    return response.data;
  },

  removeMember: async (channelId, memberId) => {
    const response = await api.delete(API_ENDPOINTS.CHANNEL_REMOVE_MEMBER(channelId, memberId));
    return response.data;
  }
};

// File services
export const fileService = {
  uploadFile: async (file, channelId) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('channelId', channelId);

    const response = await api.post(API_ENDPOINTS.FILES_UPLOAD, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getChannelFiles: async (channelId) => {
    const response = await api.get(API_ENDPOINTS.FILES_LIST(channelId));
    return response.data;
  },

  downloadFile: async (fileId, fileName) => {
    const response = await api.get(API_ENDPOINTS.FILES_DOWNLOAD(fileId), {
      responseType: 'blob',
    });
    
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  deleteFile: async (fileId) => {
    const response = await api.delete(API_ENDPOINTS.FILES_DELETE(fileId));
    return response.data;
  },

  getFileInfo: async (fileId) => {
    const response = await api.get(API_ENDPOINTS.FILES_INFO(fileId));
    return response.data;
  }
};