import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../../../shared/ui/Navbar';
import LoadingSpinner from '../../../shared/ui/LoadingSpinner';
import Modal from '../../../shared/ui/Modal';
import api from '../../../shared/services/api';
import toast from 'react-hot-toast';
import { 
  FiPlus, FiEdit3, FiTrash2, FiUser, FiPhone, FiMail,
  FiDollarSign, FiPercent, FiTrendingUp, FiUsers, FiPieChart, FiArrowLeft
} from 'react-icons/fi';

const MemberManagement = () => {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [channelStats, setChannelStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    phone: '',
    email: '',
    baseEquity: '',
    address: '',
    isFounder: false
  });

  useEffect(() => {
    fetchMembers();
  }, [channelId]);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/financial/members/${channelId}`);
      setMembers(response.data.data.members);
      setChannelStats(response.data.data.channelStats);
    } catch (error) {
      console.error('Fetch members error:', error);
      toast.error('Failed to fetch members');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const formatPercentage = (value) => {
    return `${(value || 0).toFixed(2)}%`;
  };

  const handleMemberFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setMemberForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const openCreateModal = () => {
    setMemberForm({
      name: '',
      phone: '',
      email: '',
      baseEquity: '',
      address: '',
      isFounder: false
    });
    setEditingMember(null);
    setShowMemberModal(true);
  };

  const openEditModal = (member) => {
    setMemberForm({
      name: member.member.name,
      phone: member.member.phone,
      email: member.member.email || '',
      baseEquity: member.member.baseEquity,
      address: member.member.address || '',
      isFounder: member.member.isFounder || false
    });
    setEditingMember(member);
    setShowMemberModal(true);
  };

  const closeModal = () => {
    setShowMemberModal(false);
    setEditingMember(null);
    setMemberForm({
      name: '',
      phone: '',
      email: '',
      baseEquity: '',
      address: '',
      isFounder: false
    });
  };

  const handleMemberSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const submitData = {
        ...memberForm,
        baseEquity: parseFloat(memberForm.baseEquity)
      };

      if (editingMember) {
        await api.put(`/financial/members/${channelId}/${editingMember.member.id}`, submitData);
        toast.success('Member updated successfully');
      } else {
        await api.post(`/financial/members/${channelId}`, submitData);
        toast.success('Member added successfully');
      }

      closeModal();
      fetchMembers();
    } catch (error) {
      console.error('Save member error:', error);
      toast.error(error.response?.data?.error || 'Failed to save member');
    }
  };

  const handleDeleteMember = async (member) => {
    if (!confirm(`Are you sure you want to delete ${member.member.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      await api.delete(`/financial/members/${channelId}/${member.member.id}`);
      toast.success('Member deleted successfully');
      fetchMembers();
    } catch (error) {
      console.error('Delete member error:', error);
      toast.error(error.response?.data?.error || 'Failed to delete member');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {/* Back Button */}
        <div className="mb-4">
          <button
            onClick={() => navigate(`/channel/${channelId}`)}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
          >
            <FiArrowLeft className="w-4 h-4 mr-2" />
            Back to Channel
          </button>
        </div>

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Member Management</h1>
              <p className="text-gray-600">Manage business partners and their equity</p>
            </div>
            <button onClick={openCreateModal} className="btn-primary">
              <FiPlus className="w-4 h-4 mr-2" />
              Add Member
            </button>
          </div>
        </div>

        {/* Channel Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card bg-blue-50 border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Members</p>
                <p className="text-2xl font-bold text-blue-600">{channelStats.totalMembers || 0}</p>
              </div>
              <FiUsers className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          <div className="card bg-green-50 border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Base Equity</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(channelStats.totalBaseEquity)}
                </p>
              </div>
              <FiDollarSign className="w-8 h-8 text-green-500" />
            </div>
          </div>

          <div className="card bg-purple-50 border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Effective Equity</p>
                <p className="text-2xl font-bold text-purple-600">
                  {formatCurrency(channelStats.totalEffectiveEquity)}
                </p>
              </div>
              <FiPieChart className="w-8 h-8 text-purple-500" />
            </div>
          </div>

          <div className="card bg-orange-50 border-orange-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Base Equity</p>
                <p className="text-2xl font-bold text-orange-600">
                  {formatCurrency(channelStats.avgBaseEquity)}
                </p>
              </div>
              <FiTrendingUp className="w-8 h-8 text-orange-500" />
            </div>
          </div>
        </div>

        {/* Members List */}
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Members & Equity Details</h3>
          </div>

          {members.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <FiUsers className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No members found. Add your first member to get started.</p>
              <button onClick={openCreateModal} className="btn-primary">
                <FiPlus className="w-4 h-4 mr-2" />
                Add First Member
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {members.map((memberData) => (
                <div key={memberData.member.id} className="px-6 py-6">
                  <div className="flex items-start justify-between">
                    {/* Member Info */}
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <FiUser className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <h4 className="text-lg font-medium text-gray-900">
                            {memberData.member.name}
                            {memberData.member.isFounder && (
                              <span className="ml-2 px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">
                                Founder
                              </span>
                            )}
                          </h4>
                          <div className="flex items-center space-x-4 text-sm text-gray-600">
                            <div className="flex items-center">
                              <FiPhone className="w-4 h-4 mr-1" />
                              {memberData.member.phone}
                            </div>
                            {memberData.member.email && (
                              <div className="flex items-center">
                                <FiMail className="w-4 h-4 mr-1" />
                                {memberData.member.email}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Equity Details Grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-gray-50 rounded-lg p-4">
                        <div className="text-center">
                          <p className="text-xs text-gray-500 mb-1">Base Equity</p>
                          <p className="text-sm font-bold text-blue-600">
                            {formatCurrency(memberData.baseEquity)}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500 mb-1">Effective Equity</p>
                          <p className="text-sm font-bold text-green-600">
                            {formatCurrency(memberData.effectiveEquity)}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500 mb-1">Equity %</p>
                          <p className="text-sm font-bold text-purple-600">
                            {formatPercentage(memberData.equityPercentage)}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500 mb-1">Profit Share</p>
                          <p className={`text-sm font-bold ${
                            memberData.profitShare >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {formatCurrency(memberData.profitShare)}
                          </p>
                        </div>
                      </div>

                      {/* Additional Info */}
                      {memberData.member.address && (
                        <div className="mt-3 text-sm text-gray-600">
                          <strong>Address:</strong> {memberData.member.address}
                        </div>
                      )}

                      {/* Equity Contributions */}
                      {memberData.totalContributions > 0 && (
                        <div className="mt-3">
                          <p className="text-sm text-gray-600">
                            <strong>Additional Contributions:</strong> {formatCurrency(memberData.totalContributions)}
                          </p>
                        </div>
                      )}

                      {/* Join Date */}
                      <div className="mt-3 text-xs text-gray-500">
                        Joined: {new Date(memberData.member.joinDate).toLocaleDateString()}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex space-x-2 ml-4">
                      <button
                        onClick={() => openEditModal(memberData)}
                        className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit Member"
                      >
                        <FiEdit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteMember(memberData)}
                        className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Member"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Member Modal */}
      <Modal
        isOpen={showMemberModal}
        onClose={closeModal}
        title={`${editingMember ? 'Edit' : 'Add'} Member`}
      >
        <form onSubmit={handleMemberSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={memberForm.name}
                onChange={handleMemberFormChange}
                className="input-field"
                placeholder="Member's full name"
                required
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={memberForm.phone}
                onChange={handleMemberFormChange}
                className="input-field"
                placeholder="+1234567890"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={memberForm.email}
                onChange={handleMemberFormChange}
                className="input-field"
                placeholder="member@example.com"
              />
            </div>

            <div>
              <label htmlFor="baseEquity" className="block text-sm font-medium text-gray-700 mb-1">
                Base Equity Amount *
              </label>
              <input
                type="number"
                id="baseEquity"
                name="baseEquity"
                value={memberForm.baseEquity}
                onChange={handleMemberFormChange}
                className="input-field"
                placeholder="10000.00"
                step="0.01"
                min="0"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
              Address
            </label>
            <textarea
              id="address"
              name="address"
              value={memberForm.address}
              onChange={handleMemberFormChange}
              className="input-field"
              placeholder="Member's address"
              rows="2"
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="isFounder"
              name="isFounder"
              checked={memberForm.isFounder}
              onChange={handleMemberFormChange}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="isFounder" className="ml-2 text-sm text-gray-700">
              Founding Member
            </label>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-blue-900 mb-2">Equity Calculation</h4>
            <p className="text-xs text-blue-700">
              Equity percentage will be calculated automatically based on: 
              (Member's Base Equity ÷ Total Base Equity) × 100
            </p>
            {memberForm.baseEquity && channelStats.totalBaseEquity && (
              <p className="text-xs text-blue-600 mt-1">
                Estimated percentage: {(
                  (parseFloat(memberForm.baseEquity) / (channelStats.totalBaseEquity + parseFloat(memberForm.baseEquity))) * 100
                ).toFixed(2)}%
              </p>
            )}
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
              {editingMember ? 'Update' : 'Add'} Member
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MemberManagement;