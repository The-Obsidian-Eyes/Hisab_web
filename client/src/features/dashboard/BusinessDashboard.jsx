import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import Navbar from "../../shared/ui/Navbar";
import LoadingSpinner from "../../shared/ui/LoadingSpinner";
import api from "../../shared/services/api";
import toast from 'react-hot-toast';
import { 
  FiDollarSign, FiTrendingUp, FiTrendingDown, FiUsers, 
  FiPieChart, FiBarChart, FiArrowUp, FiArrowDown 
} from 'react-icons/fi';

const BusinessDashboard = () => {
  const { channelId } = useParams();
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('6months');

  useEffect(() => {
    fetchBusinessData();
  }, [channelId, period]);

  const fetchBusinessData = async () => {
    try {
      const [summaryResponse, analyticsResponse] = await Promise.all([
        api.get(`/business/${channelId}/summary`),
        api.get(`/business/${channelId}/analytics?period=${period}`)
      ]);
      
      setSummary(summaryResponse.data);
      setAnalytics(analyticsResponse.data);
    } catch (error) {
      toast.error('Failed to fetch business data');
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

  const getChangeIcon = (value) => {
    if (value > 0) return <FiArrowUp className="w-4 h-4 text-green-500" />;
    if (value < 0) return <FiArrowDown className="w-4 h-4 text-red-500" />;
    return null;
  };

  const getMetricColor = (type) => {
    switch (type) {
      case 'revenue': return 'text-green-600 bg-green-50';
      case 'expenses': return 'text-red-600 bg-red-50';
      case 'profit': return 'text-blue-600 bg-blue-50';
      case 'assets': return 'text-purple-600 bg-purple-50';
      case 'equity': return 'text-orange-600 bg-orange-50';
      default: return 'text-gray-600 bg-gray-50';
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
        <div className="px-4 py-6 sm:px-0">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Business Dashboard</h1>
            
            <div className="flex items-center space-x-4">
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="input-field max-w-xs"
              >
                <option value="1month">Last Month</option>
                <option value="3months">Last 3 Months</option>
                <option value="6months">Last 6 Months</option>
                <option value="1year">Last Year</option>
              </select>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatCurrency(summary?.summary?.revenue)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Profit Margin: {summary?.metrics?.profitMargin}%
                  </p>
                </div>
                <div className="p-3 bg-green-50 rounded-full">
                  <FiTrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Expenses</p>
                  <p className="text-2xl font-bold text-red-600">
                    {formatCurrency(summary?.summary?.expenses)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Expense Ratio: {summary?.metrics?.expenseRatio}%
                  </p>
                </div>
                <div className="p-3 bg-red-50 rounded-full">
                  <FiTrendingDown className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Net Profit</p>
                  <p className={`text-2xl font-bold ${ 
                    (summary?.summary?.netProfit || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formatCurrency(summary?.summary?.netProfit)}
                  </p>
                  <div className="flex items-center mt-1">
                    {getChangeIcon(summary?.summary?.netProfit)}
                    <span className="text-xs text-gray-500 ml-1">vs last period</span>
                  </div>
                </div>
                <div className="p-3 bg-blue-50 rounded-full">
                  <FiDollarSign className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Assets</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {formatCurrency(summary?.summary?.assets)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Current valuation
                  </p>
                </div>
                <div className="p-3 bg-purple-50 rounded-full">
                  <FiPieChart className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>

            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Member Equity</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {formatCurrency(summary?.summary?.equity)}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {summary?.summary?.memberCount} members
                  </p>
                </div>
                <div className="p-3 bg-orange-50 rounded-full">
                  <FiUsers className="w-6 h-6 text-orange-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Charts and Breakdowns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Expense Breakdown */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-6">Expense Breakdown</h2>
              {analytics?.expenseBreakdown?.length > 0 ? (
                <div className="space-y-4">
                  {analytics.expenseBreakdown.map((expense, index) => (
                    <div key={expense._id} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-4 h-4 rounded"
                          style={{ 
                            backgroundColor: `hsl(${index * 45}, 70%, 60%)` 
                          }}
                        />
                        <span className="capitalize font-medium">
                          {expense._id?.replace('_', ' ') || 'Other'}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{formatCurrency(expense.total)}</div>
                        <div className="text-xs text-gray-500">{expense.count} entries</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FiBarChart3 className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p>No expense data available</p>
                </div>
              )}
            </div>

            {/* Top Customers */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-6">Top Customers</h2>
              {analytics?.topCustomers?.length > 0 ? (
                <div className="space-y-4">
                  {analytics.topCustomers.slice(0, 8).map((customer, index) => (
                    <div key={customer._id} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-xs font-semibold text-blue-600">
                            {index + 1}
                          </span>
                        </div>
                        <span className="font-medium">
                          {customer._id || 'Anonymous Customer'}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{formatCurrency(customer.total)}</div>
                        <div className="text-xs text-gray-500">{customer.count} orders</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FiUsers className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p>No customer data available</p>
                </div>
              )}
            </div>
          </div>

          {/* Profit & Income and Member Equity Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Profit Breakdown */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-6">Profit & Income Sources</h2>
              {analytics?.profitBreakdown?.length > 0 ? (
                <div className="space-y-4">
                  {analytics.profitBreakdown.map((profit, index) => (
                    <div key={profit._id} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-4 h-4 rounded"
                          style={{ 
                            backgroundColor: `hsl(${index * 60 + 120}, 70%, 60%)` 
                          }}
                        />
                        <span className="capitalize font-medium">
                          {profit._id?.replace('_', ' ') || 'Other'}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{formatCurrency(profit.total)}</div>
                        <div className="text-xs text-gray-500">
                          Taxable: {formatCurrency(profit.taxableTotal)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FiTrendingUp className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p>No profit data available</p>
                </div>
              )}
            </div>

            {/* Member Equity Summary */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-6">Member Equity Distribution</h2>
              {analytics?.memberEquitySummary?.length > 0 ? (
                <div className="space-y-4">
                  {analytics.memberEquitySummary.map((member, index) => (
                    <div key={member._id} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-gray-900">{member._id}</span>
                          {member.isFounder && (
                            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                              Founder
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-gray-500">
                          {member.totalEquity}% equity
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="text-lg font-semibold text-green-600">
                          {formatCurrency(member.totalInvestment)}
                        </div>
                        <div className="text-xs text-gray-500">
                          Joined: {new Date(member.joinDate).toLocaleDateString()}
                        </div>
                      </div>
                      {member.memberEmail && (
                        <div className="text-xs text-gray-500 mt-1">
                          {member.memberEmail}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FiUsers className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p>No member equity data available</p>
                </div>
              )}
            </div>
          </div>

          {/* Asset Breakdown */}
          {analytics?.assetBreakdown?.length > 0 && (
            <div className="card">
              <h2 className="text-xl font-semibold mb-6">Asset Portfolio</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {analytics.assetBreakdown.map((asset, index) => (
                  <div key={asset._id} className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="capitalize font-medium text-gray-900">
                        {asset._id?.replace('_', ' ') || 'Other'}
                      </span>
                      <span className="text-sm text-gray-500">{asset.count} items</span>
                    </div>
                    <div className="text-2xl font-bold text-purple-600">
                      {formatCurrency(asset.total)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Avg: {formatCurrency(asset.total / asset.count)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Monthly Trends */}
          {summary?.trends?.length > 0 && (
            <div className="card">
              <h2 className="text-xl font-semibold mb-6">Monthly Trends</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 text-sm font-semibold text-gray-900">Month</th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-900">Revenue</th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-900">Expenses</th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-900">Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Process trends data to show monthly summaries */}
                    {Object.values(summary.trends
                      .reduce((acc, trend) => {
                        const key = `${trend._id.year}-${trend._id.month}`;
                        if (!acc[key]) {
                          acc[key] = { year: trend._id.year, month: trend._id.month, revenue: 0, expenses: 0 };
                        }
                        if (trend._id.type === 'sale') acc[key].revenue += trend.total;
                        if (['expense', 'purchase'].includes(trend._id.type)) acc[key].expenses += trend.total;
                        return acc;
                      }, {}))
                      .slice(-6) // Last 6 months
                      .map(month => (
                        <tr key={`${month.year}-${month.month}`} className="border-b border-gray-100">
                          <td className="py-3 text-sm text-gray-900">
                            {new Date(month.year, month.month - 1).toLocaleDateString('en-US', { 
                              year: 'numeric', 
                              month: 'short' 
                            })}
                          </td>
                          <td className="py-3 text-sm text-right text-green-600 font-medium">
                            {formatCurrency(month.revenue)}
                          </td>
                          <td className="py-3 text-sm text-right text-red-600 font-medium">
                            {formatCurrency(month.expenses)}
                          </td>
                          <td className={`py-3 text-sm text-right font-medium ${
                            (month.revenue - month.expenses) >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {formatCurrency(month.revenue - month.expenses)}
                          </td>
                        </tr>
                      ))
                    }
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BusinessDashboard;