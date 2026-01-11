'use client';

import { useRef, Suspense, useMemo, memo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Grid } from '@react-three/drei';
import { Group, Mesh } from 'three';
import { SolarConfiguration } from '@/types';

interface Visualization3DProps {
  configuration: SolarConfiguration;
}

const Building = memo(({ building }: { building: SolarConfiguration['building'] }) => {
  const groupRef = useRef<Group>(null);

  return (
    <group ref={groupRef}>
      {/* Building base */}
      <mesh position={[0, building.height / 2, 0]}>
        <boxGeometry args={[building.width, building.height, building.length]} />
        <meshStandardMaterial color="#a8a29e" />
      </mesh>

      {/* Roof */}
      {building.roofType === 'flat' && (
        <mesh position={[0, building.height, 0]}>
          <boxGeometry args={[building.width, 0.1, building.length]} />
          <meshStandardMaterial color="#78716c" />
        </mesh>
      )}

      {(building.roofType === 'pitched' || building.roofType === 'gable') && (
        <group position={[0, building.height, 0]}>
          <mesh rotation={[0, 0, (building.roofAngle || 30) * (Math.PI / 180)]}>
            <boxGeometry args={[building.width * 1.5, 0.1, building.length]} />
            <meshStandardMaterial color="#78716c" />
          </mesh>
        </group>
      )}
    </group>
  );
});

Building.displayName = 'Building';

const SolarPanel = memo(({ 
  position, 
  rotation, 
  panel 
}: { 
  position: [number, number, number];
  rotation: { x: number; y: number; z: number };
  panel: SolarConfiguration['panels'][0];
}) => {
  return (
    <mesh
      position={position}
      rotation={[rotation.x, rotation.y, rotation.z]}
    >
      <boxGeometry args={[panel.dimensions.width, panel.dimensions.height, panel.dimensions.length]} />
      <meshStandardMaterial 
        color="#2d4a5c"
        metalness={0.6}
        roughness={0.3}
      />
    </mesh>
  );
});

SolarPanel.displayName = 'SolarPanel';

function Scene({ configuration }: { configuration: SolarConfiguration }) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={0.8} />
      <directionalLight position={[-10, 10, -5]} intensity={0.4} />
      
      <Building building={configuration.building} />
      
      {configuration.placements.map((placement) => {
        const panel = configuration.panels.find(p => p.id === placement.panelId) || configuration.panels[0];
        return (
          <SolarPanel
            key={placement.id}
            position={[placement.position.x, placement.position.y, placement.position.z]}
            rotation={placement.rotation}
            panel={panel}
          />
        );
      })}

      <Grid args={[50, 50]} cellColor="#d1d5db" sectionColor="#e5e7eb" />
    </>
  );
}

export default function Visualization3D({ configuration }: Visualization3DProps) {
  return (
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
          <Scene configuration={configuration} />
        </Suspense>
      </Canvas>
      
      <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-2">System Overview</h3>
        <div className="text-sm text-gray-700 space-y-1">
          <p>Total Panels: <span className="font-semibold">{configuration.totalPanels}</span></p>
          <p>Total Power: <span className="font-semibold">{(configuration.totalPower / 1000).toFixed(1)} kW</span></p>
          <p>Panel Type: <span className="font-semibold">{configuration.panels[0].type}</span></p>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Use mouse to rotate, zoom, and pan the 3D model
        </p>
      </div>
    </div>
  );
}
