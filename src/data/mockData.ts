export interface FarmData {
  id: string;
  name: string;
  location: string;
  farmSize: number;
  soilType: string;
  cropHistory: string[];
  currentCrop: string;
}

export interface AgentStatus {
  id: string;
  name: string;
  icon: string;
  status: 'active' | 'idle' | 'processing' | 'alert';
  lastAction: string;
  lastActionTime: string;
  metrics?: { label: string; value: string }[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  field: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'in-progress' | 'completed';
  dueDate: string;
  agent: string;
  type: 'irrigation' | 'fertilizer' | 'pest' | 'harvest' | 'inspection';
}

export interface RiskAlert {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  field: string;
  timestamp: string;
}

export interface CropRecommendation {
  name: string;
  score: number;
  waterNeed: 'Low' | 'Medium' | 'High';
  marketDemand: 'Low' | 'Medium' | 'High';
  profitEstimate: string;
  growthDays: number;
  climateResilience: number;
  reason: string;
}

export interface MarketData {
  crop: string;
  currentPrice: number;
  priceChange: number;
  demand: 'Low' | 'Medium' | 'High';
  forecast: 'Rising' | 'Stable' | 'Falling';
  bestSellWindow: string;
}

export const mockFarm: FarmData = {
  id: 'farm-001',
  name: 'Green Valley Farm',
  location: 'Punjab, India',
  farmSize: 25,
  soilType: 'Alluvial',
  cropHistory: ['Wheat', 'Rice', 'Maize'],
  currentCrop: 'Wheat',
};

export const mockAgents: AgentStatus[] = [
  { id: 'data-ingestion', name: 'Data Ingestion', icon: '📡', status: 'active', lastAction: 'Synced weather data from OpenWeather API', lastActionTime: '2 min ago', metrics: [{ label: 'Data Points', value: '14,230' }, { label: 'Sources', value: '5' }] },
  { id: 'risk-detection', name: 'Risk Detection', icon: '🔍', status: 'alert', lastAction: 'Detected moderate water stress in Field B', lastActionTime: '5 min ago', metrics: [{ label: 'Active Risks', value: '3' }, { label: 'Resolved', value: '12' }] },
  { id: 'crop-intel', name: 'Crop Intelligence', icon: '🌾', status: 'idle', lastAction: 'Updated crop suitability matrix for next season', lastActionTime: '1 hr ago', metrics: [{ label: 'Crops Analyzed', value: '24' }, { label: 'Recommendations', value: '5' }] },
  { id: 'irrigation', name: 'Irrigation Optimizer', icon: '💧', status: 'processing', lastAction: 'Calculating optimal schedule for Field A', lastActionTime: '1 min ago', metrics: [{ label: 'Water Saved', value: '32%' }, { label: 'Efficiency', value: '94%' }] },
  { id: 'fertilizer', name: 'Fertilizer Optimizer', icon: '🧪', status: 'active', lastAction: 'NPK ratio adjusted for wheat growth stage 3', lastActionTime: '15 min ago', metrics: [{ label: 'Fertilizer Saved', value: '18%' }, { label: 'Yield Impact', value: '+12%' }] },
  { id: 'field-planner', name: 'Field Action Planner', icon: '📋', status: 'processing', lastAction: 'Generating action plan for next 48 hours', lastActionTime: '3 min ago', metrics: [{ label: 'Plans Created', value: '8' }, { label: 'Tasks Queued', value: '6' }] },
  { id: 'task-exec', name: 'Task Execution', icon: '⚡', status: 'active', lastAction: 'Dispatched irrigation task for Field C', lastActionTime: '8 min ago', metrics: [{ label: 'Completed', value: '34' }, { label: 'Pending', value: '6' }] },
  { id: 'monitoring', name: 'Monitoring & Escalation', icon: '📊', status: 'idle', lastAction: 'All outcomes within expected range', lastActionTime: '30 min ago', metrics: [{ label: 'Escalations', value: '1' }, { label: 'Success Rate', value: '96%' }] },
];

export const mockTasks: Task[] = [
  { id: 't1', title: 'Irrigate Field A', description: 'Apply 25mm water. Soil moisture at 28%, optimal is 45%.', field: 'Field A', priority: 'high', status: 'pending', dueDate: 'Tomorrow, 6:00 AM', agent: 'Irrigation Optimizer', type: 'irrigation' },
  { id: 't2', title: 'Apply Nitrogen Fertilizer', description: 'Apply 40kg/ha urea. Nitrogen levels depleted in Field B.', field: 'Field B', priority: 'medium', status: 'pending', dueDate: 'In 2 days', agent: 'Fertilizer Optimizer', type: 'fertilizer' },
  { id: 't3', title: 'Inspect for Aphid Infestation', description: 'Risk Detection Agent flagged 72% pest probability in southeast zone.', field: 'Field C', priority: 'critical', status: 'in-progress', dueDate: 'Today', agent: 'Risk Detection', type: 'pest' },
  { id: 't4', title: 'Harvest Zone D-2', description: 'Crop maturity index at 95%. Optimal harvest window: next 3 days.', field: 'Field D', priority: 'medium', status: 'pending', dueDate: 'In 3 days', agent: 'Crop Intelligence', type: 'harvest' },
  { id: 't5', title: 'Check drip irrigation lines', description: 'Pressure drop detected in lateral lines of Field A.', field: 'Field A', priority: 'low', status: 'completed', dueDate: 'Yesterday', agent: 'Monitoring Agent', type: 'inspection' },
];

export const mockRisks: RiskAlert[] = [
  { id: 'r1', type: 'Water Stress', severity: 'high', message: 'Soil moisture in Field A dropped below 30%. Immediate irrigation recommended.', field: 'Field A', timestamp: '10 min ago' },
  { id: 'r2', type: 'Pest Threat', severity: 'critical', message: 'Aphid infestation probability at 72% in Field C based on temperature and humidity patterns.', field: 'Field C', timestamp: '25 min ago' },
  { id: 'r3', type: 'Nutrient Deficiency', severity: 'medium', message: 'Nitrogen levels in Field B are 35% below optimal for current wheat growth stage.', field: 'Field B', timestamp: '1 hr ago' },
  { id: 'r4', type: 'Weather Alert', severity: 'high', message: 'Heavy rainfall (45mm) expected in 48 hours. Adjust irrigation and secure field drainage.', field: 'All Fields', timestamp: '2 hrs ago' },
];

export const mockCropRecommendations: CropRecommendation[] = [
  { name: 'Drought-Resistant Wheat (HD-3226)', score: 92, waterNeed: 'Low', marketDemand: 'High', profitEstimate: '₹45,000/ha', growthDays: 120, climateResilience: 88, reason: 'Excellent match for alluvial soil with high drought tolerance and strong market demand.' },
  { name: 'Chickpea (Pusa 372)', score: 87, waterNeed: 'Low', marketDemand: 'High', profitEstimate: '₹52,000/ha', growthDays: 100, climateResilience: 82, reason: 'Nitrogen-fixing legume ideal for crop rotation. Low water need and premium market price.' },
  { name: 'Mustard (Pusa Bold)', score: 81, waterNeed: 'Low', marketDemand: 'Medium', profitEstimate: '₹38,000/ha', growthDays: 110, climateResilience: 79, reason: 'Well-suited for winter cultivation. Good oil content and stable demand.' },
  { name: 'Barley (RD-2849)', score: 76, waterNeed: 'Low', marketDemand: 'Medium', profitEstimate: '₹32,000/ha', growthDays: 130, climateResilience: 90, reason: 'Extremely climate-resilient with low input costs. Good for marginal soil conditions.' },
];

export const mockMarketData: MarketData[] = [
  { crop: 'Wheat', currentPrice: 2275, priceChange: 3.2, demand: 'High', forecast: 'Rising', bestSellWindow: 'March - April' },
  { crop: 'Rice', currentPrice: 2150, priceChange: -1.5, demand: 'Medium', forecast: 'Stable', bestSellWindow: 'November - December' },
  { crop: 'Chickpea', currentPrice: 5230, priceChange: 8.1, demand: 'High', forecast: 'Rising', bestSellWindow: 'April - May' },
  { crop: 'Mustard', currentPrice: 5450, priceChange: 2.8, demand: 'Medium', forecast: 'Stable', bestSellWindow: 'February - March' },
  { crop: 'Maize', currentPrice: 1962, priceChange: -0.8, demand: 'Low', forecast: 'Falling', bestSellWindow: 'October - November' },
  { crop: 'Barley', currentPrice: 1735, priceChange: 1.2, demand: 'Medium', forecast: 'Stable', bestSellWindow: 'March - April' },
];

export const mockSensorData = {
  soilMoisture: [
    { time: '6AM', fieldA: 42, fieldB: 38, fieldC: 55 },
    { time: '9AM', fieldA: 39, fieldB: 35, fieldC: 52 },
    { time: '12PM', fieldA: 34, fieldB: 30, fieldC: 48 },
    { time: '3PM', fieldA: 30, fieldB: 28, fieldC: 44 },
    { time: '6PM', fieldA: 28, fieldB: 26, fieldC: 41 },
    { time: '9PM', fieldA: 32, fieldB: 29, fieldC: 43 },
  ],
  temperature: [
    { time: '6AM', temp: 18, humidity: 82 },
    { time: '9AM', temp: 24, humidity: 68 },
    { time: '12PM', temp: 32, humidity: 45 },
    { time: '3PM', temp: 35, humidity: 38 },
    { time: '6PM', temp: 29, humidity: 52 },
    { time: '9PM', temp: 22, humidity: 70 },
  ],
  nutrients: { nitrogen: 65, phosphorus: 78, potassium: 82 },
};

export const mockWeather = {
  current: { temp: 32, humidity: 45, windSpeed: 12, condition: 'Partly Cloudy', uv: 7 },
  forecast: [
    { day: 'Today', high: 35, low: 22, condition: '☀️', rain: 0 },
    { day: 'Tomorrow', high: 33, low: 20, condition: '⛅', rain: 10 },
    { day: 'Day 3', high: 28, low: 18, condition: '🌧️', rain: 75 },
    { day: 'Day 4', high: 26, low: 17, condition: '🌧️', rain: 85 },
    { day: 'Day 5', high: 30, low: 19, condition: '⛅', rain: 20 },
  ],
};
