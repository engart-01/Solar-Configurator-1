'use client';

import { useState, useRef, Suspense, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Grid, Html } from '@react-three/drei';
import { Group, Mesh, Raycaster, Vector3, DoubleSide } from 'three';
import { SolarConfiguration, Obstacle, PanelPlacement } from '@/types';
import { calculateEnergyEstimate, calculateCostEstimate, calculateTechnicalDetails } from '@/lib/calculations';
import { getCountryByCode } from '@/lib/countryData';
import { ConfigurationResult } from '@/types';
import { Trash2, Square, Circle, Box, CheckCircle2 } from 'lucide-react';

interface Interactive3DEditorProps {
  initialConfiguration: SolarConfiguration;
  countryCode: string;
  onFinish: (result: ConfigurationResult) => void;
}

type EditMode = 'panels' | 'obstacles' | 'view';

const Building = ({ building }: { building: SolarConfiguration['building'] }) => {
  const groupRef = useRef<Group>(null);

  // Calculate roof height based on type
  const roofHeight = building.roofType === 'flat' 
    ? building.height + 0.05
    : building.height + (building.width * 0.5 * Math.tan((building.roofAngle || 30) * Math.PI / 180));

  return (
    <group ref={groupRef}>
      {/* Building base */}
      <mesh position={[0, building.height / 2, 0]}>
        <boxGeometry args={[building.width, building.height, building.length]} />
        <meshStandardMaterial color="#a8a29e" />
      </mesh>

      {/* Roof - flat */}
      {building.roofType === 'flat' && (
        <mesh position={[0, building.height + 0.05, 0]}>
          <boxGeometry args={[building.width, 0.1, building.length]} />
          <meshStandardMaterial color="#78716c" />
        </mesh>
      )}

      {/* Roof - pitched/gable */}
      {(building.roofType === 'pitched' || building.roofType === 'gable') && (
        <group position={[0, building.height, 0]}>
          <mesh 
            rotation={[(building.roofAngle || 30) * (Math.PI / 180), 0, 0]}
            position={[0, (building.width * 0.25 * Math.tan((building.roofAngle || 30) * Math.PI / 180)), 0]}
          >
            <boxGeometry args={[building.width, 0.1, building.length]} />
            <meshStandardMaterial color="#78716c" />
          </mesh>
        </group>
      )}
    </group>
  );
};

const SolarPanel = ({ 
  position, 
  rotation, 
  panel,
  onDelete,
  isEditable
}: { 
  position: [number, number, number];
  rotation: { x: number; y: number; z: number };
  panel: SolarConfiguration['panels'][0];
  onDelete?: () => void;
  isEditable?: boolean;
}) => {
  return (
    <group position={position} rotation={[rotation.x, rotation.y, rotation.z]}>
      <mesh>
        <boxGeometry args={[panel.dimensions.width, panel.dimensions.height, panel.dimensions.length]} />
        <meshStandardMaterial 
          color={isEditable ? "#3b82f6" : "#2d4a5c"}
          metalness={0.6}
          roughness={0.3}
        />
      </mesh>
      {isEditable && onDelete && (
        <Html position={[0, 0.1, 0]} center>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </Html>
      )}
    </group>
  );
};

const ObstacleMesh = ({
  obstacle,
  onDelete,
  isEditable
}: {
  obstacle: Obstacle;
  onDelete?: () => void;
  isEditable?: boolean;
}) => {
  return (
    <group position={[obstacle.position.x, obstacle.position.y, obstacle.position.z]}>
      <mesh>
        <boxGeometry args={[obstacle.dimensions.width, obstacle.dimensions.height, obstacle.dimensions.length]} />
        <meshStandardMaterial 
          color={isEditable ? "#ef4444" : "#dc2626"}
          opacity={0.7}
          transparent
        />
      </mesh>
      {isEditable && onDelete && (
        <Html position={[0, obstacle.dimensions.height / 2 + 0.1, 0]} center>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </Html>
      )}
    </group>
  );
};

