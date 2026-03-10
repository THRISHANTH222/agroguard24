// Static crop database grouped by soil type with region suitability

export interface CropInfo {
  name: string;
  season: 'Kharif' | 'Rabi' | 'Zaid' | 'Year-round';
  waterNeed: 'Low' | 'Medium' | 'High';
  growthDays: string;
  expectedYield: string;
  profitRange: string;
  regions: string[];
  soilTypes: string[];
  description: string;
}

export const cropDatabase: CropInfo[] = [
  // Alluvial Soil Crops
  { name: 'Wheat (HD-3226)', season: 'Rabi', waterNeed: 'Medium', growthDays: '120-150', expectedYield: '45-55 q/ha', profitRange: '₹40,000-55,000/ha', regions: ['Punjab', 'Haryana', 'UP', 'MP', 'Rajasthan', 'Bihar'], soilTypes: ['Alluvial', 'Loamy'], description: 'Staple grain with strong government MSP support.' },
  { name: 'Rice (Pusa Basmati)', season: 'Kharif', waterNeed: 'High', growthDays: '130-160', expectedYield: '40-60 q/ha', profitRange: '₹50,000-80,000/ha', regions: ['Punjab', 'Haryana', 'UP', 'WB', 'Bihar', 'AP', 'TN', 'Karnataka'], soilTypes: ['Alluvial', 'Clay', 'Loamy'], description: 'Premium aromatic rice variety with export demand.' },
  { name: 'Sugarcane (Co-0238)', season: 'Year-round', waterNeed: 'High', growthDays: '300-365', expectedYield: '800-1000 q/ha', profitRange: '₹1,50,000-2,50,000/ha', regions: ['UP', 'Maharashtra', 'Karnataka', 'TN', 'Gujarat'], soilTypes: ['Alluvial', 'Loamy', 'Clay'], description: 'High-value cash crop with guaranteed mill purchase.' },
  { name: 'Maize (DHM-117)', season: 'Kharif', waterNeed: 'Medium', growthDays: '90-120', expectedYield: '50-70 q/ha', profitRange: '₹30,000-45,000/ha', regions: ['Karnataka', 'AP', 'Bihar', 'Rajasthan', 'MP', 'UP'], soilTypes: ['Alluvial', 'Loamy', 'Sandy Loam'], description: 'Versatile crop used for food, feed and industrial use.' },
  { name: 'Potato (Kufri Jyoti)', season: 'Rabi', waterNeed: 'Medium', growthDays: '90-120', expectedYield: '200-300 q/ha', profitRange: '₹80,000-1,50,000/ha', regions: ['UP', 'WB', 'Bihar', 'Gujarat', 'Punjab', 'MP'], soilTypes: ['Alluvial', 'Sandy Loam', 'Loamy'], description: 'High-volume vegetable crop with consistent demand.' },

  // Black/Clay Soil Crops
  { name: 'Cotton (Bt Cotton)', season: 'Kharif', waterNeed: 'Medium', growthDays: '150-180', expectedYield: '20-25 q/ha', profitRange: '₹50,000-80,000/ha', regions: ['Gujarat', 'Maharashtra', 'AP', 'Telangana', 'MP', 'Rajasthan'], soilTypes: ['Black', 'Clay', 'Loamy'], description: 'Major cash crop with strong textile industry demand.' },
  { name: 'Soybean (JS-9560)', season: 'Kharif', waterNeed: 'Medium', growthDays: '90-120', expectedYield: '15-25 q/ha', profitRange: '₹35,000-55,000/ha', regions: ['MP', 'Maharashtra', 'Rajasthan', 'Karnataka'], soilTypes: ['Black', 'Clay', 'Loamy'], description: 'Protein-rich oilseed with growing processing demand.' },
  { name: 'Chickpea (Pusa 372)', season: 'Rabi', waterNeed: 'Low', growthDays: '100-120', expectedYield: '15-20 q/ha', profitRange: '₹45,000-65,000/ha', regions: ['MP', 'Rajasthan', 'Maharashtra', 'UP', 'Karnataka'], soilTypes: ['Black', 'Clay', 'Loamy', 'Alluvial'], description: 'Nitrogen-fixing pulse with premium MSP.' },
  { name: 'Pigeon Pea / Tur (ICPL 87119)', season: 'Kharif', waterNeed: 'Low', growthDays: '150-180', expectedYield: '12-18 q/ha', profitRange: '₹40,000-60,000/ha', regions: ['Maharashtra', 'Karnataka', 'MP', 'UP', 'Gujarat', 'AP'], soilTypes: ['Black', 'Clay', 'Red'], description: 'Important pulse crop with high protein content.' },
  { name: 'Jowar / Sorghum (CSV-23)', season: 'Kharif', waterNeed: 'Low', growthDays: '100-120', expectedYield: '20-30 q/ha', profitRange: '₹25,000-40,000/ha', regions: ['Maharashtra', 'Karnataka', 'AP', 'Telangana', 'Rajasthan'], soilTypes: ['Black', 'Red', 'Sandy Loam'], description: 'Drought-tolerant millet for dry regions.' },

  // Red Soil Crops
  { name: 'Groundnut (TAG-24)', season: 'Kharif', waterNeed: 'Medium', growthDays: '100-130', expectedYield: '20-30 q/ha', profitRange: '₹50,000-75,000/ha', regions: ['Gujarat', 'AP', 'TN', 'Karnataka', 'Rajasthan'], soilTypes: ['Red', 'Sandy Loam', 'Loamy'], description: 'Major oilseed with consistent oil industry demand.' },
  { name: 'Ragi / Finger Millet (GPU-28)', season: 'Kharif', waterNeed: 'Low', growthDays: '100-130', expectedYield: '20-30 q/ha', profitRange: '₹25,000-40,000/ha', regions: ['Karnataka', 'TN', 'AP', 'Maharashtra', 'Odisha'], soilTypes: ['Red', 'Sandy Loam', 'Laterite'], description: 'Nutritious millet gaining health-food market traction.' },
  { name: 'Tomato (Arka Rakshak)', season: 'Year-round', waterNeed: 'Medium', growthDays: '60-90', expectedYield: '400-600 q/ha', profitRange: '₹1,00,000-3,00,000/ha', regions: ['Karnataka', 'AP', 'TN', 'Maharashtra', 'MP', 'Gujarat'], soilTypes: ['Red', 'Loamy', 'Sandy Loam'], description: 'High-value vegetable, price volatile but profitable.' },
  { name: 'Sunflower (KBSH-44)', season: 'Rabi', waterNeed: 'Medium', growthDays: '90-110', expectedYield: '12-18 q/ha', profitRange: '₹30,000-50,000/ha', regions: ['Karnataka', 'AP', 'Maharashtra', 'TN'], soilTypes: ['Red', 'Black', 'Loamy'], description: 'Oilseed crop with growing domestic oil demand.' },

  // Sandy Soil Crops
  { name: 'Pearl Millet / Bajra (HHB-67)', season: 'Kharif', waterNeed: 'Low', growthDays: '70-90', expectedYield: '15-25 q/ha', profitRange: '₹20,000-35,000/ha', regions: ['Rajasthan', 'Gujarat', 'Haryana', 'UP', 'Maharashtra'], soilTypes: ['Sandy', 'Sandy Loam', 'Alluvial'], description: 'Extremely drought-tolerant grain for arid regions.' },
  { name: 'Moth Bean (RMO-40)', season: 'Kharif', waterNeed: 'Low', growthDays: '60-75', expectedYield: '5-8 q/ha', profitRange: '₹15,000-25,000/ha', regions: ['Rajasthan', 'Gujarat', 'MP'], soilTypes: ['Sandy', 'Sandy Loam'], description: 'Hardy pulse suited to extreme arid conditions.' },
  { name: 'Cluster Bean / Guar (RGC-1066)', season: 'Kharif', waterNeed: 'Low', growthDays: '90-120', expectedYield: '10-15 q/ha', profitRange: '₹25,000-50,000/ha', regions: ['Rajasthan', 'Gujarat', 'Haryana'], soilTypes: ['Sandy', 'Sandy Loam', 'Alluvial'], description: 'Industrial demand for guar gum drives prices.' },
  { name: 'Cumin (GC-4)', season: 'Rabi', waterNeed: 'Low', growthDays: '100-120', expectedYield: '5-8 q/ha', profitRange: '₹60,000-1,20,000/ha', regions: ['Rajasthan', 'Gujarat'], soilTypes: ['Sandy', 'Sandy Loam'], description: 'High-value spice with strong export market.' },

  // Laterite Soil Crops
  { name: 'Cashew (BPP-8)', season: 'Year-round', waterNeed: 'Low', growthDays: 'Perennial (3-5 yr)', expectedYield: '10-15 q/ha', profitRange: '₹1,00,000-2,00,000/ha', regions: ['Kerala', 'Karnataka', 'Goa', 'Maharashtra', 'Odisha'], soilTypes: ['Laterite', 'Red', 'Sandy Loam'], description: 'Perennial plantation with high export value.' },
  { name: 'Rubber (RRII 105)', season: 'Year-round', waterNeed: 'High', growthDays: 'Perennial (6-7 yr)', expectedYield: '15-20 q/ha', profitRange: '₹80,000-1,50,000/ha', regions: ['Kerala', 'TN', 'Karnataka', 'Tripura'], soilTypes: ['Laterite', 'Red'], description: 'Plantation crop with industrial rubber demand.' },
  { name: 'Coconut (WCT)', season: 'Year-round', waterNeed: 'Medium', growthDays: 'Perennial (5-6 yr)', expectedYield: '80-120 nuts/tree', profitRange: '₹60,000-1,20,000/ha', regions: ['Kerala', 'TN', 'Karnataka', 'AP', 'Goa'], soilTypes: ['Laterite', 'Sandy', 'Red', 'Loamy'], description: 'Multi-purpose plantation with copra and coir value.' },
  { name: 'Pepper (Panniyur-1)', season: 'Year-round', waterNeed: 'High', growthDays: 'Perennial (3-4 yr)', expectedYield: '3-5 q/ha', profitRange: '₹1,50,000-3,00,000/ha', regions: ['Kerala', 'Karnataka', 'TN'], soilTypes: ['Laterite', 'Red'], description: 'King of spices with premium export pricing.' },

  // Loamy Soil Crops
  { name: 'Onion (Agrifound Dark Red)', season: 'Rabi', waterNeed: 'Medium', growthDays: '90-120', expectedYield: '200-300 q/ha', profitRange: '₹80,000-2,00,000/ha', regions: ['Maharashtra', 'Karnataka', 'MP', 'Gujarat', 'Rajasthan', 'Bihar'], soilTypes: ['Loamy', 'Alluvial', 'Red'], description: 'Essential vegetable with high demand, price volatile.' },
  { name: 'Chilli (Teja S-17)', season: 'Kharif', waterNeed: 'Medium', growthDays: '120-150', expectedYield: '15-25 q/ha (dry)', profitRange: '₹1,00,000-2,00,000/ha', regions: ['AP', 'Telangana', 'Karnataka', 'MP', 'Rajasthan'], soilTypes: ['Loamy', 'Black', 'Red'], description: 'Spice crop with strong domestic and export demand.' },
  { name: 'Turmeric (Erode Local)', season: 'Kharif', waterNeed: 'Medium', growthDays: '240-270', expectedYield: '50-80 q/ha (fresh)', profitRange: '₹1,50,000-3,00,000/ha', regions: ['AP', 'Telangana', 'TN', 'Maharashtra', 'Odisha'], soilTypes: ['Loamy', 'Red', 'Alluvial'], description: 'High-value spice with medicinal and cosmetic uses.' },
  { name: 'Banana (Grand Naine)', season: 'Year-round', waterNeed: 'High', growthDays: '300-365', expectedYield: '500-700 q/ha', profitRange: '₹2,00,000-4,00,000/ha', regions: ['TN', 'Maharashtra', 'Gujarat', 'AP', 'Karnataka', 'Bihar'], soilTypes: ['Loamy', 'Alluvial', 'Clay'], description: 'High-value fruit with consistent domestic demand.' },
];

