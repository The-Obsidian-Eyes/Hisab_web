import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import api from '../utils/api';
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
      const response = await api.get(`/business/section/${sectionId}/entries`);
      setEntries(response.data.entries);
      
      // If we have entries, we can get section info from the first entry
      if (response.data.entries.length > 0) {
        // We'll fetch section separately
        const sectionResponse = await api.get(`/sections/channel/${channelId}`);
        const currentSection = sectionResponse.data.find(s => s._id === sectionId);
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

  const openCreateModal = () => {
    setEntryForm(getEntryTemplate(section?.type));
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!entryForm.title?.trim() || !entryForm.amount) {
      toast.error('Title and amount are required');
      return;
    }

    try {
      if (editingEntry) {
        await api.put(`/business/entries/${editingEntry._id}`, entryForm);
        toast.success('Entry updated successfully!');
      } else {
        await api.post('/business/entries', {
          ...entryForm,
          sectionId
        });
        toast.success('Entry created successfully!');
      }
      
      closeModal();
      fetchEntries();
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
    } catch (error) {
      toast.error('Failed to delete entry');
    }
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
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
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(entries.reduce((sum, entry) => sum + entry.amount, 0))}
                  </p>
                </div>
                <FiDollarSign className="w-8 h-8 text-green-500" />
              </div>
            </div>
            
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Average Amount</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(entries.length > 0 ? entries.reduce((sum, entry) => sum + entry.amount, 0) / entries.length : 0)}
                  </p>
                </div>
                <FiTrendingUp className="w-8 h-8 text-purple-500" />
              </div>
            </div>
            
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">This Month</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {entries.filter(entry => {
                      const entryDate = new Date(entry.date);
                      const now = new Date();
                      return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
                    }).length}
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
                  <div key={entry._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-semibold text-gray-900">{entry.title}</h3>
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(entry.status)}`}>
                            {entry.status}
                          </span>
                          <span className="text-lg font-bold text-green-600">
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
                          <div className="mt-2 text-sm text-gray-600">
                            Member: {entry.memberName} {entry.equityPercentage && `(${entry.equityPercentage}%)`}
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
      <Modal isOpen={showEntryModal} onClose={closeModal} size="lg">
        <div className="p-6">
          <h2 className="text-xl font-semibold mb-6">
            {editingEntry ? 'Edit Entry' : `Add ${section.name} Entry`}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                  Amount *
                </label>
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
                    </label>
                    <input
                      type="number"
                      id="investmentAmount"
                      name="investmentAmount"
                      value={entryForm.investmentAmount || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="0.00"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="equityPercentage" className="block text-sm font-medium text-gray-700 mb-1">
                      Equity Percentage *
                    </label>
                    <input
                      type="number"
                      id="equityPercentage"
                      name="equityPercentage"
                      value={entryForm.equityPercentage || ''}
                      onChange={handleEntryFormChange}
                      className="input-field"
                      placeholder="0"
                      min="0"
                      max="100"
                      step="0.01"
                      required
                    />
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
        </div>
      </Modal>
    </div>
  );
};

export default SectionDetails;