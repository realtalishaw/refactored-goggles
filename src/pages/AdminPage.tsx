import React, { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import Sidebar from '../components/Sidebar';

interface User {
  id: number;
  clerk_user_id: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  created_at: string;
  updated_at: string;
}

interface ConnectedAccount {
  id: number;
  user_id: number;
  composio_account_id: string;
  toolkit_slug: string;
  toolkit_name: string;
  auth_config_id: string;
  status: string;
  created_at: string;
  updated_at: string;
  email?: string;
  first_name?: string;
  last_name?: string;
}

interface AuthConfig {
  id: number;
  composio_auth_config_id: string;
  toolkit_slug: string;
  toolkit_name: string;
  auth_scheme: string;
  is_composio_managed: boolean;
  created_at: string;
  updated_at: string;
}

interface Chat {
  id: number;
  user_id: number;
  name: string;
  created_at: string;
  updated_at: string;
  email?: string;
  first_name?: string;
  last_name?: string;
}

interface ChatMessage {
  id: number;
  chat_id: number;
  type: string;
  content: string;
  status: string;
  files?: string;
  created_at: string;
}

interface Integration {
  id: number;
  integration_id: string;
  slug: string;
  name: string;
  description?: string;
  logo?: string;
  category?: string;
  created_at: string;
  updated_at: string;
}

interface Workflow {
  id: number;
  user_id: number;
  suggestion_id: string;
  title: string;
  description?: string;
  trigger_id?: string;
  status: string;
  created_at: string;
  updated_at: string;
  email?: string;
  first_name?: string;
  last_name?: string;
}

interface WorkflowExecution {
  id: number;
  workflow_id: number;
  status: string;
  error_message?: string;
  started_at: string;
  completed_at?: string;
  workflow_title?: string;
}

interface WorkflowExecutionStep {
  id: number;
  execution_id: number;
  step_index: number;
  step_name: string;
  app_name: string;
  action_name: string;
  status: string;
  error_message?: string;
  started_at?: string;
  completed_at?: string;
}

interface ActivityLog {
  id: string;
  user_id: number;
  log_type: string;
  status: string;
  toolkit_slug?: string;
  action_name?: string;
  display_name?: string;
  duration_ms?: number;
  connection_id?: string;
  session_id?: string;
  input_payload?: any;
  output_payload?: any;
  error_message?: string;
  workflow_id?: string;
  execution_id?: number;
  step_id?: number;
  language_sdk: string;
  version?: string;
  auth_refresh_required: boolean;
  created_at: string;
  email?: string;
  first_name?: string;
  last_name?: string;
}

interface Feedback {
  id: number;
  chat_id?: number;
  workflow_id?: string;
  user_id: number;
  score: number;
  comment?: string;
  created_at: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  chat_name?: string;
  workflow_title?: string;
}

interface TableData {
  users?: User[];
  connectedAccounts?: ConnectedAccount[];
  authConfigs?: AuthConfig[];
  chats?: Chat[];
  chatMessages?: ChatMessage[];
  integrations?: Integration[];
  workflows?: Workflow[];
  workflowExecutions?: WorkflowExecution[];
  workflowExecutionSteps?: WorkflowExecutionStep[];
  activityLogs?: ActivityLog[];
  feedback?: Feedback[];
  total: number;
  timestamp: string;
}

interface DatabaseOverview {
  tables: {
    users: { count: number; name: string };
    connected_accounts: { count: number; name: string };
    auth_configs: { count: number; name: string };
    chats: { count: number; name: string };
    chat_messages: { count: number; name: string };
    integrations: { count: number; name: string };
    workflows: { count: number; name: string };
    workflow_executions: { count: number; name: string };
    workflow_execution_steps: { count: number; name: string };
    activity_logs: { count: number; name: string };
    feedback: { count: number; name: string };
  };
  feedbackStats?: {
    total_feedback: number;
    total_positive: number;
    satisfaction_percentage: number;
  };
  timestamp: string;
}

type TableType = 'overview' | 'users' | 'connected-accounts' | 'auth-configs' | 'chats' | 'chat-messages' | 'integrations' | 'workflows' | 'workflow-executions' | 'workflow-execution-steps' | 'activity-logs' | 'feedback';

const AdminPage = () => {
  const { user, isLoaded } = useUser();
  const [currentTable, setCurrentTable] = useState<TableType>('overview');
  const [tableData, setTableData] = useState<TableData | null>(null);
  const [overviewData, setOverviewData] = useState<DatabaseOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const fetchTableData = async (tableType: TableType) => {
    try {
      setLoading(true);
      setError(null);
      
      let endpoint = '';
      switch (tableType) {
        case 'overview':
          endpoint = '/api/admin/overview';
          break;
        case 'users':
          endpoint = '/api/admin/users';
          break;
        case 'connected-accounts':
          endpoint = '/api/admin/connected-accounts';
          break;
        case 'auth-configs':
          endpoint = '/api/admin/auth-configs';
          break;
        case 'chats':
          endpoint = '/api/admin/chats';
          break;
        case 'chat-messages':
          endpoint = '/api/admin/chat-messages';
          break;
        case 'integrations':
          endpoint = '/api/admin/integrations';
          break;
        case 'workflows':
          endpoint = '/api/admin/workflows';
          break;
        case 'workflow-executions':
          endpoint = '/api/admin/workflow-executions';
          break;
        case 'workflow-execution-steps':
          endpoint = '/api/admin/workflow-execution-steps';
          break;
        case 'activity-logs':
          endpoint = '/api/admin/activity-logs';
          break;
        case 'feedback':
          endpoint = '/api/feedback';
          break;
      }
      
      const response = await fetch(`http://localhost:3001${endpoint}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch data: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (tableType === 'overview') {
        setOverviewData(data);
      } else {
        setTableData(data);
      }
      setLastRefresh(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch admin data');
    } finally {
      setLoading(false);
    }
  };

  const fetchAdminData = () => fetchTableData(currentTable);

  useEffect(() => {
    if (isLoaded && user) {
      fetchTableData(currentTable);
    }
  }, [isLoaded, user, currentTable]);

  const handleTableChange = (tableType: TableType) => {
    setCurrentTable(tableType);
    fetchTableData(tableType);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#F8F8F8] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8F8F8] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">You need to be signed in to access the admin panel.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F8F8F8]">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Database Admin</h1>
              <p className="mt-2 text-gray-600">
                View and manage your application's database tables
              </p>
            </div>
            <button
              onClick={fetchAdminData}
              disabled={loading}
              className="flex items-center px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Refreshing...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh Data
                </>
              )}
            </button>
          </div>
          
          {lastRefresh && (
            <p className="mt-2 text-sm text-gray-500">
              Last updated: {formatDate(lastRefresh.toISOString())}
            </p>
          )}
        </div>

        {/* Table Navigation */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded-lg w-fit">
            {[
              { key: 'overview', label: 'Overview', icon: '📊' },
              { key: 'users', label: 'Users', icon: '👥' },
              { key: 'connected-accounts', label: 'Connected Accounts', icon: '🔗' },
              { key: 'auth-configs', label: 'Auth Configs', icon: '🔐' },
              { key: 'chats', label: 'Chats', icon: '💬' },
              { key: 'chat-messages', label: 'Chat Messages', icon: '✉️' },
              { key: 'integrations', label: 'Integrations', icon: '🔌' },
              { key: 'workflows', label: 'Workflows', icon: '⚙️' },
              { key: 'workflow-executions', label: 'Workflow Executions', icon: '▶️' },
              { key: 'workflow-execution-steps', label: 'Execution Steps', icon: '📝' },
              { key: 'activity-logs', label: 'Activity Logs', icon: '📊' },
              { key: 'feedback', label: 'Feedback', icon: '💬' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => handleTableChange(tab.key as TableType)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  currentTable === tab.key
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <svg className="w-5 h-5 text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h3 className="text-sm font-medium text-red-800">Error loading data</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Content based on current table */}
        {currentTable === 'overview' && (
          <>
            {/* Satisfaction Rating Card */}
            {overviewData?.feedbackStats && (
              <div className="mb-6">
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg shadow-sm p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-green-900 mb-1">
                        Customer Satisfaction
                      </h3>
                      <p className="text-sm text-green-700">
                        Based on {overviewData.feedbackStats.total_feedback} feedback{overviewData.feedbackStats.total_feedback !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-5xl font-bold text-green-600">
                        {overviewData.feedbackStats.satisfaction_percentage}%
                      </div>
                      <div className="text-sm text-green-700 mt-1">
                        {overviewData.feedbackStats.total_positive} positive
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Database Tables Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {overviewData && Object.entries(overviewData.tables).map(([key, table]) => (
                <div key={key} className="bg-white rounded-lg shadow p-6 cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleTableChange(key as TableType)}>
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                      </svg>
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">{table.name}</p>
                      <p className="text-2xl font-bold text-gray-900">{table.count}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Table Content */}
        {currentTable !== 'overview' && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">
                {currentTable === 'users' && 'Users Table'}
                {currentTable === 'connected-accounts' && 'Connected Accounts Table'}
                {currentTable === 'auth-configs' && 'Auth Configs Table'}
                {currentTable === 'chats' && 'Chats Table'}
                {currentTable === 'chat-messages' && 'Chat Messages Table'}
                {currentTable === 'integrations' && 'Integrations Table'}
                {currentTable === 'workflows' && 'Workflows Table'}
                {currentTable === 'workflow-executions' && 'Workflow Executions Table'}
                {currentTable === 'workflow-execution-steps' && 'Workflow Execution Steps Table'}
                {currentTable === 'activity-logs' && 'Activity Logs Table'}
                {currentTable === 'feedback' && 'User Feedback Table'}
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                {currentTable === 'users' && 'All registered users in your database'}
                {currentTable === 'connected-accounts' && 'All connected third-party accounts'}
                {currentTable === 'auth-configs' && 'All authentication configurations'}
                {currentTable === 'chats' && 'All chat conversations'}
                {currentTable === 'chat-messages' && 'All messages within chats'}
                {currentTable === 'integrations' && 'All cached integration data from Weave API'}
                {currentTable === 'workflows' && 'All created workflows'}
                {currentTable === 'workflow-executions' && 'All workflow execution runs'}
                {currentTable === 'workflow-execution-steps' && 'Individual step results from workflow executions'}
                {currentTable === 'activity-logs' && 'All activity logs from tool executions and system events'}
                {currentTable === 'feedback' && 'All user feedback on chat conversations'}
              </p>
            </div>
            
            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading data...</p>
              </div>
            ) : tableData && tableData.total === 0 ? (
              <div className="p-8 text-center">
                <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2M4 13h2m13-8l-4 4m0 0l-4-4m4 4V3" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No data found</h3>
                <p className="text-gray-600">Data will appear here when available.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                {currentTable === 'users' && tableData?.users && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Clerk User ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.users.map((user) => (
                        <tr key={user.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{user.clerk_user_id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.email || <span className="text-gray-400">No email</span>}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {user.first_name || user.last_name ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : <span className="text-gray-400">No name</span>}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(user.created_at)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(user.updated_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'connected-accounts' && tableData?.connectedAccounts && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Toolkit</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.connectedAccounts.map((account) => (
                        <tr key={account.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{account.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {account.email || `${account.first_name || ''} ${account.last_name || ''}`.trim() || 'Unknown User'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{account.toolkit_name}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              account.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {account.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(account.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'auth-configs' && tableData?.authConfigs && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Toolkit</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Auth Scheme</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Managed</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.authConfigs.map((config) => (
                        <tr key={config.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{config.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{config.toolkit_name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{config.auth_scheme}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              config.is_composio_managed ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                              {config.is_composio_managed ? 'Yes' : 'No'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(config.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'chats' && tableData?.chats && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chat Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.chats.map((chat) => (
                        <tr key={chat.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{chat.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {chat.email || `${chat.first_name || ''} ${chat.last_name || ''}`.trim() || `User ${chat.user_id}`}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">{chat.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(chat.created_at)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(chat.updated_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'chat-messages' && tableData?.chatMessages && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chat ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Content Preview</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.chatMessages.map((message) => (
                        <tr key={message.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{message.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{message.chat_id}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              message.type === 'user' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                            }`}>
                              {message.type}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 max-w-md truncate">{message.content.substring(0, 100)}...</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              message.status === 'complete' ? 'bg-green-100 text-green-800' :
                              message.status === 'error' ? 'bg-red-100 text-red-800' :
                              message.status === 'running' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {message.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(message.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'integrations' && tableData?.integrations && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Slug</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.integrations.map((integration) => (
                        <tr key={integration.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{integration.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{integration.name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{integration.slug}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{integration.category || <span className="text-gray-400">N/A</span>}</td>
                          <td className="px-6 py-4 text-sm text-gray-900 max-w-md truncate">{integration.description || <span className="text-gray-400">No description</span>}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(integration.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'workflows' && tableData?.workflows && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trigger ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.workflows.map((workflow) => (
                        <tr key={workflow.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{workflow.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {workflow.email || `${workflow.first_name || ''} ${workflow.last_name || ''}`.trim() || `User ${workflow.user_id}`}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">{workflow.title}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              workflow.status === 'active' ? 'bg-green-100 text-green-800' :
                              workflow.status === 'error' ? 'bg-red-100 text-red-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {workflow.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{workflow.trigger_id || <span className="text-gray-400">No trigger</span>}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(workflow.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'workflow-executions' && tableData?.workflowExecutions && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Workflow</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Error</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Started</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Completed</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.workflowExecutions.map((execution) => (
                        <tr key={execution.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{execution.id}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">{execution.workflow_title || `Workflow ${execution.workflow_id}`}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              execution.status === 'completed' ? 'bg-green-100 text-green-800' :
                              execution.status === 'failed' ? 'bg-red-100 text-red-800' :
                              execution.status === 'cancelled' ? 'bg-gray-100 text-gray-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {execution.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">{execution.error_message || <span className="text-gray-400">None</span>}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(execution.started_at)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{execution.completed_at ? formatDate(execution.completed_at) : <span className="text-gray-400">N/A</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'workflow-execution-steps' && tableData?.workflowExecutionSteps && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Execution ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Step #</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">App</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Started</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.workflowExecutionSteps.map((step) => (
                        <tr key={step.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{step.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{step.execution_id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{step.step_index}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">{step.step_name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{step.app_name}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">{step.action_name}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              step.status === 'completed' ? 'bg-green-100 text-green-800' :
                              step.status === 'failed' ? 'bg-red-100 text-red-800' :
                              step.status === 'running' ? 'bg-yellow-100 text-yellow-800' :
                              step.status === 'skipped' ? 'bg-gray-100 text-gray-800' :
                              'bg-blue-100 text-blue-800'
                            }`}>
                              {step.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{step.started_at ? formatDate(step.started_at) : <span className="text-gray-400">N/A</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'activity-logs' && tableData?.activityLogs && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.activityLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 font-mono">{log.id.substring(0, 8)}...</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {log.email || `${log.first_name || ''} ${log.last_name || ''}`.trim() || `User ${log.user_id}`}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              log.log_type === 'tool_execution' ? 'bg-blue-100 text-blue-800' :
                              log.log_type === 'workflow_execution' ? 'bg-purple-100 text-purple-800' :
                              log.log_type === 'trigger_event' ? 'bg-green-100 text-green-800' :
                              log.log_type === 'auth_event' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {log.log_type.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">{log.display_name || log.action_name || 'N/A'}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              log.status === 'success' ? 'bg-green-100 text-green-800' :
                              log.status === 'failed' ? 'bg-red-100 text-red-800' :
                              log.status === 'running' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {log.duration_ms ? `${log.duration_ms}ms` : <span className="text-gray-400">N/A</span>}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(log.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {currentTable === 'feedback' && tableData?.feedback && (
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Target</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rating</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Comment</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tableData.feedback.map((feedback) => (
                        <tr key={feedback.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{feedback.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {feedback.email || `${feedback.first_name || ''} ${feedback.last_name || ''}`.trim() || `User ${feedback.user_id}`}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              feedback.chat_id ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                            }`}>
                              {feedback.chat_id ? 'Chat' : 'Workflow'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {feedback.chat_id ? (
                              feedback.chat_name || `Chat ${feedback.chat_id}`
                            ) : (
                              feedback.workflow_title || `Workflow ${feedback.workflow_id}`
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full ${
                              feedback.score === 1 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {feedback.score === 1 ? '👍 Positive' : '👎 Negative'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900 max-w-md">
                            {feedback.comment ? (
                              <div className="truncate" title={feedback.comment}>
                                {feedback.comment}
                              </div>
                            ) : (
                              <span className="text-gray-400">No comment</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(feedback.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer Info */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Database Admin Panel • Only accessible to signed-in users</p>
          <p className="mt-1">Server running on: http://localhost:3001</p>
        </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPage;
