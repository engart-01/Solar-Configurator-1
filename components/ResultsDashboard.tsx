'use client';

import { useMemo } from 'react';
import { ConfigurationResult } from '@/types';
import { TrendingUp, DollarSign, Zap, Settings, BarChart3, Calendar, Sun, MapPin } from 'lucide-react';
import { getCountryByCode } from '@/lib/countryData';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

interface ResultsDashboardProps {
  result: ConfigurationResult;
}

export default function ResultsDashboard({ result }: ResultsDashboardProps) {
  const { energyEstimate, costEstimate, technicalDetails, configuration, countryCode } = result;
  const countryData = getCountryByCode(countryCode);

  // Generate monthly production data (with seasonal variations)
  const monthlyData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const baseMonthly = energyEstimate.monthly;
    
    // Seasonal variation factors (adjust based on hemisphere/latitude)
    const isNorthern = (configuration.location.latitude || 0) >= 0;
    const seasonalFactors = isNorthern
      ? [0.6, 0.7, 0.9, 1.1, 1.3, 1.4, 1.4, 1.3, 1.1, 0.9, 0.7, 0.6] // Northern hemisphere
      : [1.4, 1.3, 1.1, 0.9, 0.7, 0.6, 0.6, 0.7, 0.9, 1.1, 1.3, 1.4]; // Southern hemisphere
    
    return months.map((month, index) => ({
      month,
      production: Math.round(baseMonthly * seasonalFactors[index]),
      peakHours: (energyEstimate.peakHours * seasonalFactors[index]).toFixed(1),
    }));
  }, [energyEstimate, configuration.location.latitude]);

  // Generate daily production data (24 hours)
  const dailyData = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const dailyProduction = energyEstimate.daily;
    
    // Solar production curve (peak around noon)
    return hours.map((hour) => {
      let production = 0;
      if (hour >= 6 && hour <= 18) {
        // Solar hours
        const normalizedHour = (hour - 6) / 12; // 0 to 1
        const curve = Math.sin(normalizedHour * Math.PI); // Bell curve
        production = (dailyProduction / energyEstimate.peakHours) * curve;
      }
      return {
        hour: `${hour}:00`,
        production: Math.round(production * 10) / 10,
        power: production > 0 ? Math.round((production / energyEstimate.daily) * configuration.totalPower) : 0,
      };
    });
  }, [energyEstimate, configuration.totalPower]);

  // Cost breakdown for pie chart
  const costBreakdown = useMemo(() => {
    return [
      { name: 'Panels', value: costEstimate.panelCost, color: '#22c55e' },
      { name: 'Installation', value: costEstimate.installationCost, color: '#3b82f6' },
      { name: 'Inverter', value: costEstimate.inverterCost, color: '#a855f7' },
      { name: 'Mounting', value: costEstimate.mountingCost, color: '#f59e0b' },
      { name: 'Wiring', value: costEstimate.wiringCost, color: '#ef4444' },
    ];
  }, [costEstimate]);

  const StatCard = ({ 
    icon: Icon, 
    title, 
    value, 
    subtitle, 
    color = 'blue' 
  }: { 
    icon: any; 
    title: string; 
    value: string; 
    subtitle?: string;
    color?: 'blue' | 'green' | 'yellow' | 'purple';
  }) => {
    const colorClasses = {
      blue: 'bg-blue-50 border-blue-200 text-blue-900',
      green: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      yellow: 'bg-amber-50 border-amber-200 text-amber-900',
      purple: 'bg-purple-50 border-purple-200 text-purple-900',
    };

    return (
      <div className={`p-6 rounded-xl border-2 ${colorClasses[color]}`}>
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-lg">{title}</h3>
          <Icon className="w-6 h-6" />
        </div>
        <p className="text-3xl font-bold mb-1">{value}</p>
        {subtitle && <p className="text-sm opacity-75">{subtitle}</p>}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Geographical Solar Data */}
      <section className="bg-white rounded-xl shadow-lg p-6 border-2 border-emerald-100">
        <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <MapPin className="w-6 h-6 text-emerald-600" />
          Geographical Solar Potential
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-emerald-50 to-green-50 p-4 rounded-lg border border-emerald-200">
            <p className="text-sm text-gray-600 mb-1">Location</p>
            <p className="text-lg font-bold text-gray-900">
              {configuration.location.city}, {configuration.location.country}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {configuration.location.latitude.toFixed(4)}°N, {configuration.location.longitude.toFixed(4)}°E
            </p>
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-yellow-50 p-4 rounded-lg border border-amber-200">
            <p className="text-sm text-gray-600 mb-1">Peak Sun Hours</p>
            <p className="text-3xl font-bold text-amber-700">
              {energyEstimate.peakHours} <span className="text-lg">hours/day</span>
            </p>
            <p className="text-xs text-gray-600 mt-1">Average daily peak sun hours</p>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-lg border border-blue-200">
            <p className="text-sm text-gray-600 mb-1">Solar Potential</p>
            <p className="text-3xl font-bold text-blue-700 capitalize">
              {countryData?.solarPotential.replace('-', ' ') || 'Good'}
            </p>
            <p className="text-xs text-gray-600 mt-1">Based on geographical location</p>
          </div>
        </div>
      </section>

      {/* Energy Production Charts */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Zap className="w-6 h-6 text-emerald-600" />
          Energy Production Analysis
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <StatCard
            icon={TrendingUp}
            title="Daily Production"
            value={`${energyEstimate.daily} kWh`}
            subtitle={`Based on ${energyEstimate.peakHours} peak sun hours/day`}
            color="yellow"
          />
          <StatCard
            icon={BarChart3}
            title="Monthly Production"
            value={`${energyEstimate.monthly} kWh`}
            subtitle="Average monthly output"
            color="green"
          />
          <StatCard
            icon={Calendar}
            title="Yearly Production"
            value={`${energyEstimate.yearly} kWh`}
            subtitle="Annual energy generation"
            color="blue"
          />
        </div>

        {/* Monthly Production Chart */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-500" />
            Monthly Production Forecast
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="colorProduction" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" label={{ value: 'kWh', angle: -90, position: 'insideLeft' }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                formatter={(value: any) => [`${value} kWh`, 'Production']}
              />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="production" 
                stroke="#22c55e" 
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorProduction)"
                name="Energy Production (kWh)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Daily Production Chart (24 hours) */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-500" />
            Daily Production Pattern (24 Hours)
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="hour" 
                stroke="#6b7280"
                tick={{ fontSize: 12 }}
                interval={2}
              />
              <YAxis stroke="#6b7280" label={{ value: 'kWh', angle: -90, position: 'insideLeft' }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                formatter={(value: any) => [`${value} kWh`, 'Production']}
              />
              <Legend />
              <Bar 
                dataKey="production" 
                fill="#3b82f6" 
                radius={[4, 4, 0, 0]}
                name="Energy Production (kWh)"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Cost Breakdown */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <DollarSign className="w-6 h-6 text-emerald-600" />
          Cost Breakdown
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            icon={DollarSign}
            title="Panel Cost"
            value={`${costEstimate.currencySymbol}${costEstimate.panelCost.toLocaleString()}`}
            color="green"
          />
          <StatCard
            icon={DollarSign}
            title="Installation"
            value={`${costEstimate.currencySymbol}${costEstimate.installationCost.toLocaleString()}`}
            color="blue"
          />
          <StatCard
            icon={DollarSign}
            title="Inverter & Equipment"
            value={`${costEstimate.currencySymbol}${costEstimate.inverterCost.toLocaleString()}`}
            color="purple"
          />
          <StatCard
            icon={DollarSign}
            title="Mounting & Wiring"
            value={`${costEstimate.currencySymbol}${(costEstimate.mountingCost + costEstimate.wiringCost).toLocaleString()}`}
            color="yellow"
          />
        </div>

        {/* Cost Breakdown Pie Chart */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Cost Distribution</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={costBreakdown}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {costBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: any) => `${costEstimate.currencySymbol}${value.toLocaleString()}`}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col justify-center space-y-2">
              {costBreakdown.map((item, index) => (
                <div key={index} className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded" style={{ backgroundColor: item.color }} />
                  <span className="text-sm text-gray-700">{item.name}</span>
                  <span className="ml-auto font-semibold text-gray-900">
                    {costEstimate.currencySymbol}{item.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white p-6 rounded-xl">
            <h3 className="text-lg font-semibold mb-2">Total Investment</h3>
            <p className="text-4xl font-bold">{costEstimate.currencySymbol}{costEstimate.totalCost.toLocaleString()}</p>
            <p className="text-sm mt-2 opacity-90">
              {costEstimate.currencySymbol}{costEstimate.costPerWatt}/watt
            </p>
          </div>
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl">
            <h3 className="text-lg font-semibold mb-2">Estimated Payback</h3>
            <p className="text-4xl font-bold">{costEstimate.paybackPeriod} years</p>
            <p className="text-sm mt-2 opacity-90">
              Based on {costEstimate.currencySymbol}{countryData?.electricityCost.toFixed(2) || '0.12'}/kWh
            </p>
          </div>
          <div className="bg-gradient-to-br from-amber-500 to-amber-600 text-white p-6 rounded-xl">
            <h3 className="text-lg font-semibold mb-2">25-Year Savings</h3>
            <p className="text-4xl font-bold">
              {costEstimate.currencySymbol}{((energyEstimate.yearly * (countryData?.electricityCost || 0.12) * 25) - costEstimate.totalCost).toLocaleString()}
            </p>
            <p className="text-sm mt-2 opacity-90">
              Estimated lifetime savings
            </p>
          </div>
        </div>
      </section>

      {/* Technical Details */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-600" />
          Technical Specifications
        </h2>
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Panels</p>
              <p className="text-2xl font-bold text-gray-900">{technicalDetails.totalPanels}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">System Power</p>
              <p className="text-2xl font-bold text-gray-900">
                {(technicalDetails.totalPower / 1000).toFixed(1)} kW
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Panel Efficiency</p>
              <p className="text-2xl font-bold text-gray-900">
                {technicalDetails.panelEfficiency}%
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Roof Coverage</p>
              <p className="text-2xl font-bold text-gray-900">
                {technicalDetails.roofCoverage}%
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">System Voltage</p>
              <p className="text-2xl font-bold text-gray-900">
                {technicalDetails.systemVoltage}V
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Inverter Capacity</p>
              <p className="text-2xl font-bold text-gray-900">
                {(technicalDetails.inverterCapacity / 1000).toFixed(1)} kW
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Tilt Angle</p>
              <p className="text-2xl font-bold text-gray-900">
                {technicalDetails.tiltAngle}°
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Azimuth</p>
              <p className="text-2xl font-bold text-gray-900">
                {technicalDetails.azimuth}°
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Location & Building Info */}
      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Project Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="font-semibold text-lg mb-4 text-gray-900">Building Information</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Dimensions:</span>
                <span className="font-semibold">
                  {configuration.building.length}m × {configuration.building.width}m × {configuration.building.height}m
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Roof Type:</span>
                <span className="font-semibold capitalize">{configuration.building.roofType}</span>
              </div>
              {configuration.building.roofAngle && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Roof Angle:</span>
                  <span className="font-semibold">{configuration.building.roofAngle}°</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-600">Orientation:</span>
                <span className="font-semibold capitalize">{configuration.building.roofOrientation}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="font-semibold text-lg mb-4 text-gray-900">Location</h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-600">Address:</span>
                <p className="font-semibold">{configuration.location.address}</p>
              </div>
              <div>
                <span className="text-gray-600">City, Country:</span>
                <p className="font-semibold">
                  {configuration.location.city}, {configuration.location.country}
                </p>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Coordinates:</span>
                <span className="font-semibold">
                  {configuration.location.latitude.toFixed(4)}, {configuration.location.longitude.toFixed(4)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
