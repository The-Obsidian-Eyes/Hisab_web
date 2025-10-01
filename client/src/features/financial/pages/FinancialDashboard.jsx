import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../../../shared/ui/Navbar';
import LoadingSpinner from '../../../shared/ui/LoadingSpinner';
import api from '../../../shared/services/api';
import toast from 'react-hot-toast';
import { 
  FiDollarSign, FiTrendingUp, FiTrendingDown, FiPieChart,
  FiBarChart, FiUsers, FiRefreshCw, FiFileText, FiTarget, FiArrowLeft
} from 'react-icons/fi';

const FinancialDashboard = () => {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const [financialData, setFinancialData] = useState(null);
  const [profitTrend, setProfitTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchDashboardData();
    fetchProfitTrend();
  }, [channelId]);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get(`/financial/dashboard/${channelId}`);
      setFinancialData(response.data.data);
    } catch (error) {
      console.error('Dashboard error:', error);
      toast.error('Failed to fetch dashboard data');
    }
  };

  const fetchProfitTrend = async () => {
    try {
      const response = await api.get(`/financial/profit-trend/${channelId}?months=6`);
      setProfitTrend(response.data.data);
    } catch (error) {
      console.error('Profit trend error:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshDashboard = async () => {
    setRefreshing(true);
    await Promise.all([fetchDashboardData(), fetchProfitTrend()]);
    setRefreshing(false);
    toast.success('Dashboard refreshed');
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

  const getColorClass = (value, type = 'default') => {
    if (type === 'profit') {
      return value >= 0 ? 'text-green-600' : 'text-red-600';
    }
    if (type === 'cash') {
      return value >= 0 ? 'text-green-600' : 'text-red-600';
    }
    return 'text-gray-900';
  };

  const getBackgroundColorClass = (value, type = 'default') => {
    if (type === 'profit') {
      return value >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200';
    }
    if (type === 'cash') {
      return value >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200';
    }
    return 'bg-white border-gray-200';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  if (!financialData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Unable to load dashboard</h1>
            <button onClick={refreshDashboard} className="mt-4 btn-primary">
              <FiRefreshCw className="w-4 h-4 mr-2" />
              Retry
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Financial Dashboard</h1>
              <p className="text-gray-600">Complete financial overview and key metrics</p>
            </div>
            <button 
              onClick={refreshDashboard}
              disabled={refreshing}
              className="btn-primary"
            >
              <FiRefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Key Performance Indicators */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Cash Balance */}
          <div className={`card ${getBackgroundColorClass(financialData.cashBalance, 'cash')}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Cash Balance</p>
                <p className={`text-2xl font-bold ${getColorClass(financialData.cashBalance, 'cash')}`}>
                  {formatCurrency(financialData.cashBalance)}
                </p>
                <p className="text-xs text-gray-500 mt-1">Real-time balance</p>
              </div>
              <FiDollarSign className={`w-8 h-8 ${financialData.cashBalance >= 0 ? 'text-green-500' : 'text-red-500'}`} />
            </div>
          </div>

          {/* Total Equity */}
          <div className="card bg-blue-50 border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Equity</p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency(financialData.totalEffectiveEquity)}
                </p>
                <p className="text-xs text-gray-500 mt-1">Effective equity</p>
              </div>
              <FiPieChart className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          {/* Net Profit/Loss */}
          <div className={`card ${getBackgroundColorClass(financialData.netProfitLoss, 'profit')}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Net Profit/Loss</p>
                <p className={`text-2xl font-bold ${getColorClass(financialData.netProfitLoss, 'profit')}`}>
                  {formatCurrency(financialData.netProfitLoss)}
                </p>
                <p className="text-xs text-gray-500 mt-1">Current period</p>
              </div>
              {financialData.netProfitLoss >= 0 ? 
                <FiTrendingUp className="w-8 h-8 text-green-500" /> :
                <FiTrendingDown className="w-8 h-8 text-red-500" />
              }
            </div>
          </div>

          {/* ROI Percentage */}
          <div className="card bg-purple-50 border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">ROI</p>
                <p className="text-2xl font-bold text-purple-600">
                  {formatPercentage(financialData.roi)}
                </p>
                <p className="text-xs text-gray-500 mt-1">Return on investment</p>
              </div>
              <FiTarget className="w-8 h-8 text-purple-500" />
            </div>
          </div>
        </div>

        {/* Secondary Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Gross Profit */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Gross Profit</p>
                <p className="text-xl font-bold text-gray-900">
                  {formatCurrency(financialData.grossProfit)}
                </p>
                <p className="text-xs text-gray-500 mt-1">Sales - Purchases</p>
              </div>
                              <FiBarChart className="w-5 h-5 text-blue-600" />
            </div>
          </div>

          {/* Total Assets */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Assets</p>
                <p className="text-xl font-bold text-gray-900">
                  {formatCurrency(financialData.totalAssets)}
                </p>
                <p className="text-xs text-gray-500 mt-1">Fixed assets value</p>
              </div>
              <FiFileText className="w-6 h-6 text-purple-500" />
            </div>
          </div>

          {/* Total Sales */}
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Sales</p>
                <p className="text-xl font-bold text-gray-900">
                  {formatCurrency(financialData.totalSales)}
                </p>
                <p className="text-xs text-gray-500 mt-1">Revenue generated</p>
              </div>
              <FiTrendingUp className="w-6 h-6 text-green-500" />
            </div>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Revenue & Costs Breakdown */}
          <div className="card">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Revenue & Costs</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Sales Revenue</span>
                  <span className="text-sm font-bold text-green-600">
                    {formatCurrency(financialData.totalSales)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Interest Income</span>
                  <span className="text-sm font-bold text-green-600">
                    {formatCurrency(financialData.totalInterest)}
                  </span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Total Revenue</span>
                    <span className="text-sm font-bold text-green-600">
                      {formatCurrency(financialData.totalSales + financialData.totalInterest)}
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Purchases (COGS)</span>
                  <span className="text-sm font-bold text-red-600">
                    {formatCurrency(financialData.totalPurchases)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Operating Expenses</span>
                  <span className="text-sm font-bold text-red-600">
                    {formatCurrency(financialData.totalExpenses)}
                  </span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Total Costs</span>
                    <span className="text-sm font-bold text-red-600">
                      {formatCurrency(financialData.totalPurchases + financialData.totalExpenses)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Equity Breakdown */}
          <div className="card">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Equity Structure</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Base Equity</span>
                  <span className="text-sm font-bold text-blue-600">
                    {formatCurrency(financialData.totalBaseEquity)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Additional Contributions</span>
                  <span className="text-sm font-bold text-blue-600">
                    {formatCurrency(financialData.totalEquityContributions)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Retained Earnings</span>
                  <span className={`text-sm font-bold ${getColorClass(financialData.netProfitLoss, 'profit')}`}>
                    {formatCurrency(financialData.netProfitLoss)}
                  </span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Total Effective Equity</span>
                    <span className="text-sm font-bold text-blue-600">
                      {formatCurrency(financialData.totalEffectiveEquity)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Profit Trend Chart */}
        {profitTrend.length > 0 && (
          <div className="card mb-8">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">6-Month Profit Trend</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {profitTrend.map((monthData, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm font-medium text-gray-700">
                        {new Date(monthData.month + '-01').toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'short' 
                        })}
                      </span>
                      <span className="text-xs text-gray-500">
                        Sales: {formatCurrency(monthData.sales)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className="text-sm text-gray-600">
                        Gross: {formatCurrency(monthData.grossProfit)}
                      </span>
                      <span className={`text-sm font-medium ${getColorClass(monthData.netProfit, 'profit')}`}>
                        Net: {formatCurrency(monthData.netProfit)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="card hover:bg-gray-50 transition-colors text-left">
            <div className="flex items-center space-x-3">
              <FiUsers className="w-8 h-8 text-blue-500" />
              <div>
                <h4 className="font-medium text-gray-900">Manage Members</h4>
                <p className="text-sm text-gray-600">View equity & profit shares</p>
              </div>
            </div>
          </button>
          
          <button className="card hover:bg-gray-50 transition-colors text-left">
            <div className="flex items-center space-x-3">
              <FiDollarSign className="w-8 h-8 text-green-500" />
              <div>
                <h4 className="font-medium text-gray-900">Add Transaction</h4>
                <p className="text-sm text-gray-600">Record sales, expenses, etc.</p>
              </div>
            </div>
          </button>
          
          <button className="card hover:bg-gray-50 transition-colors text-left">
            <div className="flex items-center space-x-3">
              <FiFileText className="w-8 h-8 text-purple-500" />
              <div>
                <h4 className="font-medium text-gray-900">Generate Reports</h4>
                <p className="text-sm text-gray-600">P&L, Balance Sheet, etc.</p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default FinancialDashboard;