'use client';

import { useState } from 'react';
import { 
  BuildingDimensions, 
  Location, 
  SolarConfiguration,
  ConfigurationResult,
  SolarPanel 
} from '@/types';
import { 
  PANEL_TYPES,
  calculatePanelPlacements,
  calculateEnergyEstimate,
  calculateCostEstimate,
  calculateTechnicalDetails
} from '@/lib/calculations';
import { COUNTRIES, CountryData, getCountryByCode, getCountryByName } from '@/lib/countryData';
import { Leaf, ArrowRight, CheckCircle2 } from 'lucide-react';

interface QuestionnaireProps {
  onComplete: (result: ConfigurationResult) => void;
}

type QuestionStep = 
  | 'country'
  | 'address'
  | 'city'
  | 'coordinates'
  | 'building-length'
  | 'building-width'
  | 'building-height'
  | 'roof-type'
  | 'roof-angle'
  | 'roof-orientation'
  | 'preferred-power'
  | 'panel-type'
  | 'complete';

export default function Questionnaire({ onComplete }: QuestionnaireProps) {
  const [currentStep, setCurrentStep] = useState<QuestionStep>('country');
  const [countryData, setCountryData] = useState<CountryData | null>(null);
  const [building, setBuilding] = useState<Partial<BuildingDimensions>>({});
  const [location, setLocation] = useState<Partial<Location>>({});
  const [selectedPanelType, setSelectedPanelType] = useState(PANEL_TYPES[0]);
  const [preferredPower, setPreferredPower] = useState(5000);

  const handleCountryInput = (countryName: string) => {
    const country = getCountryByName(countryName);
    if (country) {
      setCountryData(country);
      setLocation({ ...location, country: country.name, latitude: country.latitude });
    } else {
      // If country not found, still set the name but use default values
      setLocation({ ...location, country: countryName });
      setCountryData(null);
    }
  };

  const handleNext = () => {
    const steps: QuestionStep[] = [
      'country',
      'address',
      'city',
      'coordinates',
      'building-length',
      'building-width',
      'building-height',
      'roof-type',
      'roof-angle',
      'roof-orientation',
      'preferred-power',
      'panel-type',
      'complete'
    ];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1]);
    }
  };

  const handleBack = () => {
    const steps: QuestionStep[] = [
      'country',
      'address',
      'city',
      'coordinates',
      'building-length',
      'building-width',
      'building-height',
      'roof-type',
      'roof-angle',
      'roof-orientation',
      'preferred-power',
      'panel-type',
      'complete'
    ];
    const currentIndex = steps.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1]);
    }
  };

  const handleSubmit = () => {
    // Validate all required fields
    if (!location.country || !building.length || !building.width || !building.height || 
        !building.roofType || !building.roofOrientation || !location.address || 
        !location.city || !selectedPanelType) {
      alert('Please fill in all required fields before submitting.');
      return;
    }

    // If country not found, use default country data (US) or create a fallback
    const finalCountryData = countryData || {
      code: 'XX',
      name: location.country,
      currency: 'USD',
      currencySymbol: '$',
      latitude: location.latitude || 40.7128,
      peakSunHours: 4.5,
      solarPotential: 'good' as const,
      electricityCost: 0.12,
      panelPriceMultiplier: 1.0,
      installationCostMultiplier: 1.0,
      inverterCostPerWatt: 0.15,
      mountingCostPerPanel: 25,
      wiringCostPerWatt: 0.10,
    };

    const fullBuilding = building as BuildingDimensions;
    const fullLocation: Location = {
      address: location.address!,
      city: location.city!,
      country: location.country,
      latitude: location.latitude || finalCountryData.latitude,
      longitude: location.longitude || 0,
    };

    const { placements, totalPanels, totalPower } = calculatePanelPlacements(
      fullBuilding,
      selectedPanelType,
      preferredPower
    );

    const configuration: SolarConfiguration = {
      building: fullBuilding,
      location: fullLocation,
      panels: [selectedPanelType],
      placements,
      totalPanels,
      totalPower,
      preferredPower,
    };

    const energyEstimate = calculateEnergyEstimate(configuration, fullLocation, finalCountryData);
    const costEstimate = calculateCostEstimate(configuration, finalCountryData);
    const technicalDetails = calculateTechnicalDetails(configuration, fullBuilding, fullLocation, finalCountryData);

    const result: ConfigurationResult = {
      configuration,
      energyEstimate,
      costEstimate,
      technicalDetails,
      countryCode: finalCountryData.code,
    };

    onComplete(result);
  };

  const getQuestionTitle = () => {
    switch (currentStep) {
      case 'country': return 'Where are you located?';
      case 'address': return 'What is your address?';
      case 'city': return 'Which city are you in?';
      case 'coordinates': return 'What are your coordinates?';
      case 'building-length': return 'What is the length of your building?';
      case 'building-width': return 'What is the width of your building?';
      case 'building-height': return 'What is the height of your building?';
      case 'roof-type': return 'What type of roof do you have?';
      case 'roof-angle': return 'What is the angle of your roof?';
      case 'roof-orientation': return 'Which direction does your roof face?';
      case 'preferred-power': return 'What power output are you aiming for?';
      case 'panel-type': return 'Which solar panel type would you prefer?';
      default: return '';
    }
  };

  const getQuestionDescription = () => {
    switch (currentStep) {
      case 'country': return 'Select your country to get accurate pricing and solar potential data';
      case 'address': return 'Enter the street address where the solar installation will be';
      case 'city': return 'This helps us understand your local climate conditions';
      case 'coordinates': return 'Optional: Provide exact coordinates for more precise calculations';
      case 'building-length': return 'Enter the length of your building in meters';
      case 'building-width': return 'Enter the width of your building in meters';
      case 'building-height': return 'Enter the height of your building in meters';
      case 'roof-type': return 'Select the type of roof on your building';
      case 'roof-angle': return 'Enter the angle of your roof in degrees (0-60)';
      case 'roof-orientation': return 'Which direction does your roof face? South-facing is optimal';
      case 'preferred-power': return 'Enter your target power output in watts (e.g., 5000W = 5kW)';
      case 'panel-type': return 'Choose the solar panel type that best fits your needs';
      default: return '';
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 'country': return location.country && location.country.length > 0;
      case 'address': return location.address && location.address.length > 0;
      case 'city': return location.city && location.city.length > 0;
      case 'coordinates': return true; // Optional
      case 'building-length': return building.length && building.length > 0;
      case 'building-width': return building.width && building.width > 0;
      case 'building-height': return building.height && building.height > 0;
      case 'roof-type': return building.roofType !== undefined;
      case 'roof-angle': return building.roofType === 'flat' || (building.roofAngle !== undefined && building.roofAngle >= 0);
      case 'roof-orientation': return building.roofOrientation !== undefined;
      case 'preferred-power': return preferredPower > 0;
      case 'panel-type': return selectedPanelType !== null && selectedPanelType !== undefined;
      default: return false;
    }
  };

  const totalSteps = 12;
  const currentStepNumber = [
    'country', 'address', 'city', 'coordinates', 'building-length', 'building-width',
    'building-height', 'roof-type', 'roof-angle', 'roof-orientation', 'preferred-power', 'panel-type'
  ].indexOf(currentStep) + 1;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-green-700">Question {currentStepNumber} of {totalSteps}</span>
          <span className="text-sm font-medium text-green-700">{Math.round((currentStepNumber / totalSteps) * 100)}%</span>
        </div>
        <div className="w-full bg-green-100 rounded-full h-3 overflow-hidden">
          <div 
            className="bg-gradient-to-r from-green-500 to-emerald-600 h-full transition-all duration-500 rounded-full"
            style={{ width: `${(currentStepNumber / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-green-100">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900 mb-3 flex items-center gap-3">
            <Leaf className="w-8 h-8 text-green-600" />
            {getQuestionTitle()}
          </h2>
          <p className="text-gray-600 text-lg">{getQuestionDescription()}</p>
        </div>

        {/* Country Input */}
        {currentStep === 'country' && (
          <div>
            <input
              type="text"
              value={location.country || ''}
              onChange={(e) => {
                const countryName = e.target.value;
                setLocation({ ...location, country: countryName });
                handleCountryInput(countryName);
              }}
              className="w-full px-6 py-4 text-lg border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition-all bg-slate-50"
              placeholder="Enter your country (e.g., United States, Germany, Spain)"
              autoFocus
            />
            {countryData && (
              <div className="mt-4 p-4 bg-emerald-50/50 border-2 border-emerald-200/50 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span className="font-semibold text-emerald-800">Country recognized!</span>
                </div>
                <div className="text-sm text-slate-700 space-y-1">
                  <p>☀️ Average peak sun hours: <strong>{countryData.peakSunHours}h/day</strong></p>
                  <p>Solar potential: <strong className="capitalize">{countryData.solarPotential.replace('-', ' ')}</strong></p>
                  <p>Currency: <strong>{countryData.currency} ({countryData.currencySymbol})</strong></p>
                </div>
              </div>
            )}
            {location.country && !countryData && (
              <div className="mt-4 p-4 bg-amber-50/50 border-2 border-amber-200/50 rounded-xl">
                <p className="text-sm text-amber-800">
                  Country not found in our database. We'll use default values, but you can still proceed.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Address */}
        {currentStep === 'address' && (
          <div>
            <input
              type="text"
              value={location.address || ''}
              onChange={(e) => setLocation({ ...location, address: e.target.value })}
              className="w-full px-6 py-4 text-lg border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition-all bg-slate-50"
              placeholder="123 Main Street"
              autoFocus
            />
          </div>
        )}

        {/* City */}
        {currentStep === 'city' && (
          <div>
            <input
              type="text"
              value={location.city || ''}
              onChange={(e) => setLocation({ ...location, city: e.target.value })}
              className="w-full px-6 py-4 text-lg border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition-all bg-slate-50"
              placeholder="Enter your city"
              autoFocus
            />
          </div>
        )}

        {/* Coordinates */}
        {currentStep === 'coordinates' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Latitude (optional)</label>
              <input
                type="number"
                value={location.latitude || countryData?.latitude || ''}
                onChange={(e) => setLocation({ ...location, latitude: parseFloat(e.target.value) })}
                className="w-full px-6 py-4 text-lg border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition-all bg-slate-50"
                step="0.0001"
                min="-90"
                max="90"
                placeholder={countryData?.latitude.toString()}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Longitude (optional)</label>
              <input
                type="number"
                value={location.longitude || ''}
                onChange={(e) => setLocation({ ...location, longitude: parseFloat(e.target.value) })}
                className="w-full px-6 py-4 text-lg border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition-all bg-slate-50"
                step="0.0001"
                min="-180"
                max="180"
                placeholder="Enter longitude"
              />
            </div>
            <p className="text-sm text-gray-500">These will be auto-filled from your country if not provided</p>
          </div>
        )}

        {/* Building Dimensions */}
        {(currentStep === 'building-length' || currentStep === 'building-width' || currentStep === 'building-height') && (
          <div>
            <input
              type="number"
              value={currentStep === 'building-length' ? building.length || '' :
                    currentStep === 'building-width' ? building.width || '' :
                    building.height || ''}
              onChange={(e) => {
                const value = parseFloat(e.target.value);
                if (currentStep === 'building-length') setBuilding({ ...building, length: value });
                else if (currentStep === 'building-width') setBuilding({ ...building, width: value });
                else setBuilding({ ...building, height: value });
              }}
              className="w-full px-6 py-4 text-lg border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition-all bg-slate-50"
              placeholder="Enter in meters"
              min="1"
              step="0.1"
              autoFocus
            />
            <p className="text-sm text-gray-500 mt-2">Enter the measurement in meters</p>
          </div>
        )}

        {/* Roof Type */}
        {currentStep === 'roof-type' && (
          <div className="space-y-3">
            {['flat', 'pitched', 'gable'].map((type) => (
              <button
                key={type}
                onClick={() => setBuilding({ ...building, roofType: type as any })}
                className={`w-full p-4 text-left rounded-xl border-2 transition-all ${
                  building.roofType === type
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 hover:border-green-300'
                }`}
              >
                <span className="font-semibold text-gray-900 capitalize">{type}</span>
              </button>
            ))}
          </div>
        )}

        {/* Roof Angle */}
        {currentStep === 'roof-angle' && (
          <div>
            <input
              type="number"
              value={building.roofAngle || ''}
              onChange={(e) => setBuilding({ ...building, roofAngle: parseFloat(e.target.value) })}
              className="w-full px-6 py-4 text-lg border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition-all bg-slate-50"
              placeholder="Enter angle in degrees (0-60)"
              min="0"
              max="60"
              step="1"
              autoFocus
            />
            <p className="text-sm text-gray-500 mt-2">Enter the roof angle in degrees</p>
          </div>
        )}

        {/* Roof Orientation */}
        {currentStep === 'roof-orientation' && (
          <div className="grid grid-cols-2 gap-3">
            {['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'].map((orientation) => (
              <button
                key={orientation}
                onClick={() => setBuilding({ ...building, roofOrientation: orientation as any })}
                className={`p-4 rounded-xl border-2 transition-all capitalize ${
                  building.roofOrientation === orientation
                    ? 'border-emerald-400 bg-emerald-50/50 font-semibold'
                    : 'border-slate-200 hover:border-emerald-300 bg-slate-50'
                } ${orientation === 'south' ? 'ring-2 ring-emerald-200' : ''}`}
              >
                {orientation}
                {orientation === 'south' && <span className="block text-xs text-green-600 mt-1">(Optimal)</span>}
              </button>
            ))}
          </div>
        )}

        {/* Preferred Power */}
        {currentStep === 'preferred-power' && (
          <div>
            <input
              type="number"
              value={preferredPower}
              onChange={(e) => setPreferredPower(parseInt(e.target.value))}
              className="w-full px-6 py-4 text-lg border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-300 focus:border-emerald-300 transition-all bg-slate-50"
              placeholder="Enter power in watts (e.g., 5000)"
              min="1000"
              step="100"
              autoFocus
            />
            <div className="mt-4 p-4 bg-green-50 rounded-xl">
              <p className="text-sm text-gray-700">
                <strong>Recommended:</strong> ~{Math.ceil(preferredPower / selectedPanelType.power)} panels needed
              </p>
              <p className="text-sm text-gray-600 mt-1">
                This equals approximately {(preferredPower / 1000).toFixed(1)} kW
              </p>
            </div>
          </div>
        )}

        {/* Panel Type */}
        {currentStep === 'panel-type' && (
          <div className="space-y-3">
            {PANEL_TYPES.map((panel) => {
              const panelPrice = panel.basePrice * (countryData?.panelPriceMultiplier || 1);
              return (
                <button
                  key={panel.id}
                  onClick={() => setSelectedPanelType(panel)}
                  className={`w-full p-4 text-left rounded-xl border-2 transition-all ${
                    selectedPanelType.id === panel.id
                      ? 'border-emerald-400 bg-emerald-50/50 shadow-md'
                      : 'border-slate-200 hover:border-emerald-300 bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">{panel.type}</h3>
                      <p className="text-sm text-gray-600 mt-1">
                        {panel.power}W | {panel.efficiency}% Efficiency
                      </p>
                      <p className="text-sm font-medium text-green-700 mt-1">
                        {countryData?.currencySymbol || '$'}{Math.round(panelPrice).toLocaleString()} per panel
                      </p>
                    </div>
                    {selectedPanelType.id === panel.id && (
                      <CheckCircle2 className="w-6 h-6 text-green-600" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <button
            onClick={handleBack}
            disabled={currentStep === 'country'}
            className={`px-6 py-3 rounded-xl font-medium transition-all ${
              currentStep === 'country'
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Back
          </button>
          {currentStep === 'panel-type' ? (
            <button
              onClick={handleSubmit}
              disabled={!canProceed()}
              className={`px-8 py-3 rounded-xl font-medium text-white transition-all flex items-center gap-2 ${
                canProceed()
                  ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg'
                  : 'bg-gray-300 cursor-not-allowed'
              }`}
            >
              Generate Configuration
              <ArrowRight className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={handleNext}
              disabled={!canProceed()}
              className={`px-8 py-3 rounded-xl font-medium text-white transition-all flex items-center gap-2 ${
                canProceed()
                  ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg'
                  : 'bg-gray-300 cursor-not-allowed'
              }`}
            >
              Next
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
