import { useState, useEffect } from "react";
import { useParams, Navigate, useNavigate } from "react-router-dom";
import Navbar from "../../shared/ui/Navbar";
import LoadingSpinner from "../../shared/ui/LoadingSpinner";
import Modal from "../../shared/ui/Modal";
import api from '../../shared/services/api';
import toast from 'react-hot-toast';
import { 
  FiPlus, FiEdit3, FiTrash2, FiUsers, FiGrid, FiFolder,
  FiFileText, FiDollarSign, FiTrendingUp, FiTrendingDown, FiCalendar, FiArrowLeft
} from 'react-icons/fi';

const Channel = () => {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const [channel, setChannel] = useState(null);
  const [sections, setSections] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [financialSummary, setFinancialSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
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
    fetchStatistics();
  }, [channelId]);

  // Fetch financial summary after sections are loaded
  useEffect(() => {
    if (sections.length > 0) {
      fetchFinancialSummary();
    }
  }, [sections]);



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

  const fetchStatistics = async () => {
    try {
      const response = await api.get(`/channels/${channelId}/statistics`);
      setStatistics(response.data);
    } catch (error) {
      console.error('Failed to fetch channel statistics:', error);
      // Don't show error toast for statistics as it's not critical
    }
  };



  const fetchFinancialSummary = async () => {
    try {
      // Use the new comprehensive accounting API
      const response = await api.get(`/accounting/dashboard/${channelId}`);
      const dashboard = response.data.data;
      
      setFinancialSummary({
        // Member metrics
        totalMembers: dashboard.kpis.totalMembers,
        founders: dashboard.kpis.founders,
        initialAmount: dashboard.kpis.initialInvestment,
        netAmount: dashboard.kpis.currentBalance,
        profitLoss: dashboard.kpis.businessProfitLoss,
        
        // Revenue metrics
        grossRevenue: dashboard.kpis.grossRevenue,
        totalRevenue: dashboard.kpis.totalRevenue,
        
        // Cost metrics
        operatingCosts: dashboard.kpis.operatingCosts,
        totalCosts: dashboard.kpis.totalCosts,
        
        // Profit metrics
        grossProfit: dashboard.kpis.grossProfit,
        operatingProfit: dashboard.kpis.operatingProfit,
        netProfit: dashboard.kpis.netProfit,
        
        // Performance metrics
        profitMargin: dashboard.kpis.profitMargin,
        grossMargin: dashboard.kpis.grossMargin,
        roi: dashboard.kpis.roi,
        
        // Balance sheet
        totalAssets: dashboard.kpis.totalAssets,
        totalEquity: dashboard.kpis.totalEquity,
        businessWorth: dashboard.kpis.businessWorth,
        
        // Cash flow
        netCashFlow: dashboard.kpis.netCashFlow,
        
        // Sections breakdown
        sections: dashboard.sections,
        
        // Trends for charts
        trends: dashboard.trends,
        
        totalTransactions: 
          (dashboard.sections.sales?.recordCount || 0) +
          (dashboard.sections.expenses?.recordCount || 0) +
          (dashboard.sections.purchases?.recordCount || 0) +
          (dashboard.sections.members?.recordCount || 0) +
          (dashboard.sections.assets?.recordCount || 0) +
          (dashboard.sections.profits?.recordCount || 0)
      });
    } catch (error) {
      console.error('Failed to fetch financial summary:', error);
      // Fallback to old method if new API fails
      try {
        const memberSection = sections.find(s => s.type === 'members');
        
        if (memberSection) {
          const entriesResponse = await api.get(`/business/entries/section/${memberSection._id}`);
          const entries = entriesResponse.data;
          
          const initialInvestment = entries
            .filter(entry => entry.equityType === 'initial_investment' || !entry.equityType)
            .reduce((sum, entry) => sum + (entry.amount || 0), 0);
          
          const currentBalance = entries.reduce((sum, entry) => sum + (entry.amount || 0), 0);
          const profitLoss = currentBalance - initialInvestment;
          
          setFinancialSummary({
            totalMembers: entries.length,
            initialAmount: initialInvestment,
            netAmount: currentBalance,
            profitLoss: profitLoss,
            totalTransactions: entries.length
          });
        } else {
          setFinancialSummary({
            totalMembers: 0,
            initialAmount: 0,
            netAmount: 0,
            profitLoss: 0,
            totalTransactions: 0
          });
        }
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError);
        setFinancialSummary({
          totalMembers: 0,
          initialAmount: 0,
          netAmount: 0,
          profitLoss: 0,
          totalTransactions: 0
        });
      }
    }
  };

  // Listen for storage events to refresh financial summary when entries are updated
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'channelDataUpdated' && sections.length > 0) {
        try {
          const data = JSON.parse(e.newValue);
          if (data.channelId === channelId && data.sectionType === 'members') {
            // Refresh financial summary when member section is updated
            fetchFinancialSummary();
          }
        } catch (error) {
          console.error('Error parsing storage event:', error);
        }
      }
    };

    // Custom event listener for same-tab updates
    const handleCustomEvent = (e) => {
      if (e.detail.channelId === channelId && e.detail.sectionType === 'members' && sections.length > 0) {
        fetchFinancialSummary();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('channelDataUpdated', handleCustomEvent);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('channelDataUpdated', handleCustomEvent);
    };
  }, [channelId, sections]);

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

  const deleteChannel = async () => {
    try {
      await api.delete(`/channels/${channelId}`);
      toast.success('Channel deleted successfully');
      navigate('/dashboard');
    } catch (error) {
      console.error('Error deleting channel:', error);
      toast.error('Failed to delete channel');
    }
  };

  const openDeleteModal = () => {
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
  };



  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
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
          {/* Back Button */}
          <div className="mb-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
            >
              <FiArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </button>
          </div>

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
                  <div className="flex items-center space-x-3 mb-3">
                    <button
                      onClick={openDeleteModal}
                      className="inline-flex items-center px-3 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
                    >
                      <FiTrash2 className="w-4 h-4 mr-2" />
                      Delete Channel
                    </button>
                  </div>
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
              onClick={() => navigate(`/channel/${channelId}/financial`)}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
            >
              <FiDollarSign className="w-4 h-4" />
              <span>Financial System</span>
            </button>
            
            <button
              onClick={() => navigate(`/channel/${channelId}/analytics`)}
              className="btn-secondary flex items-center space-x-2"
            >
              <FiGrid className="w-4 h-4" />
              <span>Business Analytics</span>
            </button>
          </div>

          {/* Enhanced Channel Overview */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Channel Overview</h2>
              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <FiCalendar className="w-4 h-4" />
                <span>Last updated: {new Date().toLocaleDateString()}</span>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Initial Investment */}
              <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Initial Investment</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {formatCurrency(financialSummary?.initialAmount || 0)}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Starting capital
                    </p>
                  </div>
                  <div className="bg-blue-100 p-3 rounded-full">
                    <FiDollarSign className="w-8 h-8 text-blue-600" />
                  </div>
                </div>
              </div>
              
              {/* Current Balance */}
              <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Current Balance</p>
                    <p className={`text-2xl font-bold ${
                      (financialSummary?.netAmount || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {formatCurrency(financialSummary?.netAmount || 0)}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Total equity value
                    </p>
                  </div>
                  <div className={`p-3 rounded-full ${
                    (financialSummary?.netAmount || 0) >= 0 ? 'bg-green-100' : 'bg-red-100'
                  }`}>
                    <FiTrendingUp className={`w-8 h-8 ${
                      (financialSummary?.netAmount || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                    }`} />
                  </div>
                </div>
              </div>
              
              {/* Profit/Loss */}
              <div className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm hover:shadow-md transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Business Profit/Loss</p>
                    <p className={`text-2xl font-bold ${
                      (financialSummary?.profitLoss || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {formatCurrency(financialSummary?.profitLoss || 0)}
                    </p>
                    <p className={`text-xs mt-1 ${
                      (financialSummary?.profitLoss || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                    }`}>
                      Current Balance - Initial Investment
                    </p>
                  </div>
                  <div className={`p-3 rounded-full ${
                    (financialSummary?.profitLoss || 0) >= 0 ? 'bg-green-100' : 'bg-red-100'
                  }`}>
                    <FiTrendingUp className={`w-8 h-8 ${
                      (financialSummary?.profitLoss || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                    }`} />
                  </div>
                </div>
              </div>
              
              {/* Transaction History */}
              <div 
                className="bg-white border border-gray-300 rounded-lg p-6 shadow-sm hover:shadow-lg transition-all duration-200 cursor-pointer hover:border-purple-300" 
                onClick={() => navigate(`/channel/${channelId}/financial/transactions`)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Records</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {financialSummary?.totalTransactions || 0}
                    </p>
                    <p className="text-xs text-purple-500 mt-1 font-medium">
                      Click to view history →
                    </p>
                  </div>
                  <div className="bg-purple-100 p-3 rounded-full">
                    <FiFileText className="w-8 h-8 text-purple-600" />
                  </div>
                </div>
              </div>
            </div>
            
            {/* Quick Stats Row */}
            <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border border-blue-200">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <FiUsers className="w-5 h-5 text-blue-600 mr-2" />
                    <span className="text-sm font-medium text-gray-700">Total Members</span>
                  </div>
                  <p className="text-xl font-bold text-blue-700">
                    {financialSummary?.totalMembers || 0}
                  </p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <FiTrendingUp className="w-5 h-5 text-green-600 mr-2" />
                    <span className="text-sm font-medium text-gray-700">Total Revenue</span>
                  </div>
                  <p className="text-xl font-bold text-green-700">
                    {formatCurrency(financialSummary?.totalRevenue || 0)}
                  </p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <FiTrendingDown className="w-5 h-5 text-red-600 mr-2" />
                    <span className="text-sm font-medium text-gray-700">Total Expenses</span>
                  </div>
                  <p className="text-xl font-bold text-red-700">
                    {formatCurrency(financialSummary?.totalExpenses || 0)}
                  </p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center mb-2">
                    <FiFileText className="w-5 h-5 text-purple-600 mr-2" />
                    <span className="text-sm font-medium text-gray-700">Transactions</span>
                  </div>
                  <p className="text-xl font-bold text-purple-700">
                    {financialSummary?.totalTransactions || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Sections Grid */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Sections</h2>
              <button
                onClick={openCreateModal}
                className="btn-primary inline-flex items-center space-x-2"
              >
                <FiPlus className="w-4 h-4" />
                <span>Create Section</span>
              </button>
            </div>
            
            {sections.length === 0 ? (
              <div className="bg-white border border-gray-300 rounded-lg shadow-sm">
                <div className="text-center py-12">
                  <FiFolder className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">No sections created yet</p>
                  <button
                    onClick={openCreateModal}
                    className="btn-primary inline-flex items-center space-x-2"
                  >
                    <FiPlus className="w-4 h-4" />
                    <span>Create Section</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sections.map((section) => (
                  <div 
                    key={section._id} 
                    className="bg-white border border-gray-300 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => navigate(`/channel/${channelId}/section/${section._id}`)}
                  >
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div 
                            className="w-10 h-10 rounded-lg flex items-center justify-center text-lg"
                            style={{ 
                              backgroundColor: section.color + '20',
                              color: section.color 
                            }}
                          >
                            {section.icon}
                          </div>
                          <div>
                            <h3 className="font-medium text-gray-900">{section.name}</h3>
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
                        <p className="text-gray-600 text-sm">{section.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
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

      {/* Delete Channel Confirmation Modal */}
      {showDeleteModal && (
        <Modal isOpen={showDeleteModal} onClose={closeDeleteModal}>
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0 w-10 h-10 mx-auto bg-red-100 rounded-full flex items-center justify-center">
                <FiTrash2 className="w-6 h-6 text-red-600" />
              </div>
            </div>
            <div className="text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Delete Channel
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to delete "{channel.name}"? This action cannot be undone and will permanently remove all sections, data, and member access.
              </p>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={closeDeleteModal}
                  className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteChannel();
                    closeDeleteModal();
                  }}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  Delete Channel
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Channel;