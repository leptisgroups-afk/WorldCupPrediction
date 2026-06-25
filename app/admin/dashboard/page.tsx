'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  BarChart, 
  Users, 
  Layers, 
  Activity, 
  Database, 
  Gift, 
  Download, 
  Search, 
  RefreshCw, 
  AlertOctagon, 
  PlusCircle, 
  FileSpreadsheet, 
  Calendar,
  Lock,
  LogOut,
  UserCheck,
  CheckCircle,
  XCircle,
  HelpCircle,
  Shield
} from 'lucide-react';

interface Stats {
  totalCustomers: number;
  verifiedCustomers: number;
  verificationPercentage: number;
  totalPredictions: number;
  totalWinners: number;
  matchesCount: number;
  completedMatchesCount: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'customers' | 'matches' | 'predictions' | 'draw' | 'reports' | 'logs'>('overview');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Load Admin status
  const [adminUser, setAdminUser] = useState<any>(null);

  // Lists state
  const [customers, setCustomers] = useState<any[]>([]);
  const [duplicateMobiles, setDuplicateMobiles] = useState<any[]>([]);
  const [duplicateBills, setDuplicateBills] = useState<any[]>([]);
  const [otpLogs, setOtpLogs] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [locationReport, setLocationReport] = useState<any[]>([]);
  const [winners, setWinners] = useState<any[]>([]);
  const [adminLogs, setAdminLogs] = useState<any[]>([]);

  // Search / Filters
  const [customerFilter, setCustomerFilter] = useState({
    emirate: '',
    city: '',
    area: '',
    verified: ''
  });

  // Actions states
  const [showAddMatch, setShowAddMatch] = useState(false);
  const [newMatchForm, setNewMatchForm] = useState({
    teamA: '',
    teamB: '',
    teamAFlag: '',
    teamBFlag: '',
    matchDateTime: '',
    groupName: '',
    stage: 'Group Stage',
    venue: ''
  });
  const [finalScoreInput, setFinalScoreInput] = useState<{ matchId: string; scoreA: string; scoreB: string } | null>(null);
  const [luckyDrawInput, setLuckyDrawInput] = useState<{ matchId: string; prize: string } | null>(null);

  // Edit Match states
  const [showEditMatch, setShowEditMatch] = useState<any | null>(null);
  const [editMatchForm, setEditMatchForm] = useState({
    teamA: '',
    teamB: '',
    teamAFlag: '',
    teamBFlag: '',
    matchDateTime: '',
    groupName: '',
    stage: 'Group Stage',
    venue: ''
  });

  // Errors & Alerts
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  useEffect(() => {
    checkAdminSession();
  }, []);

  const checkAdminSession = async () => {
    try {
      const res = await fetch('/api/admin/dashboard');
      const data = await res.json();
      if (res.ok && data.success) {
        setStats(data.stats);
        if (data.recentLogs && data.recentLogs.length > 0) {
          setAdminUser(data.recentLogs[0].admin);
        }
        // Load default tab data
        loadOverviewData();
      } else {
        router.push('/admin');
      }
    } catch (e) {
      router.push('/admin');
    }
  };