const RoofPlane = ({ 
  building, 
  onPlacePanel, 
  onPlaceObstacle,
  editMode,
  panelDimensions
}: { 
  building: SolarConfiguration['building'];
  onPlacePanel: (position: Vector3) => void;
  onPlaceObstacle: (position: Vector3) => void;
  editMode: EditMode;
  panelDimensions: { width: number; length: number };
}) => {
  const meshRef = useRef<Mesh>(null);

  const handleClick = useCallback((event: any) => {
    event.stopPropagation();
    
    if (editMode === 'view') return;

    const intersection = event.intersections.find((i: any) => i.object === meshRef.current);
    if (!intersection) return;

    const position = intersection.point;
    
    if (editMode === 'panels') {
      onPlacePanel(position);
    } else if (editMode === 'obstacles') {
      onPlaceObstacle(position);
    }
  }, [editMode, onPlacePanel, onPlaceObstacle]);

  const roofHeight = building.roofType === 'flat' 
    ? building.height + 0.05
    : building.height + (building.width * 0.25 * Math.tan((building.roofAngle || 30) * Math.PI / 180));

  return (
    <mesh
      ref={meshRef}
      position={[0, roofHeight, 0]}
      rotation={building.roofType === 'flat' 
        ? [0, 0, 0]
        : [(building.roofAngle || 30) * (Math.PI / 180), 0, 0]
      }
      onClick={handleClick}
      onPointerMove={(e) => {
        if (editMode === 'view') return;
        e.stopPropagation();
      }}
    >
      <planeGeometry args={[building.width, building.length]} />
      <meshStandardMaterial 
        color={editMode === 'panels' ? "#86efac" : editMode === 'obstacles' ? "#fca5a5" : "#e5e7eb"}
        opacity={editMode !== 'view' ? 0.3 : 0.1}
        transparent
        side={DoubleSide}
      />
    </mesh>
  );
};

function Scene({ 
  configuration, 
  obstacles, 
  placements,
  onPlacePanel,
  onPlaceObstacle,
  onDeletePanel,
  onDeleteObstacle,
  editMode
}: {
  configuration: SolarConfiguration;
  obstacles: Obstacle[];
  placements: PanelPlacement[];
  onPlacePanel: (position: Vector3) => void;
  onPlaceObstacle: (position: Vector3) => void;
  onDeletePanel: (id: string) => void;
  onDeleteObstacle: (id: string) => void;
  editMode: EditMode;
}) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={0.8} />
      <directionalLight position={[-10, 10, -5]} intensity={0.4} />
      
      <Building building={configuration.building} />
      
      <RoofPlane
        building={configuration.building}
        onPlacePanel={onPlacePanel}
        onPlaceObstacle={onPlaceObstacle}
        editMode={editMode}
        panelDimensions={configuration.panels[0].dimensions}
      />
      
      {obstacles.map((obstacle) => (
        <ObstacleMesh
          key={obstacle.id}
          obstacle={obstacle}
          onDelete={() => onDeleteObstacle(obstacle.id)}
          isEditable={editMode === 'obstacles'}
        />
      ))}
      
      {placements.map((placement) => {
        const panel = configuration.panels.find(p => p.id === placement.panelId) || configuration.panels[0];
        return (
          <SolarPanel
            key={placement.id}
            position={[placement.position.x, placement.position.y, placement.position.z]}
            rotation={placement.rotation}
            panel={panel}
            onDelete={() => onDeletePanel(placement.id)}
            isEditable={editMode === 'panels'}
          />
        );
      })}

      <Grid args={[50, 50]} cellColor="#d1d5db" sectionColor="#e5e7eb" />
    </>
  );
}

