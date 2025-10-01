import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../../../shared/ui/Navbar';
import LoadingSpinner from '../../../shared/ui/LoadingSpinner';
import Modal from '../../../shared/ui/Modal';
import api from '../../../shared/services/api';
import toast from 'react-hot-toast';
import { 
  FiPlus, FiEdit3, FiTrash2, FiFilter, FiDownload, 
  FiTrendingUp, FiTrendingDown, FiDollarSign, FiCalendar,
  FiTag, FiFileText, FiUser, FiSearch, FiChevronDown, FiArrowLeft
} from 'react-icons/fi';

const TransactionManagement = () => {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [filters, setFilters] = useState({
    type: '',
    memberId: '',
    startDate: '',
    endDate: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  });

  const [transactionForm, setTransactionForm] = useState({
    type: 'sale',
    amount: '',
    description: '',
    memberId: '',
    category: '',
    date: new Date().toISOString().split('T')[0]
  });

  const transactionTypes = [
    { value: 'sale', label: 'Sale', icon: FiTrendingUp, color: 'green' },
    { value: 'purchase', label: 'Purchase', icon: FiTrendingDown, color: 'blue' },
    { value: 'expense', label: 'Expense', icon: FiTrendingDown, color: 'red' },
    { value: 'asset', label: 'Asset', icon: FiDollarSign, color: 'purple' },
    { value: 'interest', label: 'Interest', icon: FiTrendingUp, color: 'orange' },
    { value: 'equity', label: 'Equity', icon: FiUser, color: 'indigo' },
    { value: 'cash', label: 'Cash Flow', icon: FiDollarSign, color: 'cyan' }
  ];

  useEffect(() => {
    fetchTransactions();
    fetchMembers();
  }, [channelId, filters, pagination.page]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      });
      
      const response = await api.get(`/financial/transactions/${channelId}?${params}`);
      console.log('Transactions API Response:', response.data);
      
      if (response.data && response.data.success) {
        const transactions = response.data.data || [];
        console.log('Processed transactions:', transactions);
        setTransactions(Array.isArray(transactions) ? transactions : []);
        setPagination(prev => ({
          ...prev,
          total: transactions.length,
          totalPages: Math.ceil(transactions.length / prev.limit)
        }));
      } else {
        console.log('No successful response, setting empty transactions');
        setTransactions([]);
      }
    } catch (error) {
      console.error('Fetch transactions error:', error);
      setError('Failed to load transactions. Please try again.');
      setTransactions([]);
      toast.error('Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await api.get(`/financial/members/${channelId}`);
      console.log('Members API Response:', response.data);
      if (response.data && response.data.data) {
        setMembers(response.data.data.members || []);
      } else if (response.data && Array.isArray(response.data)) {
        setMembers(response.data);
      } else {
        setMembers([]);
      }
    } catch (error) {
      console.error('Fetch members error:', error);
      setMembers([]);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const getTransactionTypeInfo = (type) => {
    return transactionTypes.find(t => t.value === type) || transactionTypes[0];
  };

  const getTransactionImpact = (transaction) => {
    const typeInfo = getTransactionTypeInfo(transaction.type);
    const isPositive = ['sale', 'interest'].includes(transaction.type);
    return {
      isPositive,
      icon: typeInfo.icon,
      color: typeInfo.color,
      label: typeInfo.label
    };
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      type: '',
      memberId: '',
      startDate: '',
      endDate: '',
      search: ''
    });
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleTransactionFormChange = (e) => {
    const { name, value } = e.target;
    setTransactionForm(prev => ({ ...prev, [name]: value }));
  };

  const openCreateModal = () => {
    setTransactionForm({
      type: 'sale',
      amount: '',
      description: '',
      memberId: '',
      category: '',
      date: new Date().toISOString().split('T')[0]
    });
    setEditingTransaction(null);
    setShowTransactionModal(true);
  };

  const openEditModal = (transaction) => {
    setTransactionForm({
      type: transaction.type,
      amount: Math.abs(transaction.amount),
      description: transaction.description,
      memberId: transaction.memberId || '',
      category: transaction.category || '',
      date: new Date(transaction.date).toISOString().split('T')[0]
    });
    setEditingTransaction(transaction);
    setShowTransactionModal(true);
  };

  const closeModal = () => {
    setShowTransactionModal(false);
    setEditingTransaction(null);
    setTransactionForm({
      type: 'sale',
      amount: '',
      description: '',
      memberId: '',
      category: '',
      date: new Date().toISOString().split('T')[0]
    });
  };

  const handleTransactionSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const submitData = {
        ...transactionForm,
        amount: parseFloat(transactionForm.amount),
        memberId: transactionForm.memberId || null
      };

      if (editingTransaction) {
        await api.put(`/financial/transactions/${channelId}/${editingTransaction.id}`, submitData);
        toast.success('Transaction updated successfully');
      } else {
        await api.post(`/financial/transactions/${channelId}`, submitData);
        toast.success('Transaction added successfully');
      }

      closeModal();
      fetchTransactions();
    } catch (error) {
      console.error('Save transaction error:', error);
      toast.error(error.response?.data?.error || 'Failed to save transaction');
    }
  };

  const handleDeleteTransaction = async (transaction) => {
    if (!confirm(`Are you sure you want to delete this ${transaction.type} transaction?`)) {
      return;
    }

    try {
      await api.delete(`/financial/transactions/${channelId}/${transaction.id}`);
      toast.success('Transaction deleted successfully');
      fetchTransactions();
    } catch (error) {
      console.error('Delete transaction error:', error);
      toast.error(error.response?.data?.error || 'Failed to delete transaction');
    }
  };

  const exportTransactions = async () => {
    try {
      const params = new URLSearchParams(filters);
      const response = await api.get(`/financial/transactions/${channelId}/export?${params}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `transactions-${channelId}-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Transactions exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export transactions');
    }
  };

  if (loading && transactions.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="mb-4">
            <button
              onClick={() => navigate(`/channel/${channelId}`)}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
            >
              <FiArrowLeft className="w-4 h-4 mr-2" />
              Back to Channel
            </button>
          </div>
          <div className="flex items-center justify-center min-h-96">
            <LoadingSpinner size="xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="mb-4">
            <button
              onClick={() => navigate(`/channel/${channelId}`)}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors duration-200"
            >
              <FiArrowLeft className="w-4 h-4 mr-2" />
              Back to Channel
            </button>
          </div>
          <div className="text-center py-12">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Transactions</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={() => {
                setError(null);
                fetchTransactions();
              }}
              className="btn-primary"
            >
              Try Again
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Transaction Management</h1>
              <p className="text-gray-600">Track all financial transactions</p>
            </div>
            <div className="flex space-x-3">
              <button onClick={exportTransactions} className="btn-secondary">
                <FiDownload className="w-4 h-4 mr-2" />
                Export
              </button>
              <button onClick={openCreateModal} className="btn-primary">
                <FiPlus className="w-4 h-4 mr-2" />
                Add Transaction
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="card mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Filters</h3>
              <button onClick={clearFilters} className="text-sm text-blue-600 hover:text-blue-800">
                Clear All
              </button>
            </div>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Search
                </label>
                <div className="relative">
                  <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    name="search"
                    value={filters.search}
                    onChange={handleFilterChange}
                    className="input-field pl-10"
                    placeholder="Search transactions..."
                  />
                </div>
              </div>

              {/* Type Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type
                </label>
                <select
                  name="type"
                  value={filters.type}
                  onChange={handleFilterChange}
                  className="input-field"
                >
                  <option value="">All Types</option>
                  {transactionTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Member Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Member
                </label>
                <select
                  name="memberId"
                  value={filters.memberId}
                  onChange={handleFilterChange}
                  className="input-field"
                >
                  <option value="">All Members</option>
                  <option value="system">System</option>
                  {members.map(memberData => (
                    <option key={memberData.member.id} value={memberData.member.id}>
                      {memberData.member.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  name="startDate"
                  value={filters.startDate}
                  onChange={handleFilterChange}
                  className="input-field"
                />
              </div>

              {/* End Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  name="endDate"
                  value={filters.endDate}
                  onChange={handleFilterChange}
                  className="input-field"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Transactions List */}
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">
                Transactions ({pagination.total})
              </h3>
              {loading && <LoadingSpinner size="sm" />}
            </div>
          </div>

          {transactions.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <FiFileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No transactions found. Add your first transaction to get started.</p>
              <button onClick={openCreateModal} className="btn-primary">
                <FiPlus className="w-4 h-4 mr-2" />
                Add First Transaction
              </button>
            </div>
          ) : (
            <>
              <div className="divide-y divide-gray-200">
                {transactions.map((transaction) => {
                  const impact = getTransactionImpact(transaction);
                  const Icon = impact.icon;
                  const member = members.find(m => m.member.id === transaction.memberId);
                  
                  return (
                    <div key={transaction.id} className="px-6 py-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 flex-1">
                          {/* Transaction Icon */}
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-${impact.color}-100`}>
                            <Icon className={`w-5 h-5 text-${impact.color}-600`} />
                          </div>

                          {/* Transaction Details */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-3 mb-1">
                              <h4 className="text-sm font-medium text-gray-900 truncate">
                                {transaction.description || `${impact.label} Transaction`}
                              </h4>
                              <span className={`px-2 py-1 text-xs rounded-full bg-${impact.color}-100 text-${impact.color}-800`}>
                                {impact.label}
                              </span>
                            </div>
                            
                            <div className="flex items-center space-x-4 text-sm text-gray-600">
                              <div className="flex items-center">
                                <FiCalendar className="w-4 h-4 mr-1" />
                                {new Date(transaction.date).toLocaleDateString()}
                              </div>
                              
                              {member && (
                                <div className="flex items-center">
                                  <FiUser className="w-4 h-4 mr-1" />
                                  {member.member.name}
                                </div>
                              )}
                              
                              {transaction.category && (
                                <div className="flex items-center">
                                  <FiTag className="w-4 h-4 mr-1" />
                                  {transaction.category}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Amount */}
                          <div className="text-right">
                            <p className={`text-lg font-semibold ${
                              impact.isPositive ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {impact.isPositive ? '+' : '-'}{formatCurrency(Math.abs(transaction.amount))}
                            </p>
                            <p className="text-xs text-gray-500">
                              {new Date(transaction.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex space-x-2 ml-4">
                          <button
                            onClick={() => openEditModal(transaction)}
                            className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Transaction"
                          >
                            <FiEdit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteTransaction(transaction)}
                            className="p-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Transaction"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-700">
                      Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                      {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                      {pagination.total} transactions
                    </p>
                    
                    <div className="flex space-x-2">
                      <button
                        onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                        disabled={pagination.page === 1}
                        className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      <span className="px-3 py-2 text-sm text-gray-700">
                        Page {pagination.page} of {pagination.totalPages}
                      </span>
                      <button
                        onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                        disabled={pagination.page === pagination.totalPages}
                        className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Add/Edit Transaction Modal */}
      <Modal
        isOpen={showTransactionModal}
        onClose={closeModal}
        title={`${editingTransaction ? 'Edit' : 'Add'} Transaction`}
      >
        <form onSubmit={handleTransactionSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
                Transaction Type *
              </label>
              <select
                id="type"
                name="type"
                value={transactionForm.type}
                onChange={handleTransactionFormChange}
                className="input-field"
                required
              >
                {transactionTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                Amount *
              </label>
              <input
                type="number"
                id="amount"
                name="amount"
                value={transactionForm.amount}
                onChange={handleTransactionFormChange}
                className="input-field"
                placeholder="0.00"
                step="0.01"
                min="0"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description *
            </label>
            <input
              type="text"
              id="description"
              name="description"
              value={transactionForm.description}
              onChange={handleTransactionFormChange}
              className="input-field"
              placeholder="Transaction description"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="memberId" className="block text-sm font-medium text-gray-700 mb-1">
                Associated Member
              </label>
              <select
                id="memberId"
                name="memberId"
                value={transactionForm.memberId}
                onChange={handleTransactionFormChange}
                className="input-field"
              >
                <option value="">System Transaction</option>
                {members.map(memberData => (
                  <option key={memberData.member.id} value={memberData.member.id}>
                    {memberData.member.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <input
                type="text"
                id="category"
                name="category"
                value={transactionForm.category}
                onChange={handleTransactionFormChange}
                className="input-field"
                placeholder="Optional category"
              />
            </div>
          </div>

          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
              Transaction Date *
            </label>
            <input
              type="date"
              id="date"
              name="date"
              value={transactionForm.date}
              onChange={handleTransactionFormChange}
              className="input-field"
              required
            />
          </div>

          {/* Transaction Type Info */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-blue-900 mb-2">Transaction Impact</h4>
            <p className="text-xs text-blue-700">
              {transactionForm.type === 'sale' && 'Increases business revenue and profit'}
              {transactionForm.type === 'purchase' && 'Records business purchases and inventory'}
              {transactionForm.type === 'expense' && 'Reduces profit through operational costs'}
              {transactionForm.type === 'asset' && 'Records business asset acquisitions'}
              {transactionForm.type === 'interest' && 'Increases profit through interest income'}
              {transactionForm.type === 'equity' && 'Records member equity contributions'}
              {transactionForm.type === 'cash' && 'Records cash flow movements'}
            </p>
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
              {editingTransaction ? 'Update' : 'Add'} Transaction
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TransactionManagement;