  const loadOverviewData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/dashboard');
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setAdminLogs(data.recentLogs || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const { emirate, city, area, verified } = customerFilter;
      const query = new URLSearchParams();
      if (emirate) query.append('emirate', emirate);
      if (city) query.append('city', city);
      if (area) query.append('area', area);
      if (verified) query.append('verified', verified);

      const res = await fetch(`/api/admin/customers?${query.toString()}`);
      const data = await res.json();
      if (data.success) {
        setCustomers(data.customers);
      }

      // Also load duplicates report
      const dupRes = await fetch('/api/admin/duplicates');
      const dupData = await dupRes.json();
      if (dupData.success) {
        setDuplicateMobiles(dupData.duplicateMobiles || []);
        setDuplicateBills(dupData.duplicateBills || []);
      }

      // Also load OTP logs
      const otpRes = await fetch('/api/admin/otp-logs');
      const otpData = await otpRes.json();
      if (otpData.success) {
        setOtpLogs(otpData.otpLogs || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadMatches = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/matches');
      const data = await res.json();
      if (data.success) {
        setMatches(data.matches);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadPredictions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/predictions');
      const data = await res.json();
      if (data.success) {
        setPredictions(data.predictions);
      }

      const locRes = await fetch('/api/admin/predictions/location-report');
      const locData = await locRes.json();
      if (locData.success) {
        setLocationReport(locData.report || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadDrawData = async () => {
    setLoading(true);
    try {
      // Load completed matches
      const matchRes = await fetch('/api/admin/matches');
      const matchData = await matchRes.json();
      if (matchData.success) {
        setMatches(matchData.matches.filter((m: any) => m.computedStatus === 'completed'));
      }

      // Load winners
      const winRes = await fetch('/api/admin/winners');
      const winData = await winRes.json();
      if (winData.success) {
        setWinners(winData.winners);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Switch Tabs Handler
  const handleTabChange = (tab: any) => {
    setActiveTab(tab);
    setActionError('');
    setActionSuccess('');
    
    if (tab === 'overview') loadOverviewData();
    if (tab === 'customers') loadCustomers();
    if (tab === 'matches') loadMatches();
    if (tab === 'predictions') loadPredictions();
    if (tab === 'draw') loadDrawData();
  };

  // Manual Verify Customer
  const handleManualVerify = async (customerId: string) => {
    if (!confirm('Are you sure you want to manually verify this customer? This bypasses SMS verification.')) return;
    setActionError('');
    setActionSuccess('');

    try {
      const res = await fetch('/api/admin/customers/manual-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionSuccess(data.message);
        loadCustomers();
      } else {
        setActionError(data.error || 'Failed to verify customer');
      }
    } catch (e) {
      setActionError('Network connection error');
    }
  };

  // Delete Customer
  const handleDeleteCustomer = async (customerId: string, fullName: string) => {
    if (!confirm(`WARNING: Are you sure you want to delete customer "${fullName}"? This will permanently delete their profile, all their predictions, and any lucky draw entries. This action cannot be undone.`)) return;
    setActionError('');
    setActionSuccess('');

    try {
      const res = await fetch(`/api/admin/customers?id=${customerId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionSuccess(data.message || 'Customer deleted successfully.');
        loadCustomers();
      } else {
        setActionError(data.error || 'Failed to delete customer');
      }
    } catch (e) {
      setActionError('Network connection error');
    }
  };

  // Sync Matches from API
  const handleSyncMatches = async () => {
    setActionError('');
    setActionSuccess('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/matches/sync', {
        method: 'POST'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionSuccess(data.message);
        loadMatches();
      } else {
        setActionError(data.error || 'Match synchronization failed');
      }
    } catch (e) {
      setActionError('Network connection error');
    } finally {
      setLoading(false);
    }
  };

  // Add Match manually
  const handleAddMatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    try {
      const res = await fetch('/api/admin/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMatchForm)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionSuccess('Match created successfully.');
        setShowAddMatch(false);
        setNewMatchForm({
          teamA: '',
          teamB: '',
          teamAFlag: '',
          teamBFlag: '',
          matchDateTime: '',
          groupName: '',
          stage: 'Group Stage',
          venue: ''
        });
        loadMatches();
      } else {
        setActionError(data.error || 'Failed to create match');
      }
    } catch (e) {
      setActionError('Network connection error');
    }
  };

  // Enter final score manually
  const handleFinalScoreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalScoreInput) return;
    setActionError('');
    setActionSuccess('');

    try {
      const res = await fetch(`/api/admin/matches/${finalScoreInput.matchId}/final-score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamAScore: finalScoreInput.scoreA,
          teamBScore: finalScoreInput.scoreB
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionSuccess(data.message);
        setFinalScoreInput(null);
        loadMatches();
      } else {
        setActionError(data.error || 'Failed to update final scores');
      }
    } catch (e) {
      setActionError('Network connection error');
    }
  };

  // Submit Edit Match
  const handleEditMatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditMatch) return;
    setActionError('');
    setActionSuccess('');

    try {
      const res = await fetch(`/api/admin/matches/${showEditMatch.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editMatchForm)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionSuccess('Match updated successfully.');
        setShowEditMatch(null);
        loadMatches();
      } else {
        setActionError(data.error || 'Failed to update match');
      }
    } catch (e) {
      setActionError('Network connection error');
    }
  };

  // Delete Match
  const handleDeleteMatch = async (matchId: string, fixtureName: string) => {
    if (!confirm(`WARNING: Are you sure you want to delete match "${fixtureName}"? This will permanently delete the match, all customer predictions, and lucky draw winners associated with this match. This cannot be undone.`)) return;
    setActionError('');
    setActionSuccess('');

    try {
      const res = await fetch(`/api/admin/matches/${matchId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionSuccess(data.message || 'Match deleted successfully.');
        loadMatches();
      } else {
        setActionError(data.error || 'Failed to delete match');
      }
    } catch (e) {
      setActionError('Network connection error');
    }
  };

  // Run Lucky Draw
  const handleRunLuckyDraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!luckyDrawInput) return;
    setActionError('');
    setActionSuccess('');

    try {
      const res = await fetch(`/api/admin/draw/${luckyDrawInput.matchId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prize: luckyDrawInput.prize })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionSuccess(data.message);
        setLuckyDrawInput(null);
        loadDrawData();
      } else {
        setActionError(data.error || 'Failed to execute lucky draw');
      }
    } catch (e) {
      setActionError('Network connection error');
    }
  };

  // Invalidate/Cancel winner status
  const handleUpdateWinnerStatus = async (winnerId: string, newStatus: string) => {
    if (!confirm(`Are you sure you want to mark this winner as ${newStatus}?`)) return;
    setActionError('');
    setActionSuccess('');

    try {
      const res = await fetch(`/api/admin/winners/${winnerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionSuccess('Winner status updated successfully.');
        loadDrawData();
      } else {
        setActionError(data.error || 'Failed to update winner');
      }
    } catch (e) {
      setActionError('Network connection error');
    }
  };

  // Admin Log Out
  const handleLogout = () => {
    document.cookie = "admin_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    router.push('/admin');
  };

  return (
    <div className="bg-[#0b1329] text-slate-100 font-sans min-h-screen flex flex-col">
      
      {/* Top navbar */}
      <header className="border-b border-slate-800 bg-[#0e1730] px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="relative w-8 h-8 flex items-center justify-center">
            <img 
              src="/leptis-logo.png" 
              alt="Leptis Logo" 
              className="w-full h-full object-contain filter drop-shadow-[0_0_5px_rgba(255,255,255,0.4)]"
            />
          </div>
          <div>
            <h1 className="font-black text-sm tracking-wide text-white">LEPTIS SYSTEM PANEL</h1>
            <span className="block text-[9px] text-amber-500 font-bold uppercase tracking-wider">World Cup 2026 Admin</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right text-xs">
            <span className="block font-semibold text-slate-200">{adminUser?.name || 'System Administrator'}</span>
            <span className="block text-[9px] text-slate-400">Master Session Active</span>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/20 bg-red-950/20 hover:bg-red-900/40 text-red-400 text-xs font-semibold transition"
          >
            <LogOut size={13} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* Left Sidebar Menu */}
        <aside className="w-full md:w-64 border-r border-slate-800 bg-[#0e1730] p-4 space-y-1">
          <button
            onClick={() => handleTabChange('overview')}
            className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-left text-xs font-bold transition ${
              activeTab === 'overview' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:bg-slate-850 hover:text-white'
            }`}
          >
            <BarChart size={16} />
            <span>Overview Dashboard</span>
          </button>
          
          <button
            onClick={() => handleTabChange('customers')}
            className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-left text-xs font-bold transition ${
              activeTab === 'customers' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:bg-slate-850 hover:text-white'
            }`}
          >
            <Users size={16} />
            <span>Customers & Duplicates</span>
          </button>

          <button
            onClick={() => handleTabChange('matches')}
            className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-left text-xs font-bold transition ${
              activeTab === 'matches' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:bg-slate-850 hover:text-white'
            }`}
          >
            <Calendar size={16} />
            <span>Matches & Scores</span>
          </button>

          <button
            onClick={() => handleTabChange('predictions')}
            className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-left text-xs font-bold transition ${
              activeTab === 'predictions' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:bg-slate-850 hover:text-white'
            }`}
          >
            <Layers size={16} />
            <span>Predictions Report</span>
          </button>

          <button
            onClick={() => handleTabChange('draw')}
            className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-left text-xs font-bold transition ${
              activeTab === 'draw' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:bg-slate-850 hover:text-white'
            }`}
          >
            <Gift size={16} />
            <span>Lucky Draw Pool</span>
          </button>

          <button
            onClick={() => handleTabChange('reports')}
            className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-left text-xs font-bold transition ${
              activeTab === 'reports' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:bg-slate-850 hover:text-white'
            }`}
          >
            <Download size={16} />
            <span>Data Exports</span>
          </button>

          <button
            onClick={() => handleTabChange('logs')}
            className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-left text-xs font-bold transition ${
              activeTab === 'logs' ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:bg-slate-850 hover:text-white'
            }`}
          >
            <Activity size={16} />
            <span>Admin Audit Logs</span>
          </button>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-6 overflow-y-auto">
          
          {/* Action Status Alerts */}
          {actionError && (
            <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-xs font-semibold mb-6 flex items-center gap-2">
              <AlertOctagon size={16} />
              <span>{actionError}</span>
            </div>
          )}

          {actionSuccess && (
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-6 flex items-center gap-2">
              <CheckCircle size={16} />
              <span>{actionSuccess}</span>
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 mb-6 border border-slate-800 bg-slate-900/50 p-3 rounded-lg w-fit">
              <RefreshCw size={14} className="animate-spin text-amber-500" />
              <span>Synchronizing system logs...</span>
            </div>
          )}

          {/* 1. OVERVIEW DASHBOARD */}
          {activeTab === 'overview' && stats && (
            <div className="space-y-6">
              <h2 className="text-xl font-black text-white">Campaign Highlights Overview</h2>
              
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="p-5 rounded-xl border border-slate-800 bg-[#0e1730]">
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Customers</span>
                  <span className="block text-3xl font-black mt-2 text-white">{stats.totalCustomers}</span>
                  <span className="block text-[10px] text-slate-500 mt-1">Registered participants</span>
                </div>

                <div className="p-5 rounded-xl border border-slate-800 bg-[#0e1730]">
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">OTP Verified %</span>
                  <span className="block text-3xl font-black mt-2 text-amber-500">{stats.verificationPercentage}%</span>
                  <span className="block text-[10px] text-slate-500 mt-1">{stats.verifiedCustomers} verified customer accounts</span>
                </div>

                <div className="p-5 rounded-xl border border-slate-800 bg-[#0e1730]">
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Submitted Predictions</span>
                  <span className="block text-3xl font-black mt-2 text-white">{stats.totalPredictions}</span>
                  <span className="block text-[10px] text-slate-500 mt-1">Total score guesses submitted</span>
                </div>

                <div className="p-5 rounded-xl border border-slate-800 bg-[#0e1730]">
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Lucky Draw Winners</span>
                  <span className="block text-3xl font-black mt-2 text-emerald-400">{stats.totalWinners}</span>
                  <span className="block text-[10px] text-slate-500 mt-1">Draw pool records created</span>
                </div>

              </div>

              {/* Quick info boxes */}
              <div className="p-6 rounded-xl border border-blue-500/20 bg-blue-950/20 flex gap-3 text-xs leading-relaxed text-blue-300">
                <Database size={18} className="shrink-0" />
                <div>
                  <h4 className="font-bold text-sm text-white mb-1">Timezone & Campaign Rule Checks</h4>
                  <p>
                    All match predictions open exactly 48 hours before kickoff and lock exactly at kickoff. Local timezone configuration is locked to UAE Standard Time (Asia/Dubai). Score entries instantly resolve prediction statuses and flag correct guessing pools.
                  </p>
                </div>
              </div>

              {/* Recent activity list */}
              <div className="border border-slate-800 bg-[#0e1730] rounded-xl p-5">
                <h3 className="text-sm font-bold text-white mb-4">Recent Administrator Activity</h3>
                <div className="space-y-3 text-xs">
                  {adminLogs.map((log) => (
                    <div key={log.id} className="border-b border-slate-850 pb-2.5 last:border-0 last:pb-0 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-300 block">{log.details}</span>
                        <span className="text-[10px] text-slate-500">By {log.admin.name} • IP: {log.ipAddress}</span>
                      </div>
                      <span className="text-[10px] text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. CUSTOMERS TAB */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-xl font-black text-white">Registered Customer Database</h2>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-3 py-1 bg-slate-900 border border-slate-800 rounded-full font-bold">
                    Mobiles Duplicated: {duplicateMobiles.length}
                  </span>
                  <span className="px-3 py-1 bg-slate-900 border border-slate-800 rounded-full font-bold text-amber-500">
                    Bills Duplicated: {duplicateBills.length}
                  </span>
                </div>
              </div>

              {/* Filters */}
              <div className="p-4 rounded-xl border border-slate-850 bg-slate-900/30 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Filter Emirate</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Dubai" 
                    value={customerFilter.emirate}
                    onChange={(e) => setCustomerFilter({...customerFilter, emirate: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-850 p-2 rounded-lg outline-none focus:border-amber-500 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Filter City</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Deira" 
                    value={customerFilter.city}
                    onChange={(e) => setCustomerFilter({...customerFilter, city: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-850 p-2 rounded-lg outline-none focus:border-amber-500 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Filter Area</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Rigga" 
                    value={customerFilter.area}
                    onChange={(e) => setCustomerFilter({...customerFilter, area: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-850 p-2 rounded-lg outline-none focus:border-amber-500 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Verified Status</label>
                  <select
                    value={customerFilter.verified}
                    onChange={(e) => setCustomerFilter({...customerFilter, verified: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-850 p-2 rounded-lg outline-none focus:border-amber-500 text-white"
                  >
                    <option value="">All Statuses</option>
                    <option value="true">OTP Verified Only</option>
                    <option value="false">Unverified Only</option>
                  </select>
                </div>
              </div>
              <button
                onClick={loadCustomers}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs flex items-center gap-1.5"
              >
                <Search size={14} />
                <span>Apply Filters</span>
              </button>

              {/* Duplicate Warnings Panel */}
              {(duplicateMobiles.length > 0 || duplicateBills.length > 0) && (
                <div className="p-4 rounded-xl border border-red-500/20 bg-red-950/20 space-y-2 text-xs">
                  <h4 className="font-bold text-red-400 flex items-center gap-1">
                    <AlertOctagon size={16} />
                    <span>Suspicious Duplicate Registrations Flagged</span>
                  </h4>
                  <p className="text-slate-300">
                    The system detected duplicate entries using overlapping bills or multiple profiles per phone. Check detailed logs below:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div className="bg-slate-950/40 p-3 rounded border border-red-500/10">
                      <span className="font-semibold block mb-1 text-white border-b border-white/5 pb-1">Overlapping Bill Numbers</span>
                      <ul className="space-y-1 text-slate-400">
                        {duplicateBills.map((c) => (
                          <li key={c.id}>Bill {c.billNumber}: {c.fullName} ({c.mobileNumber})</li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-slate-950/40 p-3 rounded border border-red-500/10">
                      <span className="font-semibold block mb-1 text-white border-b border-white/5 pb-1">Overlapping Mobile Numbers</span>
                      <ul className="space-y-1 text-slate-400">
                        {duplicateMobiles.map((c) => (
                          <li key={c.id}>Mobile {c.mobileNumber}: {c.fullName} (Bill: {c.billNumber})</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Customer Database Table */}
              <div className="border border-slate-800 bg-[#0e1730] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-850 bg-slate-900/50 text-slate-400 uppercase font-semibold">
                        <th className="p-4">Customer Name</th>
                        <th className="p-4">Mobile</th>
                        <th className="p-4">Bill Number</th>
                        <th className="p-4">Location</th>
                        <th className="p-4">OTP Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {customers.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-900/20">
                          <td className="p-4">
                            <span className="font-bold text-slate-200 block">{c.fullName}</span>
                            <span className="text-[10px] text-slate-500">{c.email || 'No email'}</span>
                          </td>
                          <td className="p-4 font-mono">{c.mobileNumber}</td>
                          <td className="p-4 font-mono font-bold text-amber-500">{c.billNumber}</td>
                          <td className="p-4">
                            <span>{c.emirate}, {c.city}</span>
                            <span className="block text-[10px] text-slate-500">Area: {c.area}</span>
                          </td>
                          <td className="p-4">
                            {c.mobileVerified ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 px-2 py-0.5 bg-emerald-950/30 rounded border border-emerald-500/10">
                                <CheckCircle size={10} /> Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 px-2 py-0.5 bg-slate-850 rounded">
                                <XCircle size={10} /> Pending OTP
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-right space-x-2">
                            {!c.mobileVerified && (
                              <button
                                onClick={() => handleManualVerify(c.id)}
                                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 text-[10px]"
                              >
                                Manual Verify
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteCustomer(c.id, c.fullName)}
                              className="px-2.5 py-1 rounded bg-red-950/40 border border-red-500/20 text-red-400 hover:bg-red-900/45 text-[10px] font-bold transition"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. MATCHES TAB */}
          {activeTab === 'matches' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-xl font-black text-white">World Cup Matches & Scores</h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAddMatch(!showAddMatch)}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs flex items-center gap-1.5"
                  >
                    <PlusCircle size={14} />
                    <span>Manually Add Match</span>
                  </button>
                  <button
                    onClick={handleSyncMatches}
                    className="px-4 py-2 rounded-lg border border-slate-750 bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold text-xs flex items-center gap-1.5"
                  >
                    <RefreshCw size={14} />
                    <span>Sync From API</span>
                  </button>
                </div>
              </div>

              {/* Add Match Form */}
              {showAddMatch && (
                <form onSubmit={handleAddMatchSubmit} className="p-5 rounded-xl border border-slate-800 bg-[#0e1730] space-y-4 text-xs">
                  <h3 className="font-bold text-sm text-white">Manually Create World Cup Fixture</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Team A Name</label>
                      <input 
                        type="text" required placeholder="e.g. Argentina"
                        value={newMatchForm.teamA}
                        onChange={(e) => setNewMatchForm({...newMatchForm, teamA: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Team B Name</label>
                      <input 
                        type="text" required placeholder="e.g. Portugal"
                        value={newMatchForm.teamB}
                        onChange={(e) => setNewMatchForm({...newMatchForm, teamB: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Team A Flag Icon URL (Optional)</label>
                      <input 
                        type="text" placeholder="https://..."
                        value={newMatchForm.teamAFlag}
                        onChange={(e) => setNewMatchForm({...newMatchForm, teamAFlag: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Team B Flag Icon URL (Optional)</label>
                      <input 
                        type="text" placeholder="https://..."
                        value={newMatchForm.teamBFlag}
                        onChange={(e) => setNewMatchForm({...newMatchForm, teamBFlag: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Kickoff Date & Time (UAE Standard)</label>
                      <input 
                        type="datetime-local" required
                        value={newMatchForm.matchDateTime}
                        onChange={(e) => setNewMatchForm({...newMatchForm, matchDateTime: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Group Name</label>
                      <input 
                        type="text" placeholder="e.g. Group A"
                        value={newMatchForm.groupName}
                        onChange={(e) => setNewMatchForm({...newMatchForm, groupName: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Match Stage</label>
                      <select
                        value={newMatchForm.stage}
                        onChange={(e) => setNewMatchForm({...newMatchForm, stage: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      >
                        <option value="Group Stage">Group Stage</option>
                        <option value="Round of 16">Round of 16</option>
                        <option value="Quarter-finals">Quarter-finals</option>
                        <option value="Semi-finals">Semi-finals</option>
                        <option value="Final">Final</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Stadium Venue Name</label>
                      <input 
                        type="text" placeholder="e.g. MetLife Stadium"
                        value={newMatchForm.venue}
                        onChange={(e) => setNewMatchForm({...newMatchForm, venue: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-black font-bold">Create Match</button>
                    <button type="button" onClick={() => setShowAddMatch(false)} className="px-4 py-2 rounded-lg border border-slate-800 text-slate-400">Cancel</button>
                  </div>
                </form>
              )}

              {/* Edit Match Form */}
              {showEditMatch && (
                <form onSubmit={handleEditMatchSubmit} className="p-5 rounded-xl border border-slate-800 bg-[#0e1730] space-y-4 text-xs">
                  <h3 className="font-bold text-sm text-amber-500">Edit World Cup Fixture</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Team A Name</label>
                      <input 
                        type="text" required placeholder="e.g. Argentina"
                        value={editMatchForm.teamA}
                        onChange={(e) => setEditMatchForm({...editMatchForm, teamA: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Team B Name</label>
                      <input 
                        type="text" required placeholder="e.g. Portugal"
                        value={editMatchForm.teamB}
                        onChange={(e) => setEditMatchForm({...editMatchForm, teamB: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Team A Flag Icon URL (Optional)</label>
                      <input 
                        type="text" placeholder="https://..."
                        value={editMatchForm.teamAFlag}
                        onChange={(e) => setEditMatchForm({...editMatchForm, teamAFlag: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Team B Flag Icon URL (Optional)</label>
                      <input 
                        type="text" placeholder="https://..."
                        value={editMatchForm.teamBFlag}
                        onChange={(e) => setEditMatchForm({...editMatchForm, teamBFlag: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Kickoff Date & Time (UAE Standard)</label>
                      <input 
                        type="datetime-local" required
                        value={editMatchForm.matchDateTime}
                        onChange={(e) => setEditMatchForm({...editMatchForm, matchDateTime: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Group Name</label>
                      <input 
                        type="text" placeholder="e.g. Group A"
                        value={editMatchForm.groupName}
                        onChange={(e) => setEditMatchForm({...editMatchForm, groupName: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Match Stage</label>
                      <select
                        value={editMatchForm.stage}
                        onChange={(e) => setEditMatchForm({...editMatchForm, stage: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      >
                        <option value="Group Stage">Group Stage</option>
                        <option value="Round of 16">Round of 16</option>
                        <option value="Quarter-finals">Quarter-finals</option>
                        <option value="Semi-finals">Semi-finals</option>
                        <option value="Final">Final</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 font-bold mb-1">Stadium Venue Name</label>
                      <input 
                        type="text" placeholder="e.g. MetLife Stadium"
                        value={editMatchForm.venue}
                        onChange={(e) => setEditMatchForm({...editMatchForm, venue: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-black font-bold">Save Changes</button>
                    <button type="button" onClick={() => setShowEditMatch(null)} className="px-4 py-2 rounded-lg border border-slate-800 text-slate-400">Cancel</button>
                  </div>
                </form>
              )}

              {/* Enter Final Score Form */}
              {finalScoreInput && (
                <form onSubmit={handleFinalScoreSubmit} className="p-5 rounded-xl border border-slate-800 bg-[#0e1730] space-y-4 max-w-sm text-xs">
                  <h3 className="font-bold text-sm text-white">Enter Final Match Scores</h3>
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-center font-bold text-xs">{matches.find(m=>m.id===finalScoreInput.matchId)?.teamA}</div>
                    <input 
                      type="number" required min={0}
                      value={finalScoreInput.scoreA}
                      onChange={(e) => setFinalScoreInput({...finalScoreInput, scoreA: e.target.value})}
                      className="w-12 p-2 bg-slate-950 border border-slate-850 text-center rounded text-sm text-white font-bold"
                    />
                    <span className="font-bold text-slate-400">-</span>
                    <input 
                      type="number" required min={0}
                      value={finalScoreInput.scoreB}
                      onChange={(e) => setFinalScoreInput({...finalScoreInput, scoreB: e.target.value})}
                      className="w-12 p-2 bg-slate-950 border border-slate-850 text-center rounded text-sm text-white font-bold"
                    />
                    <div className="text-center font-bold text-xs">{matches.find(m=>m.id===finalScoreInput.matchId)?.teamB}</div>
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-black font-bold">Lock Scores & Calculate Predictions</button>
                    <button type="button" onClick={() => setFinalScoreInput(null)} className="px-4 py-2 rounded-lg border border-slate-850 text-slate-400">Cancel</button>
                  </div>
                </form>
              )}

              {/* Match Table */}
              <div className="border border-slate-800 bg-[#0e1730] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-850 bg-slate-900/50 text-slate-400 uppercase font-semibold">
                        <th className="p-4">Fixture Detail</th>
                        <th className="p-4">Kickoff (UAE)</th>
                        <th className="p-4">Prediction Window</th>
                        <th className="p-4">Live Score</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {matches.map((match) => (
                        <tr key={match.id} className="hover:bg-slate-900/20">
                          <td className="p-4">
                            <span className="font-bold text-slate-200 block">{match.teamA} vs {match.teamB}</span>
                            <span className="text-[10px] text-slate-500">{match.stage} • {match.venue || 'TBD'}</span>
                          </td>
                          <td className="p-4">{new Date(match.matchDateTime).toLocaleString()}</td>
                          <td className="p-4 text-[10px] text-slate-400">
                            Opens: {new Date(match.predictionOpenAt).toLocaleString()}
                          </td>
                          <td className="p-4 font-mono font-black text-sm">
                            {match.teamAScore !== null && match.teamBScore !== null ? (
                              <span className="text-amber-500">{match.teamAScore} - {match.teamBScore}</span>
                            ) : (
                              <span className="text-slate-500">Unplayed</span>
                            )}
                          </td>
                          <td className="p-4">
                            {match.computedStatus === 'open' && (
                              <span className="text-[10px] font-bold text-emerald-400 px-2 py-0.5 bg-emerald-950/30 rounded border border-emerald-500/10">Open</span>
                            )}
                            {match.computedStatus === 'not_open' && (
                              <span className="text-[10px] font-bold text-slate-400 px-2 py-0.5 bg-slate-850 rounded">Not Open</span>
                            )}
                            {match.computedStatus === 'closed' && (
                              <span className="text-[10px] font-bold text-blue-400 px-2 py-0.5 bg-blue-950/30 rounded border border-blue-500/10">Prediction Closed</span>
                            )}
                            {match.computedStatus === 'completed' && (
                              <span className="text-[10px] font-bold text-slate-400 px-2 py-0.5 bg-slate-850 rounded">Completed</span>
                            )}
                          </td>
                          <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                            {match.computedStatus !== 'completed' && (
                              <button
                                onClick={() => setFinalScoreInput({ matchId: match.id, scoreA: '', scoreB: '' })}
                                className="px-2.5 py-1 rounded bg-slate-850 hover:bg-slate-800 text-slate-200 font-semibold border border-slate-700 text-[10px] inline-block"
                              >
                                Enter Final Score
                              </button>
                            )}
                            <button
                              onClick={() => {
                                const d = new Date(match.matchDateTime);
                                const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                                setEditMatchForm({
                                  teamA: match.teamA,
                                  teamB: match.teamB,
                                  teamAFlag: match.teamAFlag || '',
                                  teamBFlag: match.teamBFlag || '',
                                  matchDateTime: localIso,
                                  groupName: match.groupName || '',
                                  stage: match.stage,
                                  venue: match.venue || ''
                                });
                                setShowEditMatch(match);
                              }}
                              className="px-2.5 py-1 rounded bg-blue-950/40 hover:bg-blue-900/45 text-blue-400 font-semibold border border-blue-500/20 text-[10px] inline-block"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteMatch(match.id, `${match.teamA} vs ${match.teamB}`)}
                              className="px-2.5 py-1 rounded bg-red-950/40 hover:bg-red-900/45 text-red-400 font-semibold border border-red-500/20 text-[10px] inline-block"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 4. PREDICTIONS TAB */}
          {activeTab === 'predictions' && (
            <div className="space-y-6">
              <h2 className="text-xl font-black text-white">All Participant Predictions & Location Breakdown</h2>
              
              {/* Location Breakdown */}
              <div className="p-5 border border-slate-800 bg-[#0e1730] rounded-xl">
                <h3 className="text-sm font-bold text-white mb-3">Participation Count by Location</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {locationReport.map((loc, idx) => (
                    <div key={idx} className="bg-slate-900/50 p-3 rounded border border-slate-850">
                      <span className="block text-[9px] uppercase font-bold text-slate-400">{loc.emirate} - {loc.city}</span>
                      <span className="block text-xl font-black text-amber-500 mt-1">{loc.count}</span>
                      <span className="block text-[9px] text-slate-500">Area: {loc.area}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Prediction Table */}
              <div className="border border-slate-800 bg-[#0e1730] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-850 bg-slate-900/50 text-slate-400 uppercase font-semibold">
                        <th className="p-4">Customer Name</th>
                        <th className="p-4">Fixture</th>
                        <th className="p-4">Prediction Guess</th>
                        <th className="p-4">Actual Score</th>
                        <th className="p-4">Evaluation Status</th>
                        <th className="p-4">IP & Device Metadata</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {predictions.map((pred) => (
                        <tr key={pred.id} className="hover:bg-slate-900/20">
                          <td className="p-4">
                            <span className="font-bold text-slate-200 block">{pred.customer.fullName}</span>
                            <span className="text-[10px] text-slate-500">{pred.customer.mobileNumber}</span>
                          </td>
                          <td className="p-4">{pred.match.teamA} vs {pred.match.teamB}</td>
                          <td className="p-4 font-mono font-black text-amber-500 text-sm">{pred.predictedTeamAScore} - {pred.predictedTeamBScore}</td>
                          <td className="p-4 font-mono">
                            {pred.match.teamAScore !== null && pred.match.teamBScore !== null 
                              ? `${pred.match.teamAScore}-${pred.match.teamBScore}` 
                              : 'Pending'
                            }
                          </td>
                          <td className="p-4">
                            {pred.isCorrect === null ? (
                              <span className="text-[10px] font-bold text-slate-400 px-2 py-0.5 bg-slate-800 rounded">Pending Score</span>
                            ) : pred.isCorrect ? (
                              <span className="text-[10px] font-bold text-emerald-400 px-2 py-0.5 bg-emerald-950/30 rounded border border-emerald-500/10">✓ Correct Guess</span>
                            ) : (
                              <span className="text-[10px] font-bold text-red-400 px-2 py-0.5 bg-red-950/30 rounded border border-red-500/10">Incorrect</span>
                            )}
                          </td>
                          <td className="p-4">
                            <span className="text-[10px] text-slate-400 block">IP: {pred.ipAddress}</span>
                            <span className="text-[9px] text-slate-500 block truncate max-w-[200px]">{pred.deviceInfo}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 5. LUCKY DRAW TAB */}
          {activeTab === 'draw' && (
            <div className="space-y-6">
              <h2 className="text-xl font-black text-white">Automated Lucky Draw Manager</h2>

              {/* Draw Form */}
              {luckyDrawInput ? (
                <form onSubmit={handleRunLuckyDraw} className="p-5 rounded-xl border border-amber-500/20 bg-slate-900 space-y-4 max-w-sm text-xs">
                  <h3 className="font-bold text-sm text-amber-500">Run Lucky Draw</h3>
                  <div className="text-slate-300 mb-2">
                    Draw pool will include only customer profiles with EXACT correct score predictions for:
                    <span className="font-bold block mt-1 text-white">
                      {matches.find(m => m.id === luckyDrawInput.matchId)?.teamA} vs {matches.find(m => m.id === luckyDrawInput.matchId)?.teamB}
                    </span>
                  </div>
                  <div>
                    <label className="block text-slate-400 font-bold mb-1">Prize Description</label>
                    <input 
                      type="text" required placeholder="e.g. AED 1,000 Shopping Voucher"
                      value={luckyDrawInput.prize}
                      onChange={(e) => setLuckyDrawInput({...luckyDrawInput, prize: e.target.value})}
                      className="w-full bg-slate-950 border border-slate-850 p-2.5 rounded-lg outline-none focus:border-amber-500 text-white"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-black font-bold">Select Winner Randomly</button>
                    <button type="button" onClick={() => setLuckyDrawInput(null)} className="px-4 py-2 rounded-lg border border-slate-850 text-slate-400">Cancel</button>
                  </div>
                </form>
              ) : (
                // Draw pool selection list
                <div className="p-5 border border-slate-800 bg-[#0e1730] rounded-xl">
                  <h3 className="text-sm font-bold text-white mb-3">Available Match Pools</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {matches.map((m) => {
                      const alreadyDrawn = winners.some(w => w.match.id === m.id && w.status === 'active');
                      return (
                        <div key={m.id} className="bg-slate-900/40 p-4 rounded border border-slate-850 flex justify-between items-center text-xs">
                          <div>
                            <span className="font-bold text-white block">{m.teamA} vs {m.teamB}</span>
                            <span className="text-[10px] text-slate-400">Score: {m.teamAScore}-{m.teamBScore}</span>
                          </div>
                          {alreadyDrawn ? (
                            <span className="text-[10px] font-bold text-slate-500 px-2.5 py-1 bg-slate-800 rounded">Winner Selected</span>
                          ) : (
                            <button
                              onClick={() => setLuckyDrawInput({ matchId: m.id, prize: '' })}
                              className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[10px]"
                            >
                              Run Draw
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Winner history */}
              <div className="border border-slate-800 bg-[#0e1730] rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-white">Winner Selection History</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-850 bg-slate-900/50 text-slate-400 font-semibold uppercase">
                        <th className="p-4">Winner Name / Mobile</th>
                        <th className="p-4">Match / Scores</th>
                        <th className="p-4">Prize</th>
                        <th className="p-4">Draw Details</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {winners.map((w) => (
                        <tr key={w.id} className="hover:bg-slate-900/20">
                          <td className="p-4">
                            <span className="font-bold text-slate-200 block">{w.customer.fullName}</span>
                            <span className="text-[10px] text-slate-500">{w.customer.mobileNumber} • Bill: {w.customer.billNumber}</span>
                          </td>
                          <td className="p-4">
                            <span className="font-bold block">{w.match.teamA} vs {w.match.teamB}</span>
                            <span className="text-[10px] text-slate-400">Guess: {w.prediction.predictedTeamAScore}-{w.prediction.predictedTeamBScore} • Final: {w.match.teamAScore}-{w.match.teamBScore}</span>
                          </td>
                          <td className="p-4 font-bold text-amber-500">{w.prize}</td>
                          <td className="p-4">
                            <span>Draw Admin: {w.selectedByAdmin}</span>
                            <span className="block text-[10px] text-slate-500">Date: {new Date(w.drawDate).toLocaleString()}</span>
                          </td>
                          <td className="p-4">
                            {w.status === 'active' && (
                              <span className="text-[10px] font-bold text-emerald-400 px-2 py-0.5 bg-emerald-950/30 rounded border border-emerald-500/10">Active Winner</span>
                            )}
                            {w.status === 'cancelled' && (
                              <span className="text-[10px] font-bold text-red-400 px-2 py-0.5 bg-red-950/30 rounded border border-red-500/10">Cancelled</span>
                            )}
                            {w.status === 'replaced' && (
                              <span className="text-[10px] font-bold text-slate-400 px-2 py-0.5 bg-slate-800 rounded">Replaced</span>
                            )}
                          </td>
                          <td className="p-4 text-right space-x-2">
                            {w.status === 'active' && (
                              <>
                                <button
                                  onClick={() => handleUpdateWinnerStatus(w.id, 'cancelled')}
                                  className="px-2 py-0.5 rounded bg-red-950/40 border border-red-500/20 text-red-400 text-[10px]"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => handleUpdateWinnerStatus(w.id, 'replaced')}
                                  className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px]"
                                >
                                  Mark Replaced
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 6. REPORTS TAB */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <h2 className="text-xl font-black text-white">Campaign Excel & CSV Exports</h2>
              <p className="text-xs text-slate-400">Download formatted sheets containing geolocation and participant details.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Export Customer Database */}
                <div className="p-6 rounded-xl border border-slate-800 bg-[#0e1730] flex flex-col justify-between">
                  <div>
                    <FileSpreadsheet className="text-amber-500 w-12 h-12 mb-4" />
                    <h3 className="font-bold text-base text-white">Customers Export Report</h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Download a complete list of all registered participants, containing full names, mobile numbers, registered bill numbers, locations (Emirate, City, Area, GPS coords), OTP verification status, and registration timestamps.
                    </p>
                  </div>
                  <a
                    href="/api/admin/export/customers"
                    className="mt-6 w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-black text-center font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Download size={14} />
                    <span>Download Customers CSV</span>
                  </a>
                </div>

                {/* Export Winner Database */}
                <div className="p-6 rounded-xl border border-slate-800 bg-[#0e1730] flex flex-col justify-between">
                  <div>
                    <FileSpreadsheet className="text-emerald-500 w-12 h-12 mb-4" />
                    <h3 className="font-bold text-base text-white">Winners Export Report</h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Download a comprehensive audited lucky draw winner history sheet. Includes winner contact details, bill numbers, location parameters, prediction score guesses, final match outcomes, draw prizes, draw operators, and timestamps.
                    </p>
                  </div>
                  <a
                    href="/api/admin/export/winners"
                    className="mt-6 w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-center font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Download size={14} />
                    <span>Download Winners CSV</span>
                  </a>
                </div>

              </div>
            </div>
          )}

          {/* 7. AUDIT LOGS TAB */}
          {activeTab === 'logs' && (
            <div className="space-y-6">
              <h2 className="text-xl font-black text-white">OTP Verification Attempts & Security Audits</h2>
              
              <div className="grid grid-cols-1 gap-6">
                
                {/* OTP Verification Attempts */}
                <div className="border border-slate-800 bg-[#0e1730] rounded-xl p-5">
                  <h3 className="text-sm font-bold text-white mb-4">OTP SMS Code Request Logs</h3>
                  <div className="overflow-x-auto text-xs">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-850 bg-slate-900/50 text-slate-400 font-semibold uppercase">
                          <th className="p-3">Mobile Number</th>
                          <th className="p-3">Simulated OTP Code</th>
                          <th className="p-3">Expires At</th>
                          <th className="p-3">Verification Timestamp</th>
                          <th className="p-3">Attempts</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850">
                        {otpLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-900/10">
                            <td className="p-3 font-mono">{log.mobileNumber}</td>
                            <td className="p-3 font-mono font-bold text-amber-500">{log.otpCodePlain || 'N/A'}</td>
                            <td className="p-3">{new Date(log.expiresAt).toLocaleString()}</td>
                            <td className="p-3">{log.verifiedAt ? new Date(log.verifiedAt).toLocaleString() : 'N/A'}</td>
                            <td className="p-3 font-mono">{log.attempts}/3</td>
                            <td className="p-3">
                              {log.status === 'verified' && <span className="text-emerald-400 font-bold px-1.5 py-0.5 rounded bg-emerald-950/20">Verified</span>}
                              {log.status === 'pending' && <span className="text-slate-400 font-bold px-1.5 py-0.5 rounded bg-slate-800">Pending</span>}
                              {log.status === 'expired' && <span className="text-slate-500 font-bold px-1.5 py-0.5 rounded bg-slate-850">Expired</span>}
                              {log.status === 'blocked' && <span className="text-red-500 font-bold px-1.5 py-0.5 rounded bg-red-950/20">Blocked</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            </div>
          )}

        </main>
      </div>

    </div>
  );
}
