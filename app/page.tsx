'use client';

import { useState } from 'react';
import Questionnaire from '@/components/Questionnaire';
import Interactive3DEditor from '@/components/Interactive3DEditor';
import ResultsDashboard from '@/components/ResultsDashboard';
import { ConfigurationResult } from '@/types';

export default function Home() {
  const [currentStep, setCurrentStep] = useState<'questionnaire' | 'visualization' | 'results'>('questionnaire');
  const [configurationResult, setConfigurationResult] = useState<ConfigurationResult | null>(null);

  const handleConfigurationComplete = (result: ConfigurationResult) => {
    setConfigurationResult(result);
    setCurrentStep('visualization');
  };

  const handleViewResults = () => {
    setCurrentStep('results');
  };

  const handleStartOver = () => {
    setCurrentStep('questionnaire');
    setConfigurationResult(null);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-lime-50">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
              <span className="text-2xl">☀️</span>
            </div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-green-700 to-emerald-700 bg-clip-text text-transparent">
              Solar Power Configurator
            </h1>
          </div>
          <p className="text-lg text-gray-700">
            Design your perfect solar installation with personalized energy and cost estimates
          </p>
        </div>

        {/* Progress Indicator */}
        {currentStep !== 'questionnaire' && (
          <div className="max-w-3xl mx-auto mb-8">
            <div className="flex items-center justify-between">
              <div className={`flex items-center ${currentStep === 'questionnaire' ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'questionnaire' ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>
                  1
                </div>
                <span className="ml-2 font-medium">Configuration</span>
              </div>
              <div className={`flex-1 h-1 mx-4 ${currentStep !== 'questionnaire' ? 'bg-green-600' : 'bg-gray-200'}`} />
              <div className={`flex items-center ${currentStep === 'visualization' || currentStep === 'results' ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'visualization' || currentStep === 'results' ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>
                  2
                </div>
                <span className="ml-2 font-medium">3D View</span>
              </div>
              <div className={`flex-1 h-1 mx-4 ${currentStep === 'results' ? 'bg-green-600' : 'bg-gray-200'}`} />
              <div className={`flex items-center ${currentStep === 'results' ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${currentStep === 'results' ? 'bg-green-600 text-white' : 'bg-gray-200'}`}>
                  3
                </div>
                <span className="ml-2 font-medium">Results</span>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        {currentStep === 'questionnaire' && (
          <Questionnaire onComplete={handleConfigurationComplete} />
        )}

        {currentStep === 'visualization' && configurationResult && (
          <Interactive3DEditor
            initialConfiguration={configurationResult.configuration}
            countryCode={configurationResult.countryCode}
            onFinish={(result) => {
              setConfigurationResult(result);
              setCurrentStep('results');
            }}
          />
        )}

        {currentStep === 'results' && configurationResult && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <button
                onClick={() => setCurrentStep('visualization')}
                className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-colors font-medium"
              >
                Back to 3D View
              </button>
              <button
                onClick={handleStartOver}
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg font-medium"
              >
                Start New Configuration
              </button>
            </div>
            <ResultsDashboard result={configurationResult} />
          </div>
        )}
      </div>
    </main>
  );
}
