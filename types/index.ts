export interface BuildingDimensions {
  length: number; // meters
  width: number; // meters
  height: number; // meters
  roofType: 'flat' | 'pitched' | 'gable';
  roofAngle?: number; // degrees (for pitched/gable roofs)
  roofOrientation: 'north' | 'south' | 'east' | 'west' | 'northeast' | 'northwest' | 'southeast' | 'southwest';
}

export interface Location {
  address: string;
  latitude: number;
  longitude: number;
  city: string;
  country: string;
}

export interface SolarPanel {
  id: string;
  type: string;
  power: number; // watts per panel
  efficiency: number; // percentage
  dimensions: {
    length: number; // meters
    width: number; // meters
    height: number; // meters
  };
  basePrice: number; // Base price in USD per panel
}

export interface PanelPlacement {
  id: string;
  panelId: string;
  position: {
    x: number;
    y: number;
    z: number;
  };
  rotation: {
    x: number;
    y: number;
    z: number;
  };
  count: number; // number of panels in this placement
}

export interface Obstacle {
  id: string;
  type: 'chimney' | 'vent' | 'skylight' | 'antenna' | 'custom';
  position: {
    x: number;
    y: number;
    z: number;
  };
  dimensions: {
    width: number;
    length: number;
    height: number;
  };
}

export interface SolarConfiguration {
  building: BuildingDimensions;
  location: Location;
  panels: SolarPanel[];
  placements: PanelPlacement[];
  obstacles?: Obstacle[];
  totalPanels: number;
  totalPower: number; // watts
  preferredPower: number; // watts (user's goal)
}

export interface EnergyEstimate {
  daily: number; // kWh per day
  monthly: number; // kWh per month
  yearly: number; // kWh per year
  peakHours: number; // average peak sun hours per day
}

export interface CostEstimate {
  panelCost: number; // In local currency
  installationCost: number; // In local currency
  inverterCost: number; // In local currency
  mountingCost: number; // In local currency
  wiringCost: number; // In local currency
  totalCost: number; // In local currency
  costPerWatt: number; // In local currency per watt
  paybackPeriod: number; // years (estimated)
  currency: string;
  currencySymbol: string;
}

export interface TechnicalDetails {
  totalPanels: number;
  totalPower: number; // watts
  systemVoltage: number; // volts
  inverterCapacity: number; // watts
  roofCoverage: number; // percentage
  panelEfficiency: number; // average percentage
  tiltAngle: number; // degrees
  azimuth: number; // degrees
}

export interface ConfigurationResult {
  configuration: SolarConfiguration;
  energyEstimate: EnergyEstimate;
  costEstimate: CostEstimate;
  technicalDetails: TechnicalDetails;
  countryCode: string;
}
