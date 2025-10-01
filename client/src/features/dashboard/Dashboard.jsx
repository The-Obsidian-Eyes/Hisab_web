import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../shared/ui/Navbar";
import Modal from "../../shared/ui/Modal";
import LoadingSpinner from "../../shared/ui/LoadingSpinner";
import api from '../../shared/services/api';
import toast from 'react-hot-toast';
import { FiPlus, FiUsers, FiEye, FiCopy } from 'react-icons/fi';

const Dashboard = () => {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [channelName, setChannelName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchChannels();
  }, []);

  const fetchChannels = async () => {
    try {
      const response = await api.get('/channels/user');
      setChannels(response.data.channels);
    } catch (error) {
      toast.error('Failed to fetch channels');
    } finally {
      setLoading(false);
    }
  };

  const createChannel = async (e) => {
    e.preventDefault();
    try {
      const response = await api.post('/channels/create', { name: channelName });
      toast.success('Channel created successfully!');
      setChannelName('');
      setShowCreateModal(false);
      fetchChannels();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create channel');
    }
  };

  const joinChannel = async (e) => {
    e.preventDefault();
    try {
      await api.post('/channels/join', { inviteCode });
      toast.success('Joined channel successfully!');
      setInviteCode('');
      setShowJoinModal(false);
      fetchChannels();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to join channel');
    }
  };

  const copyInviteCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success('Invite code copied to clipboard!');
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
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900">My Channels</h1>
            <div className="flex space-x-4">
              <button
                onClick={() => setShowJoinModal(true)}
                className="btn-secondary flex items-center space-x-2"
              >
                <FiUsers className="w-4 h-4" />
                <span>Join Channel</span>
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn-primary flex items-center space-x-2"
              >
                <FiPlus className="w-4 h-4" />
                <span>Create Channel</span>
              </button>
            </div>
          </div>

          {channels.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-500 text-lg mb-4">Welcome to Hisab!</div>
              <p className="text-gray-400 mb-6">Get started by creating your first channel or joining an existing one.</p>
              <div className="flex justify-center space-x-4">
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="btn-primary flex items-center space-x-2"
                >
                  <FiPlus className="w-4 h-4" />
                  <span>Create Your First Channel</span>
                </button>
                <button
                  onClick={() => setShowJoinModal(true)}
                  className="btn-secondary flex items-center space-x-2"
                >
                  <FiUsers className="w-4 h-4" />
                  <span>Join Existing Channel</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {channels.map((channel) => (
                <div key={channel._id} className="card hover:shadow-lg transition-shadow cursor-pointer">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-semibold text-gray-900">{channel.name}</h3>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      channel.isAdmin ? 'bg-primary-100 text-primary-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {channel.isAdmin ? 'Admin' : 'Member'}
                    </span>
                  </div>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <span>Members: {channel.memberCount}</span>
                      <span>Files: {channel.fileCount}</span>
                    </div>
                    
                    {channel.isAdmin && (
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="text-gray-600">Invite Code:</span>
                        <code className="bg-gray-100 px-2 py-1 rounded text-xs font-mono">
                          {channel.inviteCode}
                        </code>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            copyInviteCode(channel.inviteCode);
                          }}
                          className="text-primary-600 hover:text-primary-800"
                        >
                          <FiCopy className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <button
                    onClick={() => navigate(`/channel/${channel._id}`)}
                    className="w-full btn-secondary flex items-center justify-center space-x-2"
                  >
                    <FiEye className="w-4 h-4" />
                    <span>View Channel</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Channel Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Channel"
      >
        <form onSubmit={createChannel}>
          <div className="mb-4">
            <label htmlFor="channelName" className="block text-sm font-medium text-gray-700 mb-2">
              Channel Name
            </label>
            <input
              type="text"
              id="channelName"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              className="input-field"
              placeholder="Enter channel name"
              required
            />
          </div>
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create
            </button>
          </div>
        </form>
      </Modal>

      {/* Join Channel Modal */}
      <Modal
        isOpen={showJoinModal}
        onClose={() => setShowJoinModal(false)}
        title="Join Channel"
      >
        <form onSubmit={joinChannel}>
          <div className="mb-4">
            <label htmlFor="inviteCode" className="block text-sm font-medium text-gray-700 mb-2">
              Invite Code
            </label>
            <input
              type="text"
              id="inviteCode"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              className="input-field"
              placeholder="Enter invite code"
              required
            />
          </div>
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => setShowJoinModal(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Join
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Dashboard;