export default function Interactive3DEditor({ 
  initialConfiguration, 
  countryCode,
  onFinish 
}: Interactive3DEditorProps) {
  const [editMode, setEditMode] = useState<EditMode>('panels');
  const [obstacles, setObstacles] = useState<Obstacle[]>(initialConfiguration.obstacles || []);
  const [placements, setPlacements] = useState<PanelPlacement[]>(initialConfiguration.placements || []);
  const [obstacleType, setObstacleType] = useState<Obstacle['type']>('chimney');

  const getRoofHeight = (building: SolarConfiguration['building']) => {
    if (building.roofType === 'flat') {
      return building.height + 0.05;
    }
    return building.height + (building.width * 0.25 * Math.tan((building.roofAngle || 30) * Math.PI / 180));
  };

  const handlePlacePanel = (position: Vector3) => {
    const roofHeight = getRoofHeight(initialConfiguration.building);
    const panel = initialConfiguration.panels[0];
    
    // Snap to roof surface
    const snappedY = roofHeight + panel.dimensions.height / 2;
    
    // Check for collisions with obstacles
    const collides = obstacles.some(obs => {
      const distX = Math.abs(position.x - obs.position.x);
      const distZ = Math.abs(position.z - obs.position.z);
      return distX < (obs.dimensions.width / 2 + panel.dimensions.width / 2) &&
             distZ < (obs.dimensions.length / 2 + panel.dimensions.length / 2);
    });

    if (collides) {
      alert('Cannot place panel here - obstacle in the way!');
      return;
    }

    // Check for collisions with other panels
    const panelCollides = placements.some(pl => {
      const distX = Math.abs(position.x - pl.position.x);
      const distZ = Math.abs(position.z - pl.position.z);
      return distX < panel.dimensions.width && distZ < panel.dimensions.length;
    });

    if (panelCollides) {
      alert('Cannot place panel here - too close to another panel!');
      return;
    }

    const newPlacement: PanelPlacement = {
      id: `panel-${Date.now()}`,
      panelId: panel.id,
      position: {
        x: position.x,
        y: snappedY,
        z: position.z,
      },
      rotation: {
        x: initialConfiguration.building.roofType === 'flat' ? 0 : (initialConfiguration.building.roofAngle || 30) * (Math.PI / 180),
        y: 0,
        z: 0,
      },
      count: 1,
    };

    setPlacements([...placements, newPlacement]);
  };

  const handlePlaceObstacle = (position: Vector3) => {
    const roofHeight = getRoofHeight(initialConfiguration.building);
    
    const obstacleSizes: Record<Obstacle['type'], { width: number; length: number; height: number }> = {
      chimney: { width: 0.5, length: 0.5, height: 1.0 },
      vent: { width: 0.3, length: 0.3, height: 0.3 },
      skylight: { width: 1.0, length: 1.0, height: 0.1 },
      antenna: { width: 0.2, length: 0.2, height: 1.5 },
      custom: { width: 1.0, length: 1.0, height: 0.5 },
    };

    const dimensions = obstacleSizes[obstacleType];
    const snappedY = roofHeight + dimensions.height / 2;

    const newObstacle: Obstacle = {
      id: `obstacle-${Date.now()}`,
      type: obstacleType,
      position: {
        x: position.x,
        y: snappedY,
        z: position.z,
      },
      dimensions,
    };

    setObstacles([...obstacles, newObstacle]);
  };

  const handleDeletePanel = (id: string) => {
    setPlacements(placements.filter(p => p.id !== id));
  };

  const handleDeleteObstacle = (id: string) => {
    setObstacles(obstacles.filter(o => o.id !== id));
  };

  const handleFinish = () => {
    const totalPanels = placements.length;
    const totalPower = totalPanels * initialConfiguration.panels[0].power;

    const updatedConfiguration: SolarConfiguration = {
      ...initialConfiguration,
      placements,
      obstacles,
      totalPanels,
      totalPower,
    };

    const countryData = getCountryByCode(countryCode);
    const finalCountryData = countryData || {
      code: 'XX',
      name: initialConfiguration.location.country,
      currency: 'USD',
      currencySymbol: '$',
      latitude: initialConfiguration.location.latitude,
      peakSunHours: 4.5,
      solarPotential: 'good' as const,
      electricityCost: 0.12,
      panelPriceMultiplier: 1.0,
      installationCostMultiplier: 1.0,
      inverterCostPerWatt: 0.15,
      mountingCostPerPanel: 25,
      wiringCostPerWatt: 0.10,
    };

    const energyEstimate = calculateEnergyEstimate(updatedConfiguration, initialConfiguration.location, finalCountryData);
    const costEstimate = calculateCostEstimate(updatedConfiguration, finalCountryData);
    const technicalDetails = calculateTechnicalDetails(updatedConfiguration, initialConfiguration.building, initialConfiguration.location, finalCountryData);

    const result: ConfigurationResult = {
      configuration: updatedConfiguration,
      energyEstimate,
      costEstimate,
      technicalDetails,
      countryCode: finalCountryData.code,
    };

    onFinish(result);
  };

  const totalPanels = placements.length;
  const totalPower = totalPanels * initialConfiguration.panels[0].power;

  return (
    <div className="space-y-4">
      {/* Control Panel */}
      <div className="bg-white rounded-xl shadow-lg p-4 border-2 border-emerald-100">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex gap-2">
            <button
              onClick={() => setEditMode('panels')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                editMode === 'panels'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Place Panels
            </button>
            <button
              onClick={() => setEditMode('obstacles')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                editMode === 'obstacles'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Add Obstacles
            </button>
            <button
              onClick={() => setEditMode('view')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                editMode === 'view'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              View Only
            </button>
          </div>

          {editMode === 'obstacles' && (
            <select
              value={obstacleType}
              onChange={(e) => setObstacleType(e.target.value as Obstacle['type'])}
              className="px-4 py-2 border-2 border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-300"
            >
              <option value="chimney">Chimney</option>
              <option value="vent">Vent</option>
              <option value="skylight">Skylight</option>
              <option value="antenna">Antenna</option>
              <option value="custom">Custom</option>
            </select>
          )}

          <div className="ml-auto flex items-center gap-4">
            <div className="text-sm">
              <span className="font-semibold text-gray-700">Panels: </span>
              <span className="text-emerald-600 font-bold">{totalPanels}</span>
            </div>
            <div className="text-sm">
              <span className="font-semibold text-gray-700">Power: </span>
              <span className="text-emerald-600 font-bold">{(totalPower / 1000).toFixed(1)} kW</span>
            </div>
            <button
              onClick={handleFinish}
              disabled={totalPanels === 0}
              className={`px-6 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                totalPanels === 0
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-600 to-green-600 text-white hover:from-emerald-700 hover:to-green-700 shadow-lg'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              Finish & Calculate
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {editMode === 'panels' && 'Click on the roof to place solar panels'}
          {editMode === 'obstacles' && 'Click on the roof to place obstacles'}
          {editMode === 'view' && 'View mode - click panels/obstacles to delete'}
        </p>
      </div>

      {/* 3D Canvas */}
      <div className="relative w-full h-[600px] bg-gradient-to-br from-slate-50 to-gray-100 rounded-lg overflow-hidden shadow-lg">
        <Canvas
          gl={{ antialias: true, alpha: false }}
          dpr={[1, 1.5]}
          performance={{ min: 0.5 }}
        >
          <Suspense fallback={null}>
            <PerspectiveCamera makeDefault position={[15, 10, 15]} fov={50} />
            <OrbitControls 
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              minDistance={5}
              maxDistance={50}
              dampingFactor={0.05}
            />
            <Scene
              configuration={initialConfiguration}
              obstacles={obstacles}
              placements={placements}
              onPlacePanel={handlePlacePanel}
              onPlaceObstacle={handlePlaceObstacle}
              onDeletePanel={handleDeletePanel}
              onDeleteObstacle={handleDeleteObstacle}
              editMode={editMode}
            />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}
