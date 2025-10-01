import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../../shared/ui/Navbar';
import LoadingSpinner from '../../shared/ui/LoadingSpinner';
import Modal from '../../shared/ui/Modal';
import api from '../../shared/services/api';
import toast from 'react-hot-toast';
import { 
  FiPlus, FiEdit3, FiTrash2, FiArrowLeft, FiTrendingUp, FiTrendingDown,
  FiDollarSign, FiCalendar, FiUser, FiTag, FiFileText
} from 'react-icons/fi';

const SectionDetails = () => {
  const { channelId, sectionId } = useParams();
  const navigate = useNavigate();
  const [section, setSection] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [entryForm, setEntryForm] = useState({});

  // Entry form templates based on section type
  const getEntryTemplate = (sectionType) => {
    const baseTemplate = {
      title: '',
      description: '',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'cash',
      status: 'completed',
      tags: []
    };

    switch (sectionType) {
      case 'members':
        return {
          ...baseTemplate,
          memberName: '',
          memberEmail: '',
          memberPhone: '',
          memberAddress: '',
          equityPercentage: '',
          investmentAmount: '',
          equityType: 'initial_investment',
          isFounder: false,
          joinDate: new Date().toISOString().split('T')[0],
          votingRights: true
        };
      default:
        return baseTemplate;
    }
  };

  useEffect(() => {
    fetchData();
  }, [sectionId]);

  const fetchData = async () => {
    try {
      // Fetch entries
      const entriesResponse = await api.get(`/business/section/${sectionId}/entries`);
      setEntries(entriesResponse.data.entries || []);
      
      // Fetch section info
      const sectionsResponse = await api.get(`/sections/channel/${channelId}`);
      const currentSection = sectionsResponse.data.find(s => s._id === sectionId);
      setSection(currentSection);
      
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load section data');
    } finally {
      setLoading(false);
    }
  };

  // Simple equity calculation for members
  const calculateMemberStats = () => {
    if (section?.type !== 'members') return { totalInvestment: 0, totalMembers: 0, avgInvestment: 0 };
    
    const totalInvestment = entries.reduce((sum, entry) => sum + (entry.amount || 0), 0);
    const totalMembers = entries.length;
    const avgInvestment = totalMembers > 0 ? totalInvestment / totalMembers : 0;
    
    return { totalInvestment, totalMembers, avgInvestment };
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const openCreateModal = () => {
    const template = getEntryTemplate(section?.type);
    setEntryForm(template);
    setEditingEntry(null);
    setShowEntryModal(true);
  };

  const closeModal = () => {
    setShowEntryModal(false);
    setEditingEntry(null);
    setEntryForm({});
  };

  const handleEntryFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEntryForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleEntrySubmit = async (e) => {
    e.preventDefault();
    
    try {
      const submitData = {
        ...entryForm,
        section: sectionId,
        channel: channelId,
        entryType: section.type === 'members' ? 'member_equity' : 'expense'
      };

      if (editingEntry) {
        await api.put(`/business/entry/${editingEntry._id}`, submitData);
        toast.success('Entry updated successfully');
      } else {
        await api.post('/business/entry', submitData);
        toast.success('Entry created successfully');
      }

      closeModal();
      fetchData();
    } catch (error) {
      console.error('Error saving entry:', error);
      toast.error('Failed to save entry');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  if (!section) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Section not found</h1>
            <button
              onClick={() => navigate(`/channel/${channelId}`)}
              className="mt-4 btn-primary"
            >
              Back to Channel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Calculate statistics
  const totalAmount = entries.reduce((sum, entry) => sum + (entry.amount || 0), 0);
  const thisMonthEntries = entries.filter(entry => {
    const entryDate = new Date(entry.date);
    const now = new Date();
    return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
  }).length;

  const memberStats = calculateMemberStats();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(`/channel/${channelId}`)}
                className="flex items-center text-gray-600 hover:text-gray-900"
              >
                <FiArrowLeft className="w-5 h-5 mr-2" />
                Back to Channel
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {section.icon} {section.name}
                </h1>
                <p className="text-gray-600">{section.description}</p>
              </div>
            </div>
            <button onClick={openCreateModal} className="btn-primary">
              <FiPlus className="w-4 h-4 mr-2" />
              Add {section.type === 'members' ? 'Member' : 'Entry'}
            </button>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Entries</p>
                <p className="text-2xl font-bold text-gray-900">{entries.length}</p>
              </div>
              <FiFileText className="w-8 h-8 text-blue-500" />
            </div>
          </div>
          
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Amount</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(totalAmount)}
                </p>
              </div>
              <FiDollarSign className="w-8 h-8 text-green-500" />
            </div>
          </div>

          {section.type === 'members' && (
            <>
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Initial Amount</p>
                    <p className="text-xl font-bold text-blue-600">
                      {formatCurrency(entries.filter(entry => entry.equityType === 'initial_investment' || !entry.equityType).reduce((sum, entry) => sum + (entry.amount || 0), 0))}
                    </p>
                    <p className="text-sm text-gray-500">
                      Base investments
                    </p>
                  </div>
                  <FiDollarSign className="w-8 h-8 text-blue-500" />
                </div>
              </div>
              
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Current Amount</p>
                    <p className="text-xl font-bold text-green-600">
                      {formatCurrency(memberStats.totalInvestment)}
                    </p>
                    <p className="text-sm text-gray-500">
                      Total equity value
                    </p>
                  </div>
                  <FiTrendingUp className="w-8 h-8 text-green-500" />
                </div>
              </div>
            </>
          )}
          
          {section.type !== 'members' && (
            <>
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Average Amount</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(entries.length > 0 ? totalAmount / entries.length : 0)}
                    </p>
                  </div>
                  <FiTrendingUp className="w-8 h-8 text-purple-500" />
                </div>
              </div>
              
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">This Month</p>
                    <p className="text-2xl font-bold text-gray-900">{thisMonthEntries}</p>
                  </div>
                  <FiCalendar className="w-8 h-8 text-orange-500" />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Members Summary for members section */}
        {section.type === 'members' && entries.length > 0 && (
          <div className="card mb-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Member Investment Summary</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-3 gap-6 text-center">
                <div>
                  <p className="text-2xl font-bold text-blue-600">{formatCurrency(memberStats.totalInvestment)}</p>
                  <p className="text-sm text-gray-600">Total Investment</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-600">{memberStats.totalMembers}</p>
                  <p className="text-sm text-gray-600">Total Members</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-purple-600">{formatCurrency(memberStats.avgInvestment)}</p>
                  <p className="text-sm text-gray-600">Average Investment</p>
                </div>
              </div>
              <div className="mt-4 text-center text-sm text-gray-500">
                Equity percentages calculated as: (Investment Amount × 100) ÷ Total Investment
              </div>
            </div>
          </div>
        )}

        {/* Entries List */}
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              {section.type === 'members' ? 'Members' : 'Recent Entries'}
            </h3>
          </div>
          
          {entries.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-gray-500">
                No {section.type === 'members' ? 'members' : 'entries'} found. 
                Add your first {section.type === 'members' ? 'member' : 'entry'} to get started.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {entries.map((entry) => (
                <div key={entry._id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center">
                        <h4 className="text-sm font-medium text-gray-900">{entry.title}</h4>
                      </div>
                      {entry.description && (
                        <p className="text-sm text-gray-600 mt-1">{entry.description}</p>
                      )}
                      
                      <div className="flex items-center mt-2 text-xs text-gray-500 space-x-4">
                        <span>{formatDate(entry.date)}</span>
                        <span className="capitalize">{entry.paymentMethod}</span>
                      </div>
                      
                      {/* Member-specific information */}
                      {entry.entryType === 'member_equity' && entry.memberName && (
                        <div className="mt-2 space-y-1">
                          <div className="text-sm text-gray-700 font-medium">
                            👤 Member: {entry.memberName}
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-600">
                              📊 Equity: {entry.amount && memberStats.totalInvestment ? 
                                `${((entry.amount / memberStats.totalInvestment) * 100).toFixed(1)}%` : 
                                'Calculating...'}
                            </span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              entry.equityType === 'initial_investment' 
                                ? 'bg-blue-100 text-blue-700' 
                                : 'bg-green-100 text-green-700'
                            }`}>
                              {entry.equityType === 'initial_investment' ? '🏗️ Initial' : 
                               entry.equityType === 'additional_capital' ? '💰 Additional' :
                               entry.equityType === 'sweat_equity' ? '💪 Sweat' :
                               entry.equityType === 'reinvestment' ? '🔄 Reinvest' : '📈 Other'}
                            </span>
                          </div>
                          {entry.memberEmail && (
                            <div className="text-xs text-gray-500">
                              ✉️ {entry.memberEmail}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <div className="text-right ml-4">
                      <p className="text-lg font-medium text-gray-900">
                        {formatCurrency(entry.amount)}
                      </p>
                      <div className="flex space-x-2 mt-2">
                        <button
                          onClick={() => {/* Edit functionality */}}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <FiEdit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {/* Delete functionality */}}
                          className="text-red-600 hover:text-red-800"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Entry Modal */}
      <Modal
        isOpen={showEntryModal}
        onClose={closeModal}
        title={`${editingEntry ? 'Edit' : 'Add'} ${section.type === 'members' ? 'Member' : 'Entry'}`}
      >
        <form onSubmit={handleEntrySubmit} className="space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              {section.type === 'members' ? 'Member Name' : 'Title'} *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={entryForm.title || ''}
              onChange={handleEntryFormChange}
              className="input-field"
              placeholder={section.type === 'members' ? "Member's name" : "Entry title"}
              required
            />
          </div>

          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
              {section.type === 'members' ? 'Investment Amount' : 'Amount'} *
            </label>
            <input
              type="number"
              id="amount"
              name="amount"
              value={entryForm.amount || ''}
              onChange={handleEntryFormChange}
              className="input-field"
              placeholder="0.00"
              step="0.01"
              min="0"
              required
            />
          </div>

          {section.type === 'members' && (
            <>
              <div>
                <label htmlFor="memberEmail" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  id="memberEmail"
                  name="memberEmail"
                  value={entryForm.memberEmail || ''}
                  onChange={handleEntryFormChange}
                  className="input-field"
                  placeholder="member@example.com"
                />
              </div>

              <div>
                <label htmlFor="equityType" className="block text-sm font-medium text-gray-700 mb-1">
                  Investment Type
                </label>
                <select
                  id="equityType"
                  name="equityType"
                  value={entryForm.equityType || 'initial_investment'}
                  onChange={handleEntryFormChange}
                  className="input-field"
                >
                  <option value="initial_investment">Initial Investment</option>
                  <option value="additional_capital">Additional Capital</option>
                  <option value="sweat_equity">Sweat Equity</option>
                  <option value="reinvestment">Reinvestment</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              value={entryForm.description || ''}
              onChange={handleEntryFormChange}
              className="input-field"
              placeholder="Optional description"
              rows="3"
            />
          </div>

          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
              Date *
            </label>
            <input
              type="date"
              id="date"
              name="date"
              value={entryForm.date || ''}
              onChange={handleEntryFormChange}
              className="input-field"
              required
            />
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
              {editingEntry ? 'Update' : 'Create'} {section.type === 'members' ? 'Member' : 'Entry'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SectionDetails;