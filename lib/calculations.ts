import { 
  SolarConfiguration, 
  EnergyEstimate, 
  CostEstimate, 
  TechnicalDetails,
  BuildingDimensions,
  Location 
} from '@/types';
import { CountryData } from './countryData';

// Solar panel database (common panel types)
export const PANEL_TYPES = [
  {
    id: 'mono-400',
    type: 'Monocrystalline 400W',
    power: 400,
    efficiency: 20.5,
    dimensions: { length: 2.1, width: 1.05, height: 0.04 },
    basePrice: 180,
  },
  {
    id: 'mono-450',
    type: 'Monocrystalline 450W',
    power: 450,
    efficiency: 21.2,
    dimensions: { length: 2.2, width: 1.1, height: 0.04 },
    basePrice: 200,
  },
  {
    id: 'mono-500',
    type: 'Monocrystalline 500W',
    power: 500,
    efficiency: 21.8,
    dimensions: { length: 2.3, width: 1.15, height: 0.04 },
    basePrice: 220,
  },
  {
    id: 'poly-350',
    type: 'Polycrystalline 350W',
    power: 350,
    efficiency: 17.5,
    dimensions: { length: 1.95, width: 0.99, height: 0.04 },
    basePrice: 140,
  },
  {
    id: 'poly-400',
    type: 'Polycrystalline 400W',
    power: 400,
    efficiency: 18.2,
    dimensions: { length: 2.1, width: 1.05, height: 0.04 },
    basePrice: 160,
  },
];

// Get peak sun hours from country data or calculate from latitude
export function getPeakSunHours(countryData: CountryData | null, latitude: number): number {
  if (countryData) {
    return countryData.peakSunHours;
  }
  // Fallback calculation by latitude
  if (latitude < 20) return 5.5;
  if (latitude < 30) return 5.0;
  if (latitude < 40) return 4.5;
  if (latitude < 50) return 4.0;
  return 3.5;
}

// Calculate optimal tilt angle based on latitude
function getOptimalTiltAngle(latitude: number): number {
  // Optimal tilt is typically latitude ± 15 degrees depending on season
  // For year-round, use latitude
  return Math.min(latitude, 45); // Cap at 45 degrees
}

// Calculate azimuth angle from orientation
function getAzimuth(orientation: string): number {
  const orientations: Record<string, number> = {
    'north': 0,
    'northeast': 45,
    'east': 90,
    'southeast': 135,
    'south': 180,
    'southwest': 225,
    'west': 270,
    'northwest': 315,
  };
  return orientations[orientation.toLowerCase()] || 180;
}

// Calculate roof area
export function calculateRoofArea(building: BuildingDimensions): number {
  const baseArea = building.length * building.width;
  
  if (building.roofType === 'flat') {
    return baseArea;
  } else if (building.roofType === 'pitched' || building.roofType === 'gable') {
    // For pitched roof, calculate actual roof surface area
    const angle = building.roofAngle || 30;
    const angleRad = (angle * Math.PI) / 180;
    return baseArea / Math.cos(angleRad);
  }
  
  return baseArea;
}

// Calculate maximum panels that can fit on roof
export function calculateMaxPanels(
  roofArea: number,
  panelArea: number,
  spacingFactor: number = 1.2 // 20% spacing between panels
): number {
  return Math.floor(roofArea / (panelArea * spacingFactor));
}

// Calculate panel placements on roof
export function calculatePanelPlacements(
  building: BuildingDimensions,
  panelType: typeof PANEL_TYPES[0],
  preferredPower: number
): { placements: any[], totalPanels: number, totalPower: number } {
  const roofArea = calculateRoofArea(building);
  const panelArea = panelType.dimensions.length * panelType.dimensions.width;
  const maxPanels = calculateMaxPanels(roofArea, panelArea);
  
  // Calculate how many panels needed for preferred power
  const panelsNeeded = Math.ceil(preferredPower / panelType.power);
  const totalPanels = Math.min(panelsNeeded, maxPanels);
  const totalPower = totalPanels * panelType.power;
  
  // Calculate panel grid layout
  const panelsPerRow = Math.floor(building.width / panelType.dimensions.width);
  const rows = Math.ceil(totalPanels / panelsPerRow);
  
  const placements = [];
  let panelCount = 0;
  
  for (let row = 0; row < rows && panelCount < totalPanels; row++) {
    const y = building.height + (building.roofType !== 'flat' ? 0.1 : 0);
    const z = building.length / 2 - (row * panelType.dimensions.length * 1.1);
    
    for (let col = 0; col < panelsPerRow && panelCount < totalPanels; col++) {
      const x = -building.width / 2 + (col * panelType.dimensions.width * 1.1) + panelType.dimensions.width / 2;
      
      placements.push({
        id: `placement-${panelCount}`,
        panelId: panelType.id,
        position: { x, y, z },
        rotation: {
          x: building.roofType === 'flat' ? 0 : (building.roofAngle || 30) * (Math.PI / 180),
          y: 0,
          z: 0,
        },
        count: 1,
      });
      
      panelCount++;
    }
  }
  
  return { placements, totalPanels, totalPower };
}

