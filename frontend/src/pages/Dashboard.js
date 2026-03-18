import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  GlobeAltIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

// Components
import StatsCard from '../components/Dashboard/StatsCard';
import ObjectList from '../components/Dashboard/ObjectList';
import FilterPanel from '../components/Dashboard/FilterPanel';

// Real API
import { getStats, getDebris } from '../services/api';

const Dashboard = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Data states
  const [stats, setStats] = useState({
    totalObjects: 0,
    activeSatellites: 0,
    debrisCount: 0,
    highRiskCollisions: 0,
    lastUpdate: null
  });

  const [objects, setObjects] = useState([]);
  const [filteredObjects, setFilteredObjects] = useState([]);
  const [filters, setFilters] = useState({
    type: 'all',
    altitude: { min: 0, max: 2000 },
    risk: 'all',
    status: 'all'
  });

  // Fetch dashboard data from real backend
  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);

      const [statsData, objectsData] = await Promise.all([
        getStats(),
        getDebris({ limit: 200 })
      ]);

      // Map backend stats to frontend format
      setStats({
        totalObjects: statsData.total_tracked_objects || 0,
        activeSatellites: statsData.active_satellites || 0,
        debrisCount: statsData.debris_objects || 0,
        highRiskCollisions: statsData.high_risk_collisions || 0,
        lastUpdate: statsData.last_update
      });

      // Map backend objects to frontend format
      const mapped = objectsData.map(obj => ({
        id: obj.catalog_number || obj.id,
        name: obj.name,
        type: obj.object_type === 'rocket_body' ? 'rocket' : obj.object_type,
        altitude: Math.round(obj.altitude || 0),
        inclination: obj.inclination || 0,
        status: obj.status || 'unknown',
        risk: obj.risk_level || 'low',
        operator: obj.operator || 'Unknown',
        launchDate: obj.epoch || 'Unknown',
        position: { lat: obj.latitude || 0, lng: obj.longitude || 0 },
        velocity: 7.5
      }));

      setObjects(mapped);
      setFilteredObjects(mapped);
      setLastUpdate(new Date());

      // Notify about high risk objects
      const highRisk = mapped.filter(o => o.risk === 'critical' || o.risk === 'high');
      if (highRisk.length > 0) {
        toast.error(`⚠️ ${highRisk.length} high-risk objects detected`, {
          duration: 5000,
          position: 'top-right'
        });
      }

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data. Is the backend running?');
    } finally {
      setIsLoading(false);
    }
  };

  // Filter objects based on current filters
  useEffect(() => {
    let filtered = objects;

    if (searchQuery) {
      filtered = filtered.filter(obj =>
        obj.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(obj.id).toLowerCase().includes(searchQuery.toLowerCase()) ||
        (obj.operator || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (filters.type !== 'all') {
      filtered = filtered.filter(obj => obj.type === filters.type);
    }

    filtered = filtered.filter(obj =>
      obj.altitude >= filters.altitude.min && obj.altitude <= filters.altitude.max
    );

    if (filters.risk !== 'all') {
      filtered = filtered.filter(obj => obj.risk === filters.risk);
    }

    if (filters.status !== 'all') {
      filtered = filtered.filter(obj => obj.status === filters.status);
    }

    setFilteredObjects(filtered);
  }, [objects, searchQuery, filters]);

  // Auto-refresh
  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(fetchDashboardData, 30000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  // Initial load
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRefresh = () => {
    fetchDashboardData();
    toast.success('Data refreshed successfully');
  };

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.6, staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.5 } }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="p-6 space-y-6 min-h-full bg-gradient-to-br from-dark-primary via-dark-secondary to-dark-primary"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Mission Control Dashboard</h1>
          <p className="text-gray-400">Real-time space debris monitoring and tracking</p>
        </div>

        <div className="flex items-center space-x-4 mt-4 lg:mt-0">
          <div className="flex items-center space-x-2 text-sm text-gray-400">
            <ClockIcon className="w-4 h-4" />
            <span>Last update: {lastUpdate.toLocaleTimeString()}</span>
          </div>

          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-colors ${autoRefresh
              ? 'bg-neon-green/20 text-neon-green border border-neon-green/30'
              : 'bg-dark-lighter text-gray-400 border border-gray-600'
              }`}
          >
            <ArrowPathIcon className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
            <span>Auto Refresh</span>
          </button>

          <button
            onClick={handleRefresh}
            className="neon-button px-4 py-2 text-sm"
            disabled={isLoading}
          >
            <ArrowPathIcon className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Objects"
          value={stats.totalObjects.toLocaleString()}
          icon={GlobeAltIcon}
          color="blue"
          trend="+2.3%"
          isLoading={isLoading}
        />
        <StatsCard
          title="Active Satellites"
          value={stats.activeSatellites.toLocaleString()}
          icon={CheckCircleIcon}
          color="green"
          trend="+1.8%"
          isLoading={isLoading}
        />
        <StatsCard
          title="Space Debris"
          value={stats.debrisCount.toLocaleString()}
          icon={ExclamationTriangleIcon}
          color="yellow"
          trend="+0.5%"
          isLoading={isLoading}
        />
        <StatsCard
          title="High Risk Collisions"
          value={stats.highRiskCollisions}
          icon={ExclamationTriangleIcon}
          color="red"
          trend="-5.2%"
          isLoading={isLoading}
        />
      </motion.div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6">
        <motion.div variants={itemVariants} className="space-y-6">
          <div className="glass-card p-4">
            <div className="space-y-4">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search objects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="neon-input pl-10"
                />
              </div>

              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center space-x-2 text-sm text-neon-blue hover:text-neon-purple transition-colors"
              >
                <FunnelIcon className="w-4 h-4" />
                <span>Advanced Filters</span>
              </button>
            </div>
          </div>

          {showFilters && (
            <FilterPanel
              filters={filters}
              onFilterChange={handleFilterChange}
            />
          )}

          <ObjectList
            objects={filteredObjects}
            isLoading={isLoading}
            searchQuery={searchQuery}
          />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Dashboard;