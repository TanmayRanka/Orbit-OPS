import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GlobeAltIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  SignalIcon,
  BoltIcon,
  ChartBarIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

import { getSatellites } from '../services/api';

const Satellites = () => {
  const [satellites, setSatellites] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSatellite, setSelectedSatellite] = useState(null);
  const [filters, setFilters] = useState({
    status: [],
    operator: [],
    purpose: [],
    orbit: [],
    powerStatus: [],
    altitudeRange: { min: 0, max: 50000 }
  });
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('table');

  // Map backend object to frontend format
  const mapSatellite = (obj) => {
    const alt = obj.altitude || 0;
    let orbit = 'LEO';
    if (alt > 35000) orbit = 'GEO';
    else if (alt > 2000) orbit = 'MEO';
    else if (obj.inclination > 95) orbit = 'SSO';

    const isActive = obj.status === 'active';

    return {
      id: obj.catalog_number || obj.id,
      name: obj.name,
      operator: obj.operator || 'Unknown',
      purpose: obj.object_type === 'satellite' ? 'Earth Observation' : obj.object_type,
      status: isActive ? 'operational' : 'non-operational',
      powerStatus: isActive ? 'nominal' : 'off',
      launchDate: new Date(obj.epoch || obj.launch_date || Date.now()),
      altitude: alt,
      velocity: 7.5,
      mass: 1000,
      orbit,
      inclination: obj.inclination || 0,
      period: obj.orbital_period || 90,
      apogee: obj.apogee || alt,
      perigee: obj.perigee || alt,
      signalStrength: isActive ? 85 + Math.random() * 15 : 0,
      batteryLevel: isActive ? 70 + Math.random() * 30 : 0,
      solarPanelEfficiency: isActive ? 80 + Math.random() * 20 : 0,
      lastContact: new Date(Date.now() - Math.random() * 3600000),
      nextPass: new Date(Date.now() + Math.random() * 3600000 * 2),
      riskLevel: obj.risk_level || 'low',
      eccentricity: obj.eccentricity || 0,
    };
  };

  // Load satellite data from real backend
  useEffect(() => {
    const loadSatellites = async () => {
      try {
        const data = await getSatellites();
        setSatellites(data.map(mapSatellite));
      } catch (error) {
        console.error('Failed to load satellites:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadSatellites();
  }, []);

  // Filter and sort satellites
  const filteredSatellites = useMemo(() => {
    let filtered = [...satellites];

    if (searchQuery) {
      filtered = filtered.filter(s =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(s.id).toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.operator.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filters.status.length > 0)
      filtered = filtered.filter(s => filters.status.includes(s.status));
    if (filters.operator.length > 0)
      filtered = filtered.filter(s => filters.operator.includes(s.operator));
    if (filters.orbit.length > 0)
      filtered = filtered.filter(s => filters.orbit.includes(s.orbit));

    filtered = filtered.filter(s =>
      s.altitude >= filters.altitudeRange.min &&
      s.altitude <= filters.altitudeRange.max
    );

    filtered.sort((a, b) => {
      let aVal = a[sortBy], bVal = b[sortBy];
      if (typeof aVal === 'string') { aVal = aVal.toLowerCase(); bVal = bVal.toLowerCase(); }
      return sortOrder === 'asc' ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
    });

    return filtered;
  }, [satellites, searchQuery, filters, sortBy, sortOrder]);

  const handleSort = (field) => {
    if (sortBy === field) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    else { setSortBy(field); setSortOrder('asc'); }
  };

  const exportData = (format) => {
    const rows = filteredSatellites.map(s => ({
      ID: s.id, Name: s.name, Operator: s.operator,
      Status: s.status, Altitude: s.altitude.toFixed(1),
      Inclination: s.inclination.toFixed(2), Orbit: s.orbit,
      Period: s.period.toFixed(1), RiskLevel: s.riskLevel
    }));
    if (format === 'csv') {
      const csv = [Object.keys(rows[0]).join(','), ...rows.map(r => Object.values(r).join(','))].join('\n');
      downloadFile(csv, 'satellites.csv', 'text/csv');
    } else {
      downloadFile(JSON.stringify(rows, null, 2), 'satellites.json', 'application/json');
    }
  };

  const downloadFile = (content, filename, type) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = filename;
    a.click();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'operational': return 'text-green-400 bg-green-500/20';
      case 'non-operational': return 'text-red-400 bg-red-500/20';
      case 'partially-operational': return 'text-yellow-400 bg-yellow-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'operational': return <CheckCircleIcon className="w-4 h-4 text-green-400" />;
      case 'non-operational': return <ExclamationTriangleIcon className="w-4 h-4 text-red-400" />;
      default: return <ClockIcon className="w-4 h-4 text-gray-400" />;
    }
  };

  const getPowerStatusColor = (ps) => {
    switch (ps) {
      case 'nominal': return 'text-green-400';
      case 'degraded': return 'text-yellow-400';
      case 'critical': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const SatelliteCard = ({ satellite }) => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-card p-4 hover:bg-dark-lighter/30 transition-colors cursor-pointer"
      onClick={() => setSelectedSatellite(satellite)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-2">
          <GlobeAltIcon className="w-5 h-5 text-neon-blue" />
          <div>
            <h3 className="font-medium text-white text-sm">{satellite.name}</h3>
            <p className="text-xs text-gray-400">{satellite.id}</p>
          </div>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(satellite.status)}`}>
          {satellite.status.replace('-', ' ').toUpperCase()}
        </span>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-400">Operator:</span>
          <span className="text-gray-300">{satellite.operator}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Altitude:</span>
          <span className="text-white">{satellite.altitude.toFixed(0)} km</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Orbit:</span>
          <span className="text-white">{satellite.orbit}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Risk:</span>
          <span className={`capitalize font-medium ${satellite.riskLevel === 'critical' ? 'text-red-400' :
              satellite.riskLevel === 'high' ? 'text-orange-400' :
                satellite.riskLevel === 'medium' ? 'text-yellow-400' : 'text-green-400'
            }`}>{satellite.riskLevel}</span>
        </div>
      </div>
    </motion.div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-600/30 rounded w-64"></div>
            <div className="h-12 bg-gray-600/20 rounded"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="h-48 bg-gray-600/20 rounded"></div>
              ))}
            </div>
          </div>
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
            <GlobeAltIcon className="w-8 h-8 text-neon-blue" />
            <div>
              <h1 className="text-3xl font-bold text-white">Satellites</h1>
              <p className="text-gray-400">Monitor active and inactive satellite systems</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <div className="glass-card px-4 py-2">
              <span className="text-sm text-gray-400">Operational: </span>
              <span className="text-lg font-bold text-green-400">
                {filteredSatellites.filter(s => s.status === 'operational').length.toLocaleString()}
              </span>
            </div>
            <div className="glass-card px-4 py-2">
              <span className="text-sm text-gray-400">Total: </span>
              <span className="text-lg font-bold text-neon-blue">{filteredSatellites.length.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Search and Controls */}
        <div className="glass-card p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search satellites..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-dark-lighter border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-neon-blue focus:ring-1 focus:ring-neon-blue"
              />
            </div>
            <div className="flex items-center space-x-3">
              <div className="flex items-center bg-dark-lighter rounded-lg p-1">
                <button onClick={() => setViewMode('table')}
                  className={`px-3 py-1 rounded text-sm transition-colors ${viewMode === 'table' ? 'bg-neon-blue text-dark' : 'text-gray-400'}`}>
                  Table
                </button>
                <button onClick={() => setViewMode('grid')}
                  className={`px-3 py-1 rounded text-sm transition-colors ${viewMode === 'grid' ? 'bg-neon-blue text-dark' : 'text-gray-400'}`}>
                  Grid
                </button>
              </div>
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
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Status</label>
                    <select multiple className="w-full bg-dark-lighter border border-gray-600 rounded-lg text-white p-2"
                      onChange={(e) => setFilters(prev => ({ ...prev, status: Array.from(e.target.selectedOptions, o => o.value) }))}>
                      <option value="operational">Operational</option>
                      <option value="non-operational">Non-operational</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Orbit Type</label>
                    <select multiple className="w-full bg-dark-lighter border border-gray-600 rounded-lg text-white p-2"
                      onChange={(e) => setFilters(prev => ({ ...prev, orbit: Array.from(e.target.selectedOptions, o => o.value) }))}>
                      <option value="LEO">LEO</option>
                      <option value="MEO">MEO</option>
                      <option value="GEO">GEO</option>
                      <option value="SSO">SSO</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Altitude Range (km)</label>
                    <div className="flex space-x-2">
                      <input type="number" placeholder="Min" className="w-full bg-dark-lighter border border-gray-600 rounded-lg text-white p-2 text-sm"
                        onChange={(e) => setFilters(prev => ({ ...prev, altitudeRange: { ...prev.altitudeRange, min: Number(e.target.value) } }))} />
                      <input type="number" placeholder="Max" className="w-full bg-dark-lighter border border-gray-600 rounded-lg text-white p-2 text-sm"
                        onChange={(e) => setFilters(prev => ({ ...prev, altitudeRange: { ...prev.altitudeRange, max: Number(e.target.value) || 50000 } }))} />
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <button onClick={() => setFilters({ status: [], operator: [], purpose: [], orbit: [], powerStatus: [], altitudeRange: { min: 0, max: 50000 } })}
                    className="text-sm text-gray-400 hover:text-white transition-colors">
                    Clear All Filters
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Satellites Display */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredSatellites.map(s => <SatelliteCard key={s.id} satellite={s} />)}
          </div>
        ) : (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-dark-lighter/50">
                  <tr>
                    <th className="px-6 py-4 text-left">
                      <button onClick={() => handleSort('name')} className="text-gray-400 hover:text-white">Satellite</button>
                    </th>
                    <th className="px-6 py-4 text-left">
                      <button onClick={() => handleSort('operator')} className="text-gray-400 hover:text-white">Operator</button>
                    </th>
                    <th className="px-6 py-4 text-left">Orbit</th>
                    <th className="px-6 py-4 text-left">Status</th>
                    <th className="px-6 py-4 text-left">
                      <button onClick={() => handleSort('altitude')} className="text-gray-400 hover:text-white">Altitude</button>
                    </th>
                    <th className="px-6 py-4 text-left">Risk</th>
                    <th className="px-6 py-4 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {filteredSatellites.map((s, i) => (
                    <motion.tr key={s.id}
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: Math.min(i * 0.01, 0.5) }}
                      className="hover:bg-dark-lighter/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <GlobeAltIcon className="w-5 h-5 text-neon-blue flex-shrink-0" />
                          <div>
                            <div className="text-white font-medium">{s.name}</div>
                            <div className="text-sm text-gray-400">{s.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-300">{s.operator}</td>
                      <td className="px-6 py-4 text-gray-300">{s.orbit}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(s.status)}
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(s.status)}`}>
                            {s.status.replace('-', ' ').toUpperCase()}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-300">{s.altitude.toFixed(0)} km</td>
                      <td className="px-6 py-4">
                        <span className={`capitalize font-medium text-sm ${s.riskLevel === 'critical' ? 'text-red-400' :
                            s.riskLevel === 'high' ? 'text-orange-400' :
                              s.riskLevel === 'medium' ? 'text-yellow-400' : 'text-green-400'
                          }`}>{s.riskLevel}</span>
                      </td>
                      <td className="px-6 py-4">
                        <button onClick={() => setSelectedSatellite(s)} className="text-neon-blue hover:text-neon-purple transition-colors">
                          <EyeIcon className="w-4 h-4" />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Detail Modal */}
        <AnimatePresence>
          {selectedSatellite && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              onClick={() => setSelectedSatellite(null)}>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="glass-card p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold text-white">{selectedSatellite.name}</h3>
                  <button onClick={() => setSelectedSatellite(null)} className="text-gray-400 hover:text-white text-xl">×</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-neon-blue">Basic Information</h4>
                    <div className="space-y-3 text-sm">
                      {[
                        ['Catalog #', selectedSatellite.id],
                        ['Operator', selectedSatellite.operator],
                        ['Status', selectedSatellite.status.replace('-', ' ').toUpperCase()],
                        ['Risk Level', selectedSatellite.riskLevel],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between">
                          <span className="text-gray-400">{label}:</span>
                          <span className="text-white">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-neon-blue">Orbital Parameters</h4>
                    <div className="space-y-3 text-sm">
                      {[
                        ['Altitude', `${selectedSatellite.altitude.toFixed(1)} km`],
                        ['Inclination', `${selectedSatellite.inclination.toFixed(2)}°`],
                        ['Period', `${selectedSatellite.period.toFixed(1)} min`],
                        ['Orbit Type', selectedSatellite.orbit],
                        ['Eccentricity', selectedSatellite.eccentricity.toFixed(6)],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between">
                          <span className="text-gray-400">{label}:</span>
                          <span className="text-white">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-lg font-semibold text-neon-blue">System Status</h4>
                    <div className="space-y-3 text-sm">
                      {[
                        ['Signal Strength', `${selectedSatellite.signalStrength.toFixed(1)}%`],
                        ['Battery Level', `${selectedSatellite.batteryLevel.toFixed(1)}%`],
                        ['Solar Efficiency', `${selectedSatellite.solarPanelEfficiency.toFixed(1)}%`],
                        ['Last Contact', selectedSatellite.lastContact.toLocaleTimeString()],
                        ['Next Pass', selectedSatellite.nextPass.toLocaleTimeString()],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between">
                          <span className="text-gray-400">{label}:</span>
                          <span className="text-white">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex space-x-3">
                  <button className="neon-button flex-1 py-2">Track Satellite</button>
                  <button className="glass-button flex-1 py-2">Communication Log</button>
                  <button className="glass-button flex-1 py-2">Generate Report</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Satellites;