// Calculate energy estimates
export function calculateEnergyEstimate(
  configuration: SolarConfiguration,
  location: Location,
  countryData: CountryData | null
): EnergyEstimate {
  const peakHours = getPeakSunHours(countryData, location.latitude);
  const systemEfficiency = 0.75; // System losses (inverter, wiring, etc.)
  
  const daily = (configuration.totalPower / 1000) * peakHours * systemEfficiency;
  const monthly = daily * 30;
  const yearly = daily * 365;
  
  return {
    daily: Math.round(daily * 10) / 10,
    monthly: Math.round(monthly * 10) / 10,
    yearly: Math.round(yearly * 10) / 10,
    peakHours: Math.round(peakHours * 10) / 10,
  };
}

// Calculate cost estimates
export function calculateCostEstimate(
  configuration: SolarConfiguration,
  countryData: CountryData
): CostEstimate {
  const panelPrice = configuration.panels[0].basePrice * countryData.panelPriceMultiplier;
  const panelCost = configuration.totalPanels * panelPrice;
  const installationCost = panelCost * 0.3 * countryData.installationCostMultiplier;
  const inverterCost = configuration.totalPower * countryData.inverterCostPerWatt;
  const mountingCost = configuration.totalPanels * countryData.mountingCostPerPanel;
  const wiringCost = configuration.totalPower * countryData.wiringCostPerWatt;
  
  const totalCost = panelCost + installationCost + inverterCost + mountingCost + wiringCost;
  const costPerWatt = totalCost / configuration.totalPower;
  
  // Payback calculation using country-specific electricity cost
  const yearlyEnergy = calculateEnergyEstimate(configuration, configuration.location, countryData).yearly;
  const yearlySavings = yearlyEnergy * countryData.electricityCost;
  const paybackPeriod = totalCost / yearlySavings;
  
  return {
    panelCost: Math.round(panelCost),
    installationCost: Math.round(installationCost),
    inverterCost: Math.round(inverterCost),
    mountingCost: Math.round(mountingCost),
    wiringCost: Math.round(wiringCost),
    totalCost: Math.round(totalCost),
    costPerWatt: Math.round(costPerWatt * 100) / 100,
    paybackPeriod: Math.round(paybackPeriod * 10) / 10,
    currency: countryData.currency,
    currencySymbol: countryData.currencySymbol,
  };
}

// Calculate technical details
export function calculateTechnicalDetails(
  configuration: SolarConfiguration,
  building: BuildingDimensions,
  location: Location,
  countryData: CountryData | null
): TechnicalDetails {
  const roofArea = calculateRoofArea(building);
  const panelArea = configuration.panels[0].dimensions.length * configuration.panels[0].dimensions.width;
  const usedArea = configuration.totalPanels * panelArea;
  const roofCoverage = (usedArea / roofArea) * 100;
  
  const latitude = countryData ? countryData.latitude : location.latitude;
  
  return {
    totalPanels: configuration.totalPanels,
    totalPower: configuration.totalPower,
    systemVoltage: 400, // Standard system voltage
    inverterCapacity: Math.ceil(configuration.totalPower * 1.1), // 10% oversizing
    roofCoverage: Math.round(roofCoverage * 10) / 10,
    panelEfficiency: configuration.panels[0].efficiency,
    tiltAngle: building.roofType === 'flat' 
      ? getOptimalTiltAngle(latitude)
      : (building.roofAngle || 30),
    azimuth: getAzimuth(building.roofOrientation),
  };
}
