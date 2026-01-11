# Solar Power Plant Configurator

A comprehensive platform for configuring and visualizing solar power plant installations. This application helps customers design their solar installations by answering questions about their building, viewing a 3D model, and getting detailed energy production estimates, cost breakdowns, and technical specifications.

## Features

- **Interactive Questionnaire**: Multi-step form to collect building dimensions, roof type, location, and solar panel preferences
- **3D Visualization**: Real-time 3D rendering of the building with solar panels using Three.js
- **Energy Estimates**: Calculate daily, monthly, and yearly energy production based on location and system configuration
- **Cost Analysis**: Detailed cost breakdown including panels, installation, inverters, and payback period calculations
- **Technical Specifications**: Complete system details including panel count, power output, efficiency, and roof coverage

## Tech Stack

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **Three.js** - 3D visualization with React Three Fiber
- **Tailwind CSS** - Modern styling
- **Framer Motion** - Smooth animations (ready for use)
- **Lucide React** - Beautiful icons

## Getting Started

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

### Installation

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

### Building for Production

```bash
npm run build
npm start
```

## Project Structure

```
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Main page with step navigation
│   └── globals.css         # Global styles
├── components/
│   ├── Questionnaire.tsx   # Multi-step questionnaire form
│   ├── Visualization3D.tsx # 3D building and panel visualization
│   └── ResultsDashboard.tsx # Energy, cost, and technical details
├── lib/
│   └── calculations.ts     # Solar calculations and panel placement logic
├── types/
│   └── index.ts           # TypeScript type definitions
└── package.json           # Dependencies and scripts
```

## Usage

1. **Step 1 - Questionnaire**: 
   - Enter building dimensions (length, width, height)
   - Select roof type (flat, pitched, or gable)
   - Set roof angle and orientation
   - Enter location details (address, coordinates)
   - Choose preferred system power and panel type

2. **Step 2 - 3D Visualization**:
   - View your building with solar panels in 3D
   - Rotate, zoom, and pan to explore the installation
   - See system overview statistics

3. **Step 3 - Results Dashboard**:
   - Review energy production estimates (daily, monthly, yearly)
   - Analyze cost breakdown and payback period
   - View technical specifications
   - See project details and location information

## Customization

### Adding New Panel Types

Edit `lib/calculations.ts` and add new panel types to the `PANEL_TYPES` array:

```typescript
{
  id: 'custom-panel',
  type: 'Custom Panel Name',
  power: 600,
  efficiency: 22.5,
  dimensions: { length: 2.4, width: 1.2, height: 0.04 },
  price: 250,
}
```

### Adjusting Calculations

Modify the calculation functions in `lib/calculations.ts`:
- `calculateEnergyEstimate()` - Energy production calculations
- `calculateCostEstimate()` - Cost and payback calculations
- `calculatePanelPlacements()` - Panel layout algorithm

## Future Enhancements

- Integration with real solar irradiance APIs (e.g., NREL API)
- Export configuration as PDF
- Save and load configurations
- Multiple roof surfaces support
- Shading analysis
- Real-time weather integration
- Advanced financial modeling (loans, incentives, etc.)

## License

This project is open source and available for customization.
