import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ExclamationTriangleIcon,
  BellIcon,
  ShieldExclamationIcon,
  ClockIcon,
  CheckCircleIcon,
  XMarkIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  BoltIcon,
  FireIcon,
  InformationCircleIcon,
  CogIcon,
  PlayIcon,
  PauseIcon
} from '@heroicons/react/24/outline';

import { getAlerts } from '../services/api';

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [filters, setFilters] = useState({
    severity: [],
    type: [],
    status: [],
    source: []
  });
  const [sortBy, setSortBy] = useState('timestamp');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [realTimeEnabled, setRealTimeEnabled] = useState(true);
  const [alertSettings] = useState({
    soundEnabled: true,
    desktopNotifications: true,
    emailNotifications: false,
    autoAcknowledge: false
  });

  // Map backend alert to frontend format
  const mapAlert = (obj) => ({
    id: obj.id || `ALERT-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
    title: obj.severity === 'critical' || obj.severity === 'high'
      ? 'Potential Collision Detected'
      : 'Conjunction Warning',
    description: obj.description ||
      `${(obj.severity || 'medium').charAt(0).toUpperCase() + (obj.severity || 'medium').slice(1)} risk conjunction between ` +
      `${obj.object1?.name || 'Object A'} and ${obj.object2?.name || 'Object B'}. ` +
      `Miss distance: ${obj.miss_distance?.toFixed(2) || '?'} km. ` +
      `Collision probability: ${((obj.collision_probability || 0) * 100).toFixed(3)}%.`,
    severity: obj.severity || 'medium',
    type: 'collision',
    status: obj.status === 'active' ? 'active' : obj.status === 'monitoring' ? 'investigating' : 'resolved',
    source: 'TLE',
    timestamp: new Date(obj.closest_approach_time || obj.created_at || Date.now()),
    acknowledgedBy: null,
    acknowledgedAt: null,
    resolvedAt: obj.status === 'resolved' ? new Date() : null,
    affectedObjects: 2,
    coordinates: {
      lat: Math.random() * 180 - 90,
      lng: Math.random() * 360 - 180,
    },
    probability: (obj.collision_probability || 0) * 100,
    timeToEvent: obj.time_to_approach ? obj.time_to_approach / 60 : null,
    recommendations: obj.severity === 'critical'
      ? ['Initiate collision avoidance maneuver immediately', 'Notify satellite operator', 'Alert ground control']
      : obj.severity === 'high'
        ? ['Monitor conjunction closely', 'Prepare avoidance maneuver', 'Update orbital predictions']
        : ['Continue routine monitoring', 'Update tracking data'],
    object1: obj.object1,
    object2: obj.object2,
    miss_distance: obj.miss_distance,
    altitude: obj.altitude,
    relative_velocity: obj.relative_velocity,
  });

  // Load alerts from real backend
  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const data = await getAlerts();
        setAlerts(data.map(mapAlert));
      } catch (error) {
        console.error('Failed to load alerts:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadAlerts();
  }, []);

  // Real-time refresh (re-fetch from backend every 30s)
  useEffect(() => {
    if (!realTimeEnabled) return;
    const interval = setInterval(async () => {
      try {
        const data = await getAlerts();
        setAlerts(data.map(mapAlert));
      } catch (e) {
        console.error('Real-time refresh failed:', e);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [realTimeEnabled]);

  // Filter and sort alerts
  const filteredAlerts = useMemo(() => {
    let filtered = [...alerts];

    if (searchQuery) {
      filtered = filtered.filter(a =>
        a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.source.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filters.severity.length > 0) filtered = filtered.filter(a => filters.severity.includes(a.severity));
    if (filters.type.length > 0) filtered = filtered.filter(a => filters.type.includes(a.type));
    if (filters.status.length > 0) filtered = filtered.filter(a => filters.status.includes(a.status));
    if (filters.source.length > 0) filtered = filtered.filter(a => filters.source.includes(a.source));

    filtered.sort((a, b) => {
      let aVal = a[sortBy], bVal = b[sortBy];
      if (sortBy === 'timestamp') { aVal = new Date(aVal); bVal = new Date(bVal); }
      if (typeof aVal === 'string') { aVal = aVal.toLowerCase(); bVal = bVal.toLowerCase(); }
      return sortOrder === 'asc' ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
    });

    return filtered;
  }, [alerts, searchQuery, filters, sortBy, sortOrder]);

  const acknowledgeAlert = (alertId) => {
    setAlerts(prev => prev.map(a =>
      a.id === alertId ? { ...a, status: 'acknowledged', acknowledgedBy: 'Current User', acknowledgedAt: new Date() } : a
    ));
  };

  const resolveAlert = (alertId) => {
    setAlerts(prev => prev.map(a =>
      a.id === alertId ? { ...a, status: 'resolved', resolvedAt: new Date() } : a
    ));
  };

  const exportData = (format) => {
    const rows = filteredAlerts.map(a => ({
      ID: a.id, Title: a.title, Severity: a.severity,
      Type: a.type, Status: a.status, Source: a.source,
      Timestamp: a.timestamp.toISOString(),
      Probability: a.probability.toFixed(1) + '%',
      'Time to Event (min)': a.timeToEvent ? a.timeToEvent.toFixed(0) : 'N/A',
    }));
    if (format === 'csv') {
      const csv = [Object.keys(rows[0]).join(','), ...rows.map(r => Object.values(r).join(','))].join('\n');
      downloadFile(csv, 'alerts.csv', 'text/csv');
    } else {
      downloadFile(JSON.stringify(rows, null, 2), 'alerts.json', 'application/json');
    }
  };

  const downloadFile = (content, filename, type) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = filename;
    a.click();
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'critical': return <FireIcon className="w-5 h-5 text-red-500" />;
      case 'high': return <ExclamationTriangleIcon className="w-5 h-5 text-orange-500" />;
      case 'medium': return <ShieldExclamationIcon className="w-5 h-5 text-yellow-500" />;
      default: return <InformationCircleIcon className="w-5 h-5 text-blue-500" />;
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'high': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'low': return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'active': return <BellIcon className="w-4 h-4 text-red-400" />;
      case 'acknowledged': return <ClockIcon className="w-4 h-4 text-yellow-400" />;
      case 'resolved': return <CheckCircleIcon className="w-4 h-4 text-green-400" />;
      case 'investigating': return <EyeIcon className="w-4 h-4 text-blue-400" />;
      default: return <BellIcon className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-red-400 bg-red-500/20';
      case 'acknowledged': return 'text-yellow-400 bg-yellow-500/20';
      case 'resolved': return 'text-green-400 bg-green-500/20';
      case 'investigating': return 'text-blue-400 bg-blue-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const AlertCard = ({ alert }) => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`glass-card p-4 border-l-4 hover:bg-opacity-95 transition-all duration-300 cursor-pointer ${getSeverityColor(alert.severity)}`}
      onClick={() => setSelectedAlert(alert)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          {getSeverityIcon(alert.severity)}
          <div>
            <h3 className="font-medium text-white">{alert.title}</h3>
            <p className="text-xs text-gray-400">{alert.id}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(alert.severity)}`}>
            {alert.severity.toUpperCase()}
          </span>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(alert.status)}`}>
            {alert.status.toUpperCase()}
          </span>
        </div>
      </div>

      <p className="text-sm text-gray-300 mb-3 line-clamp-2">{alert.description}</p>

      <div className="flex items-center justify-between text-xs text-gray-400">
        <div className="flex items-center space-x-4">
          <span>Source: {alert.source}</span>
          <span>Objects: {alert.affectedObjects}</span>
          {alert.probability > 0 && <span>Risk: {alert.probability.toFixed(2)}%</span>}
          {alert.miss_distance && <span>Miss dist: {alert.miss_distance.toFixed(2)} km</span>}
        </div>
        <span>{alert.timestamp.toLocaleString()}</span>
      </div>

      {alert.status === 'active' && (
        <div className="mt-3 flex space-x-2">
          <button
            onClick={(e) => { e.stopPropagation(); acknowledgeAlert(alert.id); }}
            className="text-xs px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded hover:bg-yellow-500/30 transition-colors"
          >
            Acknowledge
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); resolveAlert(alert.id); }}
            className="text-xs px-3 py-1 bg-green-500/20 text-green-400 rounded hover:bg-green-500/30 transition-colors"
          >
            Resolve
          </button>
        </div>
      )}
    </motion.div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark p-6">
        <div className="max-w-7xl mx-auto animate-pulse space-y-6">
          <div className="h-8 bg-gray-600/30 rounded w-64"></div>
          <div className="h-12 bg-gray-600/20 rounded"></div>
          {[...Array(6)].map((_, i) => <div key={i} className="h-32 bg-gray-600/20 rounded"></div>)}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <BellIcon className="w-8 h-8 text-neon-blue" />
            <div>
              <h1 className="text-3xl font-bold text-white">Alerts</h1>
              <p className="text-gray-400">Real-time collision warnings and risk monitoring</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <div className="glass-card px-4 py-2">
              <span className="text-sm text-gray-400">Active: </span>
              <span className="text-lg font-bold text-red-400">
                {filteredAlerts.filter(a => a.status === 'active').length}
              </span>
            </div>
            <div className="glass-card px-4 py-2">
              <span className="text-sm text-gray-400">Critical: </span>
              <span className="text-lg font-bold text-orange-400">
                {filteredAlerts.filter(a => a.severity === 'critical').length}
              </span>
            </div>
            <div className="glass-card px-4 py-2">
              <span className="text-sm text-gray-400">Total: </span>
              <span className="text-lg font-bold text-neon-blue">{filteredAlerts.length}</span>
            </div>
            <button
              onClick={() => setRealTimeEnabled(!realTimeEnabled)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${realTimeEnabled ? 'bg-green-500/20 text-green-400' : 'glass-button'
                }`}
            >
              {realTimeEnabled ? <PauseIcon className="w-4 h-4" /> : <PlayIcon className="w-4 h-4" />}
              <span>{realTimeEnabled ? 'Live' : 'Paused'}</span>
            </button>
          </div>
        </div>

        {/* Search and Controls */}
        <div className="glass-card p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search alerts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-dark-lighter border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-neon-blue focus:ring-1 focus:ring-neon-blue"
              />
            </div>
            <div className="flex items-center space-x-3">
              <button onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${showFilters ? 'bg-neon-blue text-dark' : 'glass-button'}`}>
                <FunnelIcon className="w-4 h-4" />
                <span>Filters</span>
              </button>
              <div className="relative group">
                <button className="flex items-center space-x-2 glass-button px-4 py-2">
                  <ArrowDownTrayIcon className="w-4 h-4" />
                  <span>Export</span>
                </button>
                <div className="absolute right-0 top-full mt-2 w-48 glass-card p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                  <button onClick={() => exportData('csv')} className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-dark-lighter rounded">Export as CSV</button>
                  <button onClick={() => exportData('json')} className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-dark-lighter rounded">Export as JSON</button>
                </div>
              </div>
            </div>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                className="mt-6 pt-6 border-t border-gray-700 overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Severity', key: 'severity', options: ['critical', 'high', 'medium', 'low', 'info'] },
                    { label: 'Type', key: 'type', options: ['collision', 'debris', 'communication', 'system', 'orbital'] },
                    { label: 'Status', key: 'status', options: ['active', 'acknowledged', 'resolved', 'investigating'] },
                    { label: 'Source', key: 'source', options: ['TLE', 'Radar', 'Optical', 'Satellite', 'Ground Station', 'AI Prediction'] },
                  ].map(({ label, key, options }) => (
                    <div key={key}>
                      <label className="block text-sm font-medium text-gray-400 mb-2">{label}</label>
                      <select multiple className="w-full bg-dark-lighter border border-gray-600 rounded-lg text-white p-2"
                        onChange={(e) => setFilters(prev => ({ ...prev, [key]: Array.from(e.target.selectedOptions, o => o.value) }))}>
                        {options.map(o => <option key={o} value={o}>{o.charAt(0).toUpperCase() + o.slice(1)}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-end">
                  <button onClick={() => setFilters({ severity: [], type: [], status: [], source: [] })}
                    className="text-sm text-gray-400 hover:text-white transition-colors">
                    Clear All Filters
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Alerts List */}
        <div className="space-y-4">
          {filteredAlerts.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <CheckCircleIcon className="w-16 h-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No Active Alerts</h3>
              <p className="text-gray-400">All systems nominal. No collision warnings at this time.</p>
            </div>
          ) : (
            <AnimatePresence>
              {filteredAlerts.map(alert => <AlertCard key={alert.id} alert={alert} />)}
            </AnimatePresence>
          )}
        </div>

        {/* Alert Detail Modal */}
        <AnimatePresence>
          {selectedAlert && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              onClick={() => setSelectedAlert(null)}>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="glass-card p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    {getSeverityIcon(selectedAlert.severity)}
                    <h3 className="text-2xl font-bold text-white">{selectedAlert.title}</h3>
                  </div>
                  <button onClick={() => setSelectedAlert(null)} className="text-gray-400 hover:text-white text-xl">×</button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-2 space-y-4">
                    <div>
                      <h4 className="text-lg font-semibold text-neon-blue mb-2">Description</h4>
                      <p className="text-gray-300">{selectedAlert.description}</p>
                    </div>
                    {selectedAlert.object1 && (
                      <div>
                        <h4 className="text-lg font-semibold text-neon-blue mb-2">Objects Involved</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Object 1:</span>
                            <span className="text-white">{selectedAlert.object1.name} ({selectedAlert.object1.type})</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Object 2:</span>
                            <span className="text-white">{selectedAlert.object2?.name} ({selectedAlert.object2?.type})</span>
                          </div>
                        </div>
                      </div>
                    )}
                    <div>
                      <h4 className="text-lg font-semibold text-neon-blue mb-2">Recommendations</h4>
                      <ul className="space-y-2">
                        {selectedAlert.recommendations.map((rec, i) => (
                          <li key={i} className="flex items-center space-x-2 text-gray-300">
                            <CheckCircleIcon className="w-4 h-4 text-green-400 flex-shrink-0" />
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-neon-blue">Alert Details</h4>
                    <div className="space-y-3 text-sm">
                      {[
                        ['Alert ID', selectedAlert.id],
                        ['Type', selectedAlert.type],
                        ['Source', selectedAlert.source],
                        ['Timestamp', selectedAlert.timestamp.toLocaleString()],
                        ['Probability', selectedAlert.probability.toFixed(3) + '%'],
                        selectedAlert.miss_distance && ['Miss Distance', selectedAlert.miss_distance.toFixed(2) + ' km'],
                        selectedAlert.altitude && ['Altitude', selectedAlert.altitude.toFixed(0) + ' km'],
                        selectedAlert.relative_velocity && ['Rel. Velocity', selectedAlert.relative_velocity.toFixed(1) + ' km/s'],
                        selectedAlert.timeToEvent && ['Time to Event', selectedAlert.timeToEvent.toFixed(0) + ' min'],
                        selectedAlert.acknowledgedBy && ['Acknowledged By', selectedAlert.acknowledgedBy],
                      ].filter(Boolean).map(([label, value]) => (
                        <div key={label} className="flex justify-between">
                          <span className="text-gray-400">{label}:</span>
                          <span className="text-white text-right">{value}</span>
                        </div>
                      ))}
                      <div className="flex justify-between">
                        <span className="text-gray-400">Severity:</span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(selectedAlert.severity)}`}>
                          {selectedAlert.severity.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Status:</span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(selectedAlert.status)}`}>
                          {selectedAlert.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  {selectedAlert.status === 'active' && (
                    <>
                      <button onClick={() => { acknowledgeAlert(selectedAlert.id); setSelectedAlert(null); }}
                        className="flex-1 min-w-[150px] py-3 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition-colors">
                        Acknowledge Alert
                      </button>
                      <button onClick={() => { resolveAlert(selectedAlert.id); setSelectedAlert(null); }}
                        className="flex-1 min-w-[150px] py-3 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors">
                        Mark Resolved
                      </button>
                    </>
                  )}
                  <button onClick={() => setSelectedAlert(null)}
                    className="flex-1 min-w-[150px] py-3 glass-button rounded-lg">
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Alerts;