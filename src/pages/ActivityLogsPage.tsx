import React, { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useSearchParams } from 'react-router-dom';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Filter, 
  Search,
  ChevronRight,
  Calendar,
  User,
  Activity,
  ExternalLink
} from 'lucide-react';
import Sidebar from '../components/Sidebar';

interface ActivityLog {
  id: string;
  user_id: number;
  log_type: string;
  status: 'success' | 'failed' | 'running' | 'cancelled';
  toolkit_slug: string;
  action_name: string;
  display_name: string;
  duration_ms: number;
  connection_id: string;
  session_id: string;
  input_payload: any;
  output_payload: any;
  error_message: string;
  workflow_id: string;
  execution_id: number;
  step_id: number;
  language_sdk: string;
  version: string;
  auth_refresh_required: boolean;
  created_at: string;
}

interface ActivityLogsResponse {
  logs: ActivityLog[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

const ActivityLogsPage: React.FC = () => {
  const { user } = useUser();
  const [searchParams] = useSearchParams();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    log_type: '',
    status: '',
    toolkit_slug: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    limit: 50,
    offset: 0,
    total: 0,
    hasMore: false
  });

  // Fetch activity logs
  const fetchLogs = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        limit: pagination.limit.toString(),
        offset: pagination.offset.toString(),
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value !== '')
        )
      });

      const response = await fetch(
        `http://localhost:3001/api/activity-logs?${queryParams}`,
        {
          headers: {
            'Authorization': `Bearer ${user.id}`
          }
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: ActivityLogsResponse = await response.json();
      setLogs(data.logs);
      setPagination(prev => ({
        ...prev,
        total: data.total,
        hasMore: data.hasMore
      }));
      setError(null);
    } catch (err) {
      console.error('Error fetching activity logs:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch activity logs');
    } finally {
      setLoading(false);
    }
  };

  // Fetch specific log details
  const fetchLogDetails = async (logId: string) => {
    try {
      const response = await fetch(
        `http://localhost:3001/api/activity-logs/${logId}`,
        {
          headers: {
            'Authorization': `Bearer ${user?.id}`
          }
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const log: ActivityLog = await response.json();
      setSelectedLog(log);
    } catch (err) {
      console.error('Error fetching log details:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch log details');
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [user, filters, pagination.offset]);

  // Handle URL parameter for specific execution
  useEffect(() => {
    const executionId = searchParams.get('execution');
    if (executionId && logs.length > 0) {
      // Find logs that match this execution ID
      const matchingLog = logs.find(log => 
        log.execution_id && log.execution_id.toString() === executionId
      );
      if (matchingLog) {
        setSelectedLog(matchingLog);
        fetchLogDetails(matchingLog.id);
      }
    }
  }, [logs, searchParams]);

  // Handle filter changes
  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, offset: 0 }));
  };

  // Handle log selection
  const handleLogSelect = (log: ActivityLog) => {
    fetchLogDetails(log.id);
  };

  // Format timestamp
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'running':
        return <Activity className="w-4 h-4 text-blue-500 animate-pulse" />;
      case 'cancelled':
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    const baseClasses = "px-2 py-1 rounded-full text-xs font-medium";
    switch (status) {
      case 'success':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'failed':
        return `${baseClasses} bg-red-100 text-red-800`;
      case 'running':
        return `${baseClasses} bg-blue-100 text-blue-800`;
      case 'cancelled':
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };

  // Format duration
  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms} ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  // Get toolkit icon (placeholder - you can enhance this)
  const getToolkitIcon = (toolkit: string) => {
    // You can add specific icons for different toolkits
    return <Activity className="w-4 h-4 text-gray-600" />;
  };

  return (
    <div className="flex h-screen bg-[#F8F8F8]">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full z-10">
        <Sidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex ml-64 h-screen">
        {/* Left Panel - Logs List */}
        <div className={`${selectedLog ? 'w-1/2' : 'w-full'} border-r border-gray-200 bg-white transition-all duration-300 flex flex-col h-full`}>
          <div className="flex-shrink-0 p-6">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-gray-900">Activity Logs</h1>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFilters({ log_type: '', status: '', toolkit_slug: '', search: '' })}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  <Filter className="w-4 h-4" />
                  Clear Filters
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type
                </label>
                <select
                  value={filters.log_type}
                  onChange={(e) => handleFilterChange('log_type', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Types</option>
                  <option value="tool_execution">Tool Execution</option>
                  <option value="workflow_execution">Workflow Execution</option>
                  <option value="trigger_event">Trigger Event</option>
                  <option value="auth_event">Auth Event</option>
                  <option value="system_event">System Event</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Statuses</option>
                  <option value="success">Success</option>
                  <option value="failed">Failed</option>
                  <option value="running">Running</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Search */}
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search logs..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

          </div>

          {/* Scrollable Logs List */}
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            <div className="space-y-2">
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading logs...</p>
                </div>
              ) : error ? (
                <div className="text-center py-8">
                  <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <p className="text-red-600">{error}</p>
                  <button
                    onClick={fetchLogs}
                    className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                  >
                    Retry
                  </button>
                </div>
              ) : logs.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No activity logs found</p>
                </div>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    onClick={() => handleLogSelect(log)}
                    className={`p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${
                      selectedLog?.id === log.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(log.status)}
                        <span className="font-medium text-sm">
                          {formatTimestamp(log.created_at)}
                        </span>
                        {log.status === 'failed' && (
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        )}
                      </div>
                      <span className={getStatusBadge(log.status)}>
                        {log.status.toUpperCase()}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-3 mb-2">
                      {getToolkitIcon(log.toolkit_slug)}
                      <span className="text-sm font-medium text-gray-900">
                        {log.toolkit_slug}
                      </span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {log.display_name || log.action_name}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>{formatDuration(log.duration_ms || 0)}</span>
                      <span>{log.session_id}</span>
                    </div>
                    
                    {log.error_message && (
                      <div className="mt-2 text-xs text-red-600 bg-red-50 p-2 rounded">
                        {log.error_message}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

              {/* Pagination */}
              {pagination.hasMore && (
                <div className="mt-6 text-center">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, offset: prev.offset + prev.limit }))}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                  >
                    Load More
                  </button>
                </div>
              )}
            </div>
          </div>

        {/* Right Panel - Log Details */}
        {selectedLog && (
          <div className="w-1/2 bg-white border-l border-gray-200 animate-slide-in flex flex-col h-full">
            {/* Sticky Header */}
            <div className="flex-shrink-0 p-6 border-b border-gray-200 bg-white">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">
                  {selectedLog.display_name || selectedLog.action_name}
                </h2>
                <div className="flex items-center gap-3">
                  <span className={getStatusBadge(selectedLog.status)}>
                    {selectedLog.status.toUpperCase()}
                  </span>
                  <button
                    onClick={() => setSelectedLog(null)}
                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 activity-log-scroll">

              {/* General Information */}
              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      TIMESTAMP
                    </label>
                    <p className="text-sm text-gray-900">
                      {formatTimestamp(selectedLog.created_at)}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      DURATION
                    </label>
                    <p className="text-sm text-gray-900">
                      {formatDuration(selectedLog.duration_ms || 0)}
                    </p>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    LANGUAGE AND SDK
                  </label>
                  <p className="text-sm text-gray-900">{selectedLog.language_sdk}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      LOG ID
                    </label>
                    <p className="text-sm text-gray-900 font-mono">{selectedLog.id}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      SESSION
                    </label>
                    <p className="text-sm text-gray-900">{selectedLog.session_id}</p>
                  </div>
                </div>
                
                {selectedLog.connection_id && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      CONNECTION ID
                    </label>
                    <p className="text-sm text-gray-900 font-mono">{selectedLog.connection_id}</p>
                  </div>
                )}
              </div>

              {/* Input Payload */}
              {selectedLog.input_payload && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Payload</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                      {JSON.stringify(selectedLog.input_payload, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {/* Output/Error Response */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  {selectedLog.status === 'failed' ? 'Error Response' : 'Response'}
                </h3>
                <div className={`rounded-lg p-4 ${
                  selectedLog.status === 'failed' ? 'bg-red-50' : 'bg-gray-50'
                }`}>
                  {selectedLog.status === 'failed' && selectedLog.error_message ? (
                    <div>
                      <p className="text-sm text-red-800 font-medium mb-2">Error:</p>
                      <p className="text-sm text-red-700">{selectedLog.error_message}</p>
                    </div>
                  ) : selectedLog.output_payload ? (
                    <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                      {JSON.stringify(selectedLog.output_payload, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-sm text-gray-600">No response data available</p>
                  )}
                </div>
              </div>

              {/* Workflow Context */}
              {selectedLog.workflow_id && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Workflow Context</h3>
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          WORKFLOW ID
                        </label>
                        <p className="text-sm text-gray-900 font-mono">{selectedLog.workflow_id}</p>
                      </div>
                      {selectedLog.execution_id && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            EXECUTION ID
                          </label>
                          <p className="text-sm text-gray-900">{selectedLog.execution_id}</p>
                        </div>
                      )}
                    </div>
                    <div className="mt-3">
                      <button className="flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm">
                        <ExternalLink className="w-4 h-4" />
                        View Workflow Details
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityLogsPage;