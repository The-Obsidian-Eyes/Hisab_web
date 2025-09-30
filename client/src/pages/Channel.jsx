import { useState, useEffect } from 'react';
import { useParams, Navigate, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit3, FiTrash2, FiUsers, FiGrid, FiFolder } from 'react-icons/fi';

const Channel = () => {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const [channel, setChannel] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [sectionForm, setSectionForm] = useState({
    name: '',
    description: '',
    type: 'custom',
    icon: '📁',
    color: '#3B82F6'
  });

  const sectionTypes = [
    { value: 'expenses', label: 'Expenses', icon: '💰', color: '#EF4444' },
    { value: 'members', label: 'Members & Equities', icon: '👥', color: '#10B981' },
    { value: 'sales', label: 'Sales', icon: '📈', color: '#059669' },
    { value: 'purchases', label: 'Purchases', icon: '🛒', color: '#F59E0B' },
    { value: 'assets', label: 'Assets', icon: '🏢', color: '#8B5CF6' },
    { value: 'profit', label: 'Profit & Income', icon: '💎', color: '#06B6D4' },
    { value: 'general', label: 'General', icon: '📋', color: '#6B7280' },
    { value: 'custom', label: 'Custom', icon: '📁', color: '#3B82F6' }
  ];

  useEffect(() => {
    fetchChannelData();
    fetchSections();
  }, [channelId]);

  const fetchChannelData = async () => {
    try {
      const response = await api.get(`/channels/${channelId}`);
      setChannel(response.data.channel);
    } catch (error) {
      toast.error('Failed to fetch channel data');
    }
  };

  const fetchSections = async () => {
    try {
      const response = await api.get(`/sections/channel/${channelId}`);
      setSections(response.data);
    } catch (error) {
      toast.error('Failed to fetch sections');
    } finally {
      setLoading(false);
    }
  };

  const handleSectionFormChange = (e) => {
    const { name, value } = e.target;
    setSectionForm(prev => ({
      ...prev,
      [name]: value
    }));

    // Auto-set icon and color based on type
    if (name === 'type') {
      const selectedType = sectionTypes.find(type => type.value === value);
      if (selectedType) {
        setSectionForm(prev => ({
          ...prev,
          icon: selectedType.icon,
          color: selectedType.color
        }));
      }
    }
  };

  const openCreateModal = () => {
    setSectionForm({
      name: '',
      description: '',
      type: 'custom',
      icon: '📁',
      color: '#3B82F6'
    });
    setEditingSection(null);
    setShowCreateModal(true);
  };

  const openEditModal = (section) => {
    setSectionForm({
      name: section.name,
      description: section.description || '',
      type: section.type,
      icon: section.icon,
      color: section.color
    });
    setEditingSection(section);
    setShowCreateModal(true);
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingSection(null);
    setSectionForm({
      name: '',
      description: '',
      type: 'custom',
      icon: '📁',
      color: '#3B82F6'
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!sectionForm.name.trim()) {
      toast.error('Section name is required');
      return;
    }

    try {
      if (editingSection) {
        // Update existing section
        await api.put(`/sections/${editingSection._id}`, sectionForm);
        toast.success('Section updated successfully!');
      } else {
        // Create new section
        await api.post('/sections', {
          ...sectionForm,
          channelId
        });
        toast.success('Section created successfully!');
      }
      
      closeModal();
      fetchSections();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save section');
    }
  };

  const deleteSection = async (sectionId) => {
    if (!window.confirm('Are you sure you want to delete this section?')) return;

    try {
      await api.delete(`/sections/${sectionId}`);
      toast.success('Section deleted successfully!');
      fetchSections();
    } catch (error) {
      toast.error('Failed to delete section');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  if (!channel) {
    return <Navigate to="/dashboard" />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Channel Header */}
          <div className="card mb-8">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{channel.name}</h1>
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <div className="flex items-center space-x-1">
                    <FiUsers className="w-4 h-4" />
                    <span>{channel.members?.length || 0} members</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <FiGrid className="w-4 h-4" />
                    <span>{sections.length} sections</span>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    channel.isAdmin ? 'bg-primary-100 text-primary-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {channel.isAdmin ? 'Admin' : 'Member'}
                  </span>
                </div>
              </div>
              
              {channel.isAdmin && (
                <div className="text-right">
                  <div className="text-sm text-gray-600 mb-2">Invite Code:</div>
                  <code className="bg-gray-100 px-3 py-2 rounded text-sm font-mono">
                    {channel.inviteCode}
                  </code>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mb-8 flex items-center space-x-4">
            <button
              onClick={openCreateModal}
              className="btn-primary flex items-center space-x-2"
            >
              <FiPlus className="w-4 h-4" />
              <span>Create New Section</span>
            </button>
            
            <button
              onClick={() => navigate(`/channel/${channelId}/analytics`)}
              className="btn-secondary flex items-center space-x-2"
            >
              <FiGrid className="w-4 h-4" />
              <span>Business Analytics</span>
            </button>
          </div>

          {/* Sections Grid */}
          {sections.length === 0 ? (
            <div className="card">
              <div className="text-center py-12">
                <FiFolder className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <div className="text-gray-500 text-lg mb-2">No sections created yet</div>
                <p className="text-gray-400 mb-6">
                  Create sections to organize your business data like Expenses, Sales, Members, etc.
                </p>
                <button
                  onClick={openCreateModal}
                  className="btn-primary inline-flex items-center space-x-2"
                >
                  <FiPlus className="w-4 h-4" />
                  <span>Create First Section</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sections.map((section) => (
                <div 
                  key={section._id} 
                  className="card hover:shadow-lg transition-shadow cursor-pointer border-l-4"
                  style={{ borderLeftColor: section.color }}
                  onClick={() => navigate(`/channel/${channelId}/section/${section._id}`)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{section.icon}</span>
                      <div>
                        <h3 className="font-semibold text-gray-900">{section.name}</h3>
                        <p className="text-sm text-gray-500 capitalize">{section.type}</p>
                      </div>
                    </div>
                    
                    {(channel.isAdmin || section.createdBy?._id === channel.currentUserId) && (
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(section);
                          }}
                          className="text-gray-400 hover:text-gray-600 p-1 rounded"
                          title="Edit section"
                        >
                          <FiEdit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSection(section._id);
                          }}
                          className="text-gray-400 hover:text-red-600 p-1 rounded"
                          title="Delete section"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {section.description && (
                    <p className="text-gray-600 text-sm mb-4">{section.description}</p>
                  )}
                  
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Created by {section.createdBy?.username}</span>
                    <span>{formatDate(section.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Section Modal */}
      <Modal isOpen={showCreateModal} onClose={closeModal}>
        <div className="p-6">
          <h2 className="text-xl font-semibold mb-6">
            {editingSection ? 'Edit Section' : 'Create New Section'}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Section Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={sectionForm.name}
                onChange={handleSectionFormChange}
                className="input-field"
                placeholder="e.g., Expenses, Sales, Members"
                required
              />
            </div>

            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
                Section Type
              </label>
              <select
                id="type"
                name="type"
                value={sectionForm.type}
                onChange={handleSectionFormChange}
                className="input-field"
              >
                {sectionTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.icon} {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                value={sectionForm.description}
                onChange={handleSectionFormChange}
                className="input-field"
                rows="3"
                placeholder="Optional description for this section"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="icon" className="block text-sm font-medium text-gray-700 mb-1">
                  Icon
                </label>
                <input
                  type="text"
                  id="icon"
                  name="icon"
                  value={sectionForm.icon}
                  onChange={handleSectionFormChange}
                  className="input-field text-center"
                  placeholder="📁"
                />
              </div>

              <div>
                <label htmlFor="color" className="block text-sm font-medium text-gray-700 mb-1">
                  Color
                </label>
                <input
                  type="color"
                  id="color"
                  name="color"
                  value={sectionForm.color}
                  onChange={handleSectionFormChange}
                  className="input-field h-10"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={closeModal}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
              >
                {editingSection ? 'Update Section' : 'Create Section'}
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
};

export default Channel;