// Helper to get region abbreviation mapping
const regionAliases: Record<string, string[]> = {
  'Punjab': ['Punjab', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala'],
  'Haryana': ['Haryana', 'Karnal', 'Hisar', 'Rohtak', 'Panipat'],
  'UP': ['Uttar Pradesh', 'UP', 'Lucknow', 'Agra', 'Varanasi', 'Kanpur', 'Allahabad', 'Prayagraj'],
  'MP': ['Madhya Pradesh', 'MP', 'Bhopal', 'Indore', 'Jabalpur', 'Gwalior'],
  'Rajasthan': ['Rajasthan', 'Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Bikaner'],
  'Gujarat': ['Gujarat', 'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Junagadh'],
  'Maharashtra': ['Maharashtra', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad', 'Kolhapur', 'Mumbai'],
  'Karnataka': ['Karnataka', 'Bangalore', 'Bengaluru', 'Mysore', 'Mysuru', 'Hubli', 'Dharwad', 'Belgaum', 'Belagavi'],
  'AP': ['Andhra Pradesh', 'AP', 'Vijayawada', 'Visakhapatnam', 'Guntur', 'Tirupati', 'Kurnool'],
  'Telangana': ['Telangana', 'Hyderabad', 'Warangal', 'Karimnagar', 'Nizamabad'],
  'TN': ['Tamil Nadu', 'TN', 'Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Trichy', 'Tiruchirappalli'],
  'Kerala': ['Kerala', 'Kochi', 'Cochin', 'Thiruvananthapuram', 'Trivandrum', 'Kozhikode', 'Calicut'],
  'WB': ['West Bengal', 'WB', 'Kolkata', 'Howrah', 'Durgapur', 'Bardhaman'],
  'Bihar': ['Bihar', 'Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur'],
  'Odisha': ['Odisha', 'Orissa', 'Bhubaneswar', 'Cuttack', 'Berhampur'],
  'Goa': ['Goa', 'Panaji'],
  'Tripura': ['Tripura', 'Agartala'],
};

export function filterCropsByLocation(location: string): CropInfo[] {
  if (!location) return cropDatabase;
  
  const loc = location.toLowerCase();
  
  // Find matching region
  const matchedRegions: string[] = [];
  for (const [region, aliases] of Object.entries(regionAliases)) {
    if (aliases.some(alias => loc.includes(alias.toLowerCase()))) {
      matchedRegions.push(region);
    }
  }
  
  // Also check for "India" - show all
  if (loc.includes('india') && matchedRegions.length === 0) {
    return cropDatabase;
  }
  
  if (matchedRegions.length === 0) return cropDatabase;
  
  return cropDatabase.filter(crop => 
    crop.regions.some(r => matchedRegions.includes(r))
  );
}

export function groupCropsBySoilType(crops: CropInfo[]): Record<string, CropInfo[]> {
  const groups: Record<string, CropInfo[]> = {};
  
  for (const crop of crops) {
    for (const soil of crop.soilTypes) {
      if (!groups[soil]) groups[soil] = [];
      if (!groups[soil].find(c => c.name === crop.name)) {
        groups[soil].push(crop);
      }
    }
  }
  
  return groups;
}
