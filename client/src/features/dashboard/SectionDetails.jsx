import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from "../../shared/ui/Navbar";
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
  const [showAdditionalInvestmentModal, setShowAdditionalInvestmentModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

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
      case 'expenses':
        return {
          ...baseTemplate,
          expenseCategory: 'other'
        };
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
      case 'sales':
        return {
          ...baseTemplate,
          customerName: '',
          customerEmail: '',
          productService: '',
          quantity: 1,
          unitPrice: ''
        };
      case 'purchases':
        return {
          ...baseTemplate,
          supplierName: '',
          supplierEmail: '',
          itemName: '',
          purchaseCategory: 'raw_materials'
        };
      case 'assets':
        return {
          ...baseTemplate,
          assetName: '',
          assetType: 'equipment',
          currentValue: '',
          purchaseDate: new Date().toISOString().split('T')[0],
          depreciationRate: 0
        };
      case 'profit':
        return {
          ...baseTemplate,
          profitType: 'net_profit',
          profitSource: '',
          taxableAmount: ''
        };
      default:
        return baseTemplate;
    }
  };

  useEffect(() => {
    console.log('SectionDetails useEffect triggered with sectionId:', sectionId);
    fetchSectionData();
    fetchEntries();
  }, [sectionId]);

  const fetchSectionData = async () => {
    try {
      // We'll need to get section data from the sections API
      // For now, we'll get it when we fetch entries
    } catch (error) {
      toast.error('Failed to fetch section data');
    }
  };

  const fetchEntries = async () => {
    try {
      console.log('Fetching entries for sectionId:', sectionId, 'channelId:', channelId);
      const response = await api.get(`/business/section/${sectionId}/entries`);
      console.log('Entries response:', response.data);
      setEntries(response.data.entries);
      
      // If we have entries, we can get section info from the first entry
      if (response.data.entries.length > 0) {
        // We'll fetch section separately
        const sectionResponse = await api.get(`/sections/channel/${channelId}`);
        console.log('Section response:', sectionResponse.data);
        const currentSection = sectionResponse.data.find(s => s._id === sectionId);
        console.log('Current section found:', currentSection);
        setSection(currentSection);
      } else {
        // Fetch section info separately
        const sectionResponse = await api.get(`/sections/channel/${channelId}`);
        const currentSection = sectionResponse.data.find(s => s._id === sectionId);
        setSection(currentSection);
      }
    } catch (error) {
      toast.error('Failed to fetch entries');
    } finally {
      setLoading(false);
    }
  };

  const handleEntryFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEntryForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Auto-calculate equity distribution for members
  const calculateEquityDistribution = () => {
    if (section?.type !== 'members') return { 
      suggestedInvestment: 10000, 
      totalExistingInvestment: 0, 
      totalMembers: 0,
      initialEquity: { amount: 0, percentage: 0 },
      currentEquity: { amount: 0, percentage: 0 },
      memberBreakdown: []
    };
    
    const totalExistingInvestment = entries.reduce((sum, entry) => sum + (entry.amount || parseFloat(entry.investmentAmount) || 0), 0);
    const totalMembers = entries.length;
    const suggestedInvestment = totalMembers > 0 ? Math.round(totalExistingInvestment / totalMembers) : 10000;
    
    // Calculate initial vs current equity
    const initialInvestments = entries.filter(entry => entry.equityType === 'initial_investment');
    const additionalInvestments = entries.filter(entry => entry.equityType && entry.equityType !== 'initial_investment');
    
    const initialEquityAmount = initialInvestments.reduce((sum, entry) => sum + (entry.amount || 0), 0);
    const additionalEquityAmount = additionalInvestments.reduce((sum, entry) => sum + (entry.amount || 0), 0);
    const currentEquityAmount = totalExistingInvestment;
    
    const initialEquityPercentage = totalExistingInvestment > 0 ? (initialEquityAmount / totalExistingInvestment) * 100 : 0;
    const currentEquityPercentage = 100; // Total current equity is always 100%
    
    // Member breakdown for detailed view
    const memberBreakdown = entries.map(entry => ({
      name: entry.memberName || entry.title || 'Unknown Member',
      initialAmount: entry.equityType === 'initial_investment' ? (entry.amount || 0) : 0,
      currentAmount: entry.amount || 0,
      currentPercentage: totalExistingInvestment > 0 ? ((entry.amount || 0) / totalExistingInvestment) * 100 : 0,
      equityType: entry.equityType || 'initial_investment'
    }));
    
    return {
      suggestedInvestment,
      totalExistingInvestment,
      totalMembers,
      initialEquity: {
        amount: initialEquityAmount,
        percentage: initialEquityPercentage
      },
      currentEquity: {
        amount: currentEquityAmount,
        percentage: currentEquityPercentage
      },
      memberBreakdown
    };
  };

  // Calculate equity percentage automatically based on investment amount
  const calculateEquityPercentage = (investmentAmount) => {
    if (!investmentAmount || investmentAmount <= 0) return 0;
    
    const calculations = calculateEquityDistribution();
    const totalInvestmentIncludingNew = calculations.totalExistingInvestment + parseFloat(investmentAmount);
    
    if (totalInvestmentIncludingNew <= 0) return 0;
    
    // Formula: (investment amount * 100) / total investment
    const equityPercentage = (parseFloat(investmentAmount) * 100) / totalInvestmentIncludingNew;
    return Math.round(equityPercentage * 100) / 100; // Round to 2 decimal places
  };

  const openCreateModal = () => {
    const template = getEntryTemplate(section?.type);
    
    // Auto-calculate for members section
    if (section?.type === 'members') {
      const calculations = calculateEquityDistribution();
      template.investmentAmount = calculations.suggestedInvestment;
      template.title = 'Member Investment'; // Set default title for members
      template.amount = calculations.suggestedInvestment; // Use investment amount as the main amount
      // Don't pre-set equityPercentage - it will be calculated automatically based on investment amount
    }
    
    setEntryForm(template);
    setEditingEntry(null);
    setShowEntryModal(true);
  };

  const openEditModal = (entry) => {
    setEntryForm({
      title: entry.title,
      description: entry.description || '',
      amount: entry.amount,
      date: entry.date?.split('T')[0],
      paymentMethod: entry.paymentMethod,
      status: entry.status,
      ...entry // Include all entry-specific fields
    });
    setEditingEntry(entry);
    setShowEntryModal(true);
  };

  const closeModal = () => {
    setShowEntryModal(false);
    setEditingEntry(null);
    setEntryForm({});
  };

  const openAdditionalInvestmentModal = (memberEntry) => {
    setSelectedMember(memberEntry);
    setEntryForm({
      title: `${memberEntry.memberName} - Additional Investment`,
      description: 'Additional capital contribution',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'cash',
      status: 'completed',
      memberName: memberEntry.memberName,
      memberEmail: memberEntry.memberEmail,
      equityType: 'additional_capital',
      entryType: 'member_equity'
    });
    setShowAdditionalInvestmentModal(true);
  };

  const closeAdditionalInvestmentModal = () => {
    setShowAdditionalInvestmentModal(false);
    setSelectedMember(null);
    setEntryForm({});
  };

  const handleAdditionalInvestment = async (e) => {
    e.preventDefault();
    
    if (!entryForm.amount || parseFloat(entryForm.amount) <= 0) {
      toast.error('Please enter a valid investment amount');
      return;
    }

    try {
      // Update the existing member's entry by adding to their investment amount
      const currentInvestment = parseFloat(selectedMember.investmentAmount || selectedMember.amount || 0);
      const additionalAmount = parseFloat(entryForm.amount);
      const newTotalInvestment = currentInvestment + additionalAmount;
      
      // Update the member's entry with the new total investment amount
      await api.put(`/business/entries/${selectedMember._id}`, {
        ...selectedMember,
        amount: newTotalInvestment,
        investmentAmount: newTotalInvestment,
        title: `${selectedMember.memberName} - Member Investment`, // Keep original title format
        description: selectedMember.description + 
          (selectedMember.description ? '\n' : '') + 
          `Additional investment of ${formatCurrency(additionalAmount)} added on ${new Date(entryForm.date).toLocaleDateString()}`,
        // Keep all other member fields the same
        memberName: selectedMember.memberName,
        memberEmail: selectedMember.memberEmail,
        memberPhone: selectedMember.memberPhone,
        memberAddress: selectedMember.memberAddress,
        equityType: selectedMember.equityType,
        isFounder: selectedMember.isFounder
      });
      
      toast.success(`Additional investment of ${formatCurrency(additionalAmount)} added to ${selectedMember.memberName}! Total investment is now ${formatCurrency(newTotalInvestment)}`);
      closeAdditionalInvestmentModal();
      fetchEntries(); // Refresh to show updated equity percentages
    } catch (error) {
      console.error('Additional investment error:', error);
      toast.error(error.response?.data?.error || 'Failed to add additional investment');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // For members & equities, generate title automatically
    let finalForm = { ...entryForm };
    if (sectionId === 'members' && !editingEntry) {
      if (!entryForm.memberName?.trim()) {
        toast.error('Member name is required');
        return;
      }
      // Auto-generate title from member name
      finalForm.title = `${entryForm.memberName} - Member Investment`;
    } else {
      // For other sections, title is required
      if (!entryForm.title?.trim() || !entryForm.amount) {
        toast.error('Title and amount are required');
        return;
      }
    }

    if (!finalForm.amount) {
      toast.error('Amount is required');
      return;
    }

    try {
      if (editingEntry) {
        await api.put(`/business/entries/${editingEntry._id}`, finalForm);
        toast.success('Entry updated successfully!');
      } else {
        await api.post('/business/entries', {
          ...finalForm,
          sectionId
        });
        toast.success('Entry created successfully!');
      }
      
      closeModal();
      fetchEntries();
      // Signal channel data update if this is a member section
      if (section?.type === 'members') {
        signalChannelDataUpdate();
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save entry');
    }
  };

  const deleteEntry = async (entryId) => {
    if (!window.confirm('Are you sure you want to delete this entry?')) return;

    try {
      await api.delete(`/business/entries/${entryId}`);
      toast.success('Entry deleted successfully!');
      fetchEntries();
      // Signal channel data update if this is a member section
      if (section?.type === 'members') {
        signalChannelDataUpdate();
      }
    } catch (error) {
      toast.error('Failed to delete entry');
    }
  };

  // Helper function to signal channel data updates
  const signalChannelDataUpdate = () => {
    const eventData = {
      channelId,
      sectionType: section?.type,
      action: 'update',
      timestamp: Date.now()
    };
    
    // Dispatch custom event for same-tab updates
    window.dispatchEvent(new CustomEvent('channelDataUpdated', { detail: eventData }));
    
    // Use localStorage for cross-tab communication
    localStorage.setItem('channelDataUpdated', JSON.stringify(eventData));
    // Clear after a short delay to allow other tabs to read
    setTimeout(() => {
      localStorage.removeItem('channelDataUpdated');
    }, 100);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getSectionIcon = (type) => {
    switch (type) {
      case 'expenses': return '💰';
      case 'members': return '👥';
      case 'sales': return '📈';
      case 'purchases': return '🛒';
      case 'assets': return '🏢';
      case 'profit': return '💎';
      default: return '📁';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'refunded': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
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

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Section Header */}
          <div className="card mb-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => navigate(`/channel/${channelId}`)}
                  className="text-gray-600 hover:text-gray-800 p-2 rounded-lg hover:bg-gray-100"
                >
                  <FiArrowLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center space-x-3">
                  <span className="text-3xl">{section.icon || getSectionIcon(section.type)}</span>
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900">{section.name}</h1>
                    <p className="text-gray-600 capitalize">{section.type} Section</p>
                  </div>
                </div>
              </div>
              
              <button
                onClick={openCreateModal}
                className="btn-primary flex items-center space-x-2"
              >
                <FiPlus className="w-4 h-4" />
                <span>Add Entry</span>
              </button>
            </div>
            
            {section.description && (
              <p className="text-gray-600 mt-4">{section.description}</p>
            )}
          </div>

          {/* Entries Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Entries</p>
                  <p className="text-2xl font-bold text-gray-900">{entries.length}</p>
                </div>
                <FiFileText className="w-8 h-8 text-blue-500" />
              </div>
            </div>
            
            {section.type !== 'members' && (
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Amount</p>
                    <p className={`text-2xl font-bold ${
                      section.type === 'expenses' || section.type === 'purchases' 
                        ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {section.type === 'expenses' || section.type === 'purchases' ? '-' : ''}
                      {formatCurrency(entries.reduce((sum, entry) => sum + entry.amount, 0))}
                    </p>
                    {(section.type === 'expenses' || section.type === 'purchases') && (
                      <p className="text-xs text-red-500 font-medium mt-1">Total Outflow</p>
                    )}
                  </div>
                  <FiDollarSign className={`w-8 h-8 ${
                    section.type === 'expenses' || section.type === 'purchases' 
                      ? 'text-red-500' : 'text-green-500'
                  }`} />
                </div>
              </div>
            )}
            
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
                
                {/* Dynamic Second Card - Skip Additional Investments for members */}
                {section.type !== 'members' && (
                  <div className="card">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600">
                          {section.type === 'expenses' ? 'Average Expense' :
                           section.type === 'sales' ? 'Average Sale' :
                           section.type === 'purchases' ? 'Average Purchase' :
                           section.type === 'assets' ? 'Average Asset Value' :
                           section.type === 'profit' ? 'Average Profit' : 'Average Amount'}
                        </p>
                        <p className="text-xl font-bold text-orange-600">
                          {entries.length > 0 ? formatCurrency(entries.reduce((sum, entry) => sum + (entry.amount || 0), 0) / entries.length) : formatCurrency(0)}
                        </p>
                        <p className="text-sm text-gray-500">
                          {entries.length > 0 ? `Per entry average` : 'No entries yet'}
                        </p>
                      </div>
                      <FiPlus className="w-8 h-8 text-orange-500" />
                    </div>
                  </div>
                )}
                
                {/* Dynamic Third Card */}
                <div className="card">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600">
                        {section.type === 'members' ? 'Current Amount' :
                         section.type === 'expenses' ? 'Highest Expense' :
                         section.type === 'sales' ? 'Best Sale' :
                         section.type === 'purchases' ? 'Largest Purchase' :
                         section.type === 'assets' ? 'Most Valuable Asset' :
                         section.type === 'profit' ? 'Best Profit' : 'Highest Entry'}
                      </p>
                      <p className="text-xl font-bold text-green-600">
                        {section.type === 'members' ? 
                          formatCurrency(entries.reduce((sum, entry) => sum + (entry.amount || 0), 0)) :
                          entries.length > 0 ? formatCurrency(Math.max(...entries.map(entry => entry.amount || 0))) : formatCurrency(0)
                        }
                      </p>
                      <p className="text-sm text-gray-500">
                        {section.type === 'members' ? 'Total equity value' :
                         entries.length > 0 ? 'Single largest entry' : 'No entries yet'}
                      </p>
                    </div>
                    <FiTrendingUp className="w-8 h-8 text-green-500" />
                  </div>
                </div>
              </>
            )}
            
            {section.type !== 'members' && (
              // This month amount for other sections
              <div className="card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">This Month Amount</p>
                    <p className={`text-2xl font-bold ${
                      section.type === 'expenses' || section.type === 'purchases' 
                        ? 'text-red-600' : 'text-blue-600'
                    }`}>
                      {section.type === 'expenses' || section.type === 'purchases' ? '-' : ''}
                      {formatCurrency(entries.filter(entry => {
                        const entryDate = new Date(entry.date);
                        const now = new Date();
                        return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
                      }).reduce((sum, entry) => sum + entry.amount, 0))}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                  <FiTrendingUp className={`w-8 h-8 ${
                    section.type === 'expenses' || section.type === 'purchases' 
                      ? 'text-red-500' : 'text-blue-500'
                  }`} />
                </div>
              </div>
            )}
            
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">This Month Entries</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {entries.filter(entry => {
                      const entryDate = new Date(entry.date);
                      const now = new Date();
                      return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
                    }).length}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {entries.filter(entry => {
                      const entryDate = new Date(entry.date);
                      const now = new Date();
                      return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
                    }).length === 0 ? 'No entries yet' : 
                    entries.filter(entry => {
                      const entryDate = new Date(entry.date);
                      const now = new Date();
                      return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
                    }).length === 1 ? '1 entry' : `${entries.filter(entry => {
                      const entryDate = new Date(entry.date);
                      const now = new Date();
                      return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
                    }).length} entries`}
                  </p>
                </div>
                <FiCalendar className="w-8 h-8 text-orange-500" />
              </div>
            </div>
          </div>

          {/* Entries List */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-6">Entries</h2>
            
            {entries.length === 0 ? (
              <div className="text-center py-12">
                <FiFileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <div className="text-gray-500 text-lg mb-2">No entries yet</div>
                <p className="text-gray-400 mb-6">
                  Start tracking your {section.type} by adding the first entry.
                </p>
                <button
                  onClick={openCreateModal}
                  className="btn-primary inline-flex items-center space-x-2"
                >
                  <FiPlus className="w-4 h-4" />
                  <span>Add First Entry</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {entries.map((entry) => (
                  <div key={entry._id} className="bg-white border border-gray-300 rounded-lg p-4 shadow-sm hover:shadow-md transition-all duration-200 hover:border-gray-400">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-semibold text-gray-900">{entry.title}</h3>
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(entry.status)}`}>
                            {entry.status}
                          </span>
                          {/* Financial Impact Indicator */}
                          {(section.type === 'expenses' || section.type === 'purchases') && (
                            <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800 flex items-center space-x-1">
                              <FiTrendingDown className="w-3 h-3" />
                              <span>Expense</span>
                            </span>
                          )}
                          {(section.type === 'sales' || section.type === 'profit') && (
                            <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 flex items-center space-x-1">
                              <FiTrendingUp className="w-3 h-3" />
                              <span>Income</span>
                            </span>
                          )}
                          <span className={`text-lg font-bold ${
                            section.type === 'expenses' || section.type === 'purchases' 
                              ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {section.type === 'expenses' || section.type === 'purchases' ? '-' : '+'}
                            {formatCurrency(entry.amount)}
                          </span>
                        </div>
                        
                        {entry.description && (
                          <p className="text-gray-600 text-sm mb-2">{entry.description}</p>
                        )}
                        
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <div className="flex items-center space-x-1">
                            <FiCalendar className="w-3 h-3" />
                            <span>{formatDate(entry.date)}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <FiUser className="w-3 h-3" />
                            <span>{entry.createdBy?.username}</span>
                          </div>
                          <span className="capitalize">{entry.paymentMethod}</span>
                        </div>
                        
                        {/* Section-specific fields */}
                        {entry.entryType === 'member_equity' && entry.memberName && (
                          <div className="mt-3 space-y-2">
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                              <div className="flex items-center space-x-2">
                                <span className="text-blue-600 text-lg">👤</span>
                                <span className="text-lg font-bold text-blue-800">{entry.memberName}</span>
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-sm mt-2">
                              <span className="text-gray-700 font-medium">
                                📊 Equity: {entry.equityPercentage ? `${entry.equityPercentage}%` : 'Calculating...'}
                              </span>
                              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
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
                        
                        {entry.entryType === 'sale' && entry.customerName && (
                          <div className="mt-2 text-sm text-gray-600">
                            Customer: {entry.customerName} | {entry.productService}
                          </div>
                        )}
                        
                        {entry.entryType === 'purchase' && entry.supplierName && (
                          <div className="mt-2 text-sm text-gray-600">
                            Supplier: {entry.supplierName} | {entry.itemName}
                          </div>
                        )}
                        
                        {entry.entryType === 'asset' && entry.assetName && (
                          <div className="mt-2 text-sm text-gray-600">
                            Asset: {entry.assetName} ({entry.assetType})
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        {section.type === 'members' && entry.entryType === 'member_equity' && (
                          <button
                            onClick={() => openAdditionalInvestmentModal(entry)}
                            className="text-green-600 hover:text-green-800 p-2 rounded-lg hover:bg-green-50 flex items-center space-x-1"
                            title="Add additional investment"
                          >
                            <FiPlus className="w-4 h-4" />
                            <span className="text-xs font-medium">Add Investment</span>
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(entry)}
                          className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100"
                          title="Edit entry"
                        >
                          <FiEdit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteEntry(entry._id)}
                          className="text-gray-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50"
                          title="Delete entry"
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
      </div>

      {/* Entry Modal */}
      <Modal isOpen={showEntryModal} onClose={closeModal} size="xl">
          <h2 className="text-xl font-semibold mb-6">
            {editingEntry ? 'Edit Entry' : `Add ${section.name} Entry`}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {section.type !== 'members' && (
                <div className="md:col-span-2">
                  <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    id="title"
                    name="title"
                    value={entryForm.title || ''}
                    onChange={handleEntryFormChange}
                    className="input-field"
                    placeholder="Enter entry title"
                    required
                  />
                </div>
              )}

              {section.type !== 'members' && (
                <div>
                  <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                    Amount *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      id="amount"
                      name="amount"
                      value={entryForm.amount || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                  {/* Financial Impact Notice */}
                  {(section.type === 'expenses' || section.type === 'purchases') && (
                    <div className="mt-1 text-xs text-red-600 flex items-center space-x-1">
                      <FiTrendingDown className="w-3 h-3" />
                      <span>💰 This will reduce your total balance</span>
                    </div>
                  )}
                  {(section.type === 'sales' || section.type === 'profit') && (
                    <div className="mt-1 text-xs text-green-600 flex items-center space-x-1">
                      <FiTrendingUp className="w-3 h-3" />
                      <span>💰 This will increase your total balance</span>
                    </div>
                  )}
                </div>
              )}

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

              {/* Section-specific fields */}
              {section.type === 'expenses' && (
                <div className="md:col-span-2">
                  <label htmlFor="expenseCategory" className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    id="expenseCategory"
                    name="expenseCategory"
                    value={entryForm.expenseCategory || 'other'}
                    onChange={handleEntryFormChange}
                    className="input-field"
                  >
                    <option value="office_rent">Office Rent</option>
                    <option value="utilities">Utilities</option>
                    <option value="supplies">Supplies</option>
                    <option value="marketing">Marketing</option>
                    <option value="travel">Travel</option>
                    <option value="meals">Meals</option>
                    <option value="software">Software</option>
                    <option value="equipment">Equipment</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              )}

              {section.type === 'members' && (
                <>
                  {/* Enhanced equity summary for members */}
                  {entries.length > 0 && (
                    <div className="md:col-span-2 mb-4 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-blue-200">
                      <h4 className="text-sm font-medium text-blue-900 mb-3">� Equity Distribution Summary</h4>
                      
                      {/* Equity Overview */}
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">                        
                        <div className="text-center p-2 bg-white rounded-lg">
                          <div className="text-lg font-bold text-green-600">
                            ${(calculateEquityDistribution()?.currentEquity?.amount || 0).toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-600">Current Amount</div>
                          <div className="text-xs text-green-500">100%</div>
                        </div>
                        
                        <div className="text-center p-2 bg-white rounded-lg">
                          <div className="text-lg font-bold text-purple-600">
                            {calculateEquityDistribution()?.totalMembers || 0}
                          </div>
                          <div className="text-xs text-gray-600">Total Members</div>
                        </div>
                        
                        <div className="text-center p-2 bg-white rounded-lg">
                          <div className="text-lg font-bold text-blue-600">
                            ${((calculateEquityDistribution()?.currentEquity?.amount || 0) / Math.max(calculateEquityDistribution()?.totalMembers || 1, 1)).toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-600">Avg. per Member</div>
                          <div className="text-xs text-blue-500">
                            {((100) / Math.max(calculateEquityDistribution()?.totalMembers || 1, 1)).toFixed(1)}%
                          </div>
                        </div>
                        
                        <div className="text-center p-2 bg-white rounded-lg">
                          <div className="text-lg font-bold text-orange-600">
                            ${(((calculateEquityDistribution()?.totalExistingInvestment || 0) / Math.max((calculateEquityDistribution()?.totalMembers || 1), 1)) || 0).toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-600">Avg Investment</div>
                        </div>
                      </div>
                      
                      {/* Member Breakdown */}
                      {(calculateEquityDistribution()?.memberBreakdown?.length || 0) > 0 && (
                        <div className="mt-4">
                          <h5 className="text-xs font-medium text-gray-700 mb-2">👥 Member Breakdown:</h5>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {(calculateEquityDistribution()?.memberBreakdown || []).map((member, index) => (
                              <div key={index} className="flex justify-between items-center text-xs bg-white p-2 rounded">
                                <span className="font-medium text-gray-700">{member.name}</span>
                                <div className="flex space-x-3 text-right">
                                  <span className="text-blue-600">
                                    ${member.currentAmount.toLocaleString()}
                                  </span>
                                  <span className="text-green-600 font-medium min-w-[40px]">
                                    {member.currentPercentage.toFixed(1)}%
                                  </span>
                                  <span className="text-gray-500 text-xs min-w-[60px]">
                                    Member
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div className="mt-3 text-xs text-blue-600 bg-blue-100 p-2 rounded">
                        💡 Equity percentage calculated as: (Investment Amount × 100) ÷ Total Investment
                      </div>
                    </div>
                  )}
                  
                  <div>
                    <label htmlFor="memberName" className="block text-sm font-medium text-gray-700 mb-1">
                      Member Name *
                    </label>
                    <input
                      type="text"
                      id="memberName"
                      name="memberName"
                      value={entryForm.memberName || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="Member's name"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="memberEmail" className="block text-sm font-medium text-gray-700 mb-1">
                      Member Email
                    </label>
                    <input
                      type="email"
                      id="memberEmail"
                      name="memberEmail"
                      value={entryForm.memberEmail || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="member@email.com"
                    />
                  </div>
                  <div>
                    <label htmlFor="memberPhone" className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="memberPhone"
                      name="memberPhone"
                      value={entryForm.memberPhone || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="Phone number"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label htmlFor="memberAddress" className="block text-sm font-medium text-gray-700 mb-1">
                      Address
                    </label>
                    <textarea
                      id="memberAddress"
                      name="memberAddress"
                      value={entryForm.memberAddress || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="Member's address"
                      rows="2"
                    />
                  </div>
                  <div>
                    <label htmlFor="investmentAmount" className="block text-sm font-medium text-gray-700 mb-1">
                      Investment Amount * 
                      <span className="text-xs text-gray-500 ml-1">
                        (Suggested: ${(calculateEquityDistribution()?.suggestedInvestment || 0).toLocaleString()})
                      </span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                      <input
                        type="number"
                        id="investmentAmount"
                        name="investmentAmount"
                        value={entryForm.investmentAmount || ''}
                        onChange={(e) => {
                          handleEntryFormChange(e);
                          // Auto-sync amount field and calculate equity percentage
                          const investmentAmount = e.target.value;
                          const calculatedEquity = calculateEquityPercentage(investmentAmount);
                          setEntryForm(prev => ({ 
                            ...prev, 
                            amount: investmentAmount,
                            equityPercentage: calculatedEquity
                          }));
                        }}
                        className="input-field pl-8"
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Equity Percentage (Auto-calculated)
                    </label>
                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="text-lg font-semibold text-gray-800">
                        {entryForm.investmentAmount ? calculateEquityPercentage(entryForm.investmentAmount).toFixed(2) : '0.00'}%
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Calculated as: (${entryForm.investmentAmount || '0'} × 100) ÷ ${((calculateEquityDistribution()?.totalExistingInvestment || 0) + parseFloat(entryForm.investmentAmount || 0)).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="equityType" className="block text-sm font-medium text-gray-700 mb-1">
                      Equity Type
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
                  <div>
                    <label htmlFor="joinDate" className="block text-sm font-medium text-gray-700 mb-1">
                      Join Date
                    </label>
                    <input
                      type="date"
                      id="joinDate"
                      name="joinDate"
                      value={entryForm.joinDate || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                    />
                  </div>
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        name="isFounder"
                        checked={entryForm.isFounder || false}
                        onChange={(e) => setEntryForm({...entryForm, isFounder: e.target.checked})}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">Founder Member</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        name="votingRights"
                        checked={entryForm.votingRights !== false}
                        onChange={(e) => setEntryForm({...entryForm, votingRights: e.target.checked})}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700">Voting Rights</span>
                    </label>
                  </div>
                </>
              )}

              {section.type === 'sales' && (
                <>
                  <div>
                    <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-1">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      id="customerName"
                      name="customerName"
                      value={entryForm.customerName || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="Customer's name"
                    />
                  </div>
                  <div>
                    <label htmlFor="productService" className="block text-sm font-medium text-gray-700 mb-1">
                      Product/Service
                    </label>
                    <input
                      type="text"
                      id="productService"
                      name="productService"
                      value={entryForm.productService || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="What was sold"
                    />
                  </div>
                </>
              )}

              {section.type === 'purchases' && (
                <>
                  <div>
                    <label htmlFor="supplierName" className="block text-sm font-medium text-gray-700 mb-1">
                      Supplier Name
                    </label>
                    <input
                      type="text"
                      id="supplierName"
                      name="supplierName"
                      value={entryForm.supplierName || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="Supplier's name"
                    />
                  </div>
                  <div>
                    <label htmlFor="itemName" className="block text-sm font-medium text-gray-700 mb-1">
                      Item Name
                    </label>
                    <input
                      type="text"
                      id="itemName"
                      name="itemName"
                      value={entryForm.itemName || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="What was purchased"
                    />
                  </div>
                </>
              )}

              {section.type === 'assets' && (
                <>
                  <div>
                    <label htmlFor="assetName" className="block text-sm font-medium text-gray-700 mb-1">
                      Asset Name *
                    </label>
                    <input
                      type="text"
                      id="assetName"
                      name="assetName"
                      value={entryForm.assetName || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="Asset name"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="assetType" className="block text-sm font-medium text-gray-700 mb-1">
                      Asset Type
                    </label>
                    <select
                      id="assetType"
                      name="assetType"
                      value={entryForm.assetType || 'equipment'}
                      onChange={handleEntryFormChange}
                      className="input-field"
                    >
                      <option value="equipment">Equipment</option>
                      <option value="furniture">Furniture</option>
                      <option value="vehicle">Vehicle</option>
                      <option value="property">Property</option>
                      <option value="technology">Technology</option>
                      <option value="inventory">Inventory</option>
                      <option value="cash">Cash</option>
                      <option value="investment">Investment</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </>
              )}

              {section.type === 'profit' && (
                <>
                  <div>
                    <label htmlFor="profitType" className="block text-sm font-medium text-gray-700 mb-1">
                      Profit Type *
                    </label>
                    <select
                      id="profitType"
                      name="profitType"
                      value={entryForm.profitType || 'net_profit'}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      required
                    >
                      <option value="net_profit">Net Profit</option>
                      <option value="gross_profit">Gross Profit</option>
                      <option value="dividend">Dividend Income</option>
                      <option value="capital_gain">Capital Gain</option>
                      <option value="interest">Interest Income</option>
                      <option value="rental">Rental Income</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="profitSource" className="block text-sm font-medium text-gray-700 mb-1">
                      Profit Source
                    </label>
                    <input
                      type="text"
                      id="profitSource"
                      name="profitSource"
                      value={entryForm.profitSource || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="Source of profit/income"
                    />
                  </div>
                  <div>
                    <label htmlFor="taxableAmount" className="block text-sm font-medium text-gray-700 mb-1">
                      Taxable Amount
                    </label>
                    <input
                      type="number"
                      id="taxableAmount"
                      name="taxableAmount"
                      value={entryForm.taxableAmount || entryForm.amount || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="Taxable amount (default: same as total amount)"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="paymentMethod" className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method
                </label>
                <select
                  id="paymentMethod"
                  name="paymentMethod"
                  value={entryForm.paymentMethod || 'cash'}
                  onChange={handleEntryFormChange}
                  className="input-field"
                >
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="debit_card">Debit Card</option>
                  <option value="cheque">Cheque</option>
                  <option value="online">Online</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  id="status"
                  name="status"
                  value={entryForm.status || 'completed'}
                  onChange={handleEntryFormChange}
                  className="input-field"
                >
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={entryForm.description || ''}
                  onChange={handleEntryFormChange}
                  className="input-field"
                  rows="3"
                  placeholder="Additional notes about this entry"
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
                {editingEntry ? 'Update Entry' : 'Create Entry'}
              </button>
            </div>
          </form>
      </Modal>

      {/* Additional Investment Modal */}
      {showAdditionalInvestmentModal && selectedMember && (
        <Modal isOpen={showAdditionalInvestmentModal} onClose={closeAdditionalInvestmentModal} size="md">
          <div className="bg-white rounded-lg p-6">
            <div className="flex items-center mb-6">
              <div className="flex-shrink-0 w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mr-4">
                <FiPlus className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  Add Additional Investment
                </h3>
                <p className="text-sm text-gray-500">
                  Adding investment for {selectedMember.memberName}
                </p>
              </div>
            </div>
            
            <form onSubmit={handleAdditionalInvestment}>
              <div className="grid grid-cols-1 gap-4">
                {/* Investment Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Investment Amount *
                  </label>
                  <input
                    type="number"
                    name="amount"
                    value={entryForm.amount}
                    onChange={(e) => setEntryForm(prev => ({ ...prev, amount: e.target.value }))}
                    className="input-field"
                    placeholder="Enter additional investment amount"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                {/* Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Investment Date
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={entryForm.date}
                    onChange={(e) => setEntryForm(prev => ({ ...prev, date: e.target.value }))}
                    className="input-field"
                  />
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    name="paymentMethod"
                    value={entryForm.paymentMethod}
                    onChange={(e) => setEntryForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                    className="input-field"
                  >
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="check">Check</option>
                    <option value="digital_wallet">Digital Wallet</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={entryForm.description}
                    onChange={(e) => setEntryForm(prev => ({ ...prev, description: e.target.value }))}
                    className="input-field"
                    rows="2"
                    placeholder="Additional notes about this investment"
                  />
                </div>
              </div>

              {/* Impact Preview */}
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="text-sm font-medium text-blue-900 mb-2">💡 Impact Preview</h4>
                <p className="text-xs text-blue-700">
                  This additional investment will:
                </p>
                <ul className="text-xs text-blue-600 mt-1 space-y-1">
                  <li>• Increase {selectedMember.memberName}'s total investment</li>
                  <li>• Recalculate equity percentages for all members</li>
                  <li>• Update the "Current Amount" in the summary</li>
                  <li>• Create a new entry with "Additional Capital" type</li>
                </ul>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={closeAdditionalInvestmentModal}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  Add Investment
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SectionDetails;