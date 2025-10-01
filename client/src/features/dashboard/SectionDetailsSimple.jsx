import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../../shared/ui/Navbar';
import LoadingSpinner from '../../shared/ui/LoadingSpinner';
import api from '../../shared/services/api';
import toast from 'react-hot-toast';
import { 
  FiPlus, FiArrowLeft, FiTrendingUp,
  FiDollarSign, FiCalendar, FiFileText
} from 'react-icons/fi';

const SectionDetailsSimple = () => {
  const { channelId, sectionId } = useParams();
  const navigate = useNavigate();
  const [section, setSection] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [sectionId]);

  const fetchData = async () => {
    try {
      console.log('Fetching data for sectionId:', sectionId);
      
      // Fetch entries
      const entriesResponse = await api.get(`/business/section/${sectionId}/entries`);
      console.log('Entries:', entriesResponse.data);
      setEntries(entriesResponse.data.entries || []);
      
      // Fetch section info
      const sectionsResponse = await api.get(`/sections/channel/${channelId}`);
      const currentSection = sectionsResponse.data.find(s => s._id === sectionId);
      console.log('Section:', currentSection);
      setSection(currentSection);
      
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load section data');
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

  // Calculate totals
  const totalAmount = entries.reduce((sum, entry) => sum + (entry.amount || 0), 0);
  const thisMonthEntries = entries.filter(entry => {
    const entryDate = new Date(entry.date);
    const now = new Date();
    return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
  }).length;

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
            <button className="btn-primary">
              <FiPlus className="w-4 h-4 mr-2" />
              Add Entry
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

          {section.type === 'members' ? (
            <div className="card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Members</p>
                  <p className="text-2xl font-bold text-blue-600">{entries.length}</p>
                </div>
                <FiTrendingUp className="w-8 h-8 text-blue-500" />
              </div>
            </div>
          ) : (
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
          )}
          
          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">This Month</p>
                <p className="text-2xl font-bold text-gray-900">{thisMonthEntries}</p>
              </div>
              <FiCalendar className="w-8 h-8 text-orange-500" />
            </div>
          </div>
        </div>

        {/* Entries List */}
        <div className="card">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Recent Entries</h3>
          </div>
          
          {entries.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-gray-500">No entries found. Add your first entry to get started.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {entries.map((entry) => (
                <div key={entry._id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-gray-900">{entry.title}</h4>
                      {entry.description && (
                        <p className="text-sm text-gray-600 mt-1">{entry.description}</p>
                      )}
                      <div className="flex items-center mt-2 text-xs text-gray-500">
                        <span>{new Date(entry.date).toLocaleDateString()}</span>
                        {entry.memberName && (
                          <span className="ml-4">Member: {entry.memberName}</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-medium text-gray-900">
                        {formatCurrency(entry.amount)}
                      </p>
                      {entry.equityPercentage && (
                        <p className="text-sm text-gray-500">{entry.equityPercentage}%</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SectionDetailsSimple;