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
  // ===== Alluvial Soil Crops =====
  { name: 'Wheat (HD-3226)', season: 'Rabi', waterNeed: 'Medium', growthDays: '120-150', expectedYield: '45-55 q/ha', profitRange: '₹40,000-55,000/ha', regions: ['Punjab', 'Haryana', 'UP', 'MP', 'Rajasthan', 'Bihar'], soilTypes: ['Alluvial', 'Loamy'], description: 'Staple grain with strong government MSP support.' },
  { name: 'Rice (Pusa Basmati)', season: 'Kharif', waterNeed: 'High', growthDays: '130-160', expectedYield: '40-60 q/ha', profitRange: '₹50,000-80,000/ha', regions: ['Punjab', 'Haryana', 'UP', 'WB', 'Bihar', 'AP', 'TN', 'Karnataka'], soilTypes: ['Alluvial', 'Clay', 'Loamy'], description: 'Premium aromatic rice variety with export demand.' },
  { name: 'Sugarcane (Co-0238)', season: 'Year-round', waterNeed: 'High', growthDays: '300-365', expectedYield: '800-1000 q/ha', profitRange: '₹1,50,000-2,50,000/ha', regions: ['UP', 'Maharashtra', 'Karnataka', 'TN', 'Gujarat'], soilTypes: ['Alluvial', 'Loamy', 'Clay'], description: 'High-value cash crop with guaranteed mill purchase.' },
  { name: 'Maize (DHM-117)', season: 'Kharif', waterNeed: 'Medium', growthDays: '90-120', expectedYield: '50-70 q/ha', profitRange: '₹30,000-45,000/ha', regions: ['Karnataka', 'AP', 'Bihar', 'Rajasthan', 'MP', 'UP'], soilTypes: ['Alluvial', 'Loamy', 'Sandy Loam'], description: 'Versatile crop used for food, feed and industrial use.' },
  { name: 'Potato (Kufri Jyoti)', season: 'Rabi', waterNeed: 'Medium', growthDays: '90-120', expectedYield: '200-300 q/ha', profitRange: '₹80,000-1,50,000/ha', regions: ['UP', 'WB', 'Bihar', 'Gujarat', 'Punjab', 'MP'], soilTypes: ['Alluvial', 'Sandy Loam', 'Loamy'], description: 'High-volume vegetable crop with consistent demand.' },
  { name: 'Mustard (Pusa Bold)', season: 'Rabi', waterNeed: 'Low', growthDays: '110-140', expectedYield: '12-18 q/ha', profitRange: '₹35,000-55,000/ha', regions: ['Rajasthan', 'MP', 'UP', 'Haryana', 'Punjab', 'Gujarat', 'WB'], soilTypes: ['Alluvial', 'Loamy', 'Sandy Loam'], description: 'Major oilseed crop with rising edible oil demand.' },
  { name: 'Barley (RD-2849)', season: 'Rabi', waterNeed: 'Low', growthDays: '120-140', expectedYield: '30-40 q/ha', profitRange: '₹25,000-40,000/ha', regions: ['Rajasthan', 'UP', 'MP', 'Haryana', 'Punjab', 'Bihar'], soilTypes: ['Alluvial', 'Sandy Loam', 'Loamy'], description: 'Hardy grain for animal feed and malt industry.' },
  { name: 'Lentil / Masoor (L-4076)', season: 'Rabi', waterNeed: 'Low', growthDays: '100-120', expectedYield: '10-15 q/ha', profitRange: '₹35,000-50,000/ha', regions: ['MP', 'UP', 'Bihar', 'WB', 'Rajasthan'], soilTypes: ['Alluvial', 'Loamy', 'Clay'], description: 'High-protein pulse with strong domestic demand.' },
  { name: 'Pea (Arkel)', season: 'Rabi', waterNeed: 'Medium', growthDays: '60-90', expectedYield: '80-120 q/ha', profitRange: '₹60,000-1,20,000/ha', regions: ['UP', 'MP', 'Bihar', 'Haryana', 'Punjab', 'WB'], soilTypes: ['Alluvial', 'Loamy', 'Sandy Loam'], description: 'Short-duration vegetable with premium winter prices.' },
  { name: 'Jute (JRO-524)', season: 'Kharif', waterNeed: 'High', growthDays: '120-150', expectedYield: '25-35 q/ha', profitRange: '₹30,000-50,000/ha', regions: ['WB', 'Bihar', 'Odisha', 'Assam'], soilTypes: ['Alluvial', 'Loamy', 'Clay'], description: 'Natural fibre crop with eco-packaging demand.' },

  // ===== Black/Clay Soil Crops =====
  { name: 'Cotton (Bt Cotton)', season: 'Kharif', waterNeed: 'Medium', growthDays: '150-180', expectedYield: '20-25 q/ha', profitRange: '₹50,000-80,000/ha', regions: ['Gujarat', 'Maharashtra', 'AP', 'Telangana', 'MP', 'Rajasthan'], soilTypes: ['Black', 'Clay', 'Loamy'], description: 'Major cash crop with strong textile industry demand.' },
  { name: 'Soybean (JS-9560)', season: 'Kharif', waterNeed: 'Medium', growthDays: '90-120', expectedYield: '15-25 q/ha', profitRange: '₹35,000-55,000/ha', regions: ['MP', 'Maharashtra', 'Rajasthan', 'Karnataka'], soilTypes: ['Black', 'Clay', 'Loamy'], description: 'Protein-rich oilseed with growing processing demand.' },
  { name: 'Chickpea (Pusa 372)', season: 'Rabi', waterNeed: 'Low', growthDays: '100-120', expectedYield: '15-20 q/ha', profitRange: '₹45,000-65,000/ha', regions: ['MP', 'Rajasthan', 'Maharashtra', 'UP', 'Karnataka'], soilTypes: ['Black', 'Clay', 'Loamy', 'Alluvial'], description: 'Nitrogen-fixing pulse with premium MSP.' },
  { name: 'Pigeon Pea / Tur (ICPL 87119)', season: 'Kharif', waterNeed: 'Low', growthDays: '150-180', expectedYield: '12-18 q/ha', profitRange: '₹40,000-60,000/ha', regions: ['Maharashtra', 'Karnataka', 'MP', 'UP', 'Gujarat', 'AP'], soilTypes: ['Black', 'Clay', 'Red'], description: 'Important pulse crop with high protein content.' },
  { name: 'Jowar / Sorghum (CSV-23)', season: 'Kharif', waterNeed: 'Low', growthDays: '100-120', expectedYield: '20-30 q/ha', profitRange: '₹25,000-40,000/ha', regions: ['Maharashtra', 'Karnataka', 'AP', 'Telangana', 'Rajasthan'], soilTypes: ['Black', 'Red', 'Sandy Loam'], description: 'Drought-tolerant millet for dry regions.' },
  { name: 'Safflower (Bhima)', season: 'Rabi', waterNeed: 'Low', growthDays: '120-150', expectedYield: '10-15 q/ha', profitRange: '₹30,000-50,000/ha', regions: ['Maharashtra', 'Karnataka', 'AP', 'MP'], soilTypes: ['Black', 'Clay'], description: 'Oilseed thriving in dry black soil zones.' },
  { name: 'Linseed / Flax (LC-2063)', season: 'Rabi', waterNeed: 'Low', growthDays: '120-140', expectedYield: '8-12 q/ha', profitRange: '₹25,000-40,000/ha', regions: ['MP', 'Maharashtra', 'UP', 'Bihar', 'Rajasthan'], soilTypes: ['Black', 'Clay', 'Alluvial'], description: 'Dual-purpose crop for oil and fibre.' },

  // ===== Red Soil Crops =====
  { name: 'Groundnut (TAG-24)', season: 'Kharif', waterNeed: 'Medium', growthDays: '100-130', expectedYield: '20-30 q/ha', profitRange: '₹50,000-75,000/ha', regions: ['Gujarat', 'AP', 'TN', 'Karnataka', 'Rajasthan'], soilTypes: ['Red', 'Sandy Loam', 'Loamy'], description: 'Major oilseed with consistent oil industry demand.' },
  { name: 'Ragi / Finger Millet (GPU-28)', season: 'Kharif', waterNeed: 'Low', growthDays: '100-130', expectedYield: '20-30 q/ha', profitRange: '₹25,000-40,000/ha', regions: ['Karnataka', 'TN', 'AP', 'Maharashtra', 'Odisha'], soilTypes: ['Red', 'Sandy Loam', 'Laterite'], description: 'Nutritious millet gaining health-food market traction.' },
  { name: 'Tomato (Arka Rakshak)', season: 'Year-round', waterNeed: 'Medium', growthDays: '60-90', expectedYield: '400-600 q/ha', profitRange: '₹1,00,000-3,00,000/ha', regions: ['Karnataka', 'AP', 'TN', 'Maharashtra', 'MP', 'Gujarat'], soilTypes: ['Red', 'Loamy', 'Sandy Loam'], description: 'High-value vegetable, price volatile but profitable.' },
  { name: 'Sunflower (KBSH-44)', season: 'Rabi', waterNeed: 'Medium', growthDays: '90-110', expectedYield: '12-18 q/ha', profitRange: '₹30,000-50,000/ha', regions: ['Karnataka', 'AP', 'Maharashtra', 'TN'], soilTypes: ['Red', 'Black', 'Loamy'], description: 'Oilseed crop with growing domestic oil demand.' },
  { name: 'Mango (Alphonso)', season: 'Year-round', waterNeed: 'Medium', growthDays: 'Perennial (5-6 yr)', expectedYield: '80-100 q/ha', profitRange: '₹2,00,000-5,00,000/ha', regions: ['Maharashtra', 'AP', 'Karnataka', 'TN', 'Gujarat', 'UP', 'Bihar'], soilTypes: ['Red', 'Loamy', 'Alluvial', 'Laterite'], description: 'King of fruits with premium export and domestic value.' },
  { name: 'Tapioca / Cassava (H-165)', season: 'Kharif', waterNeed: 'Low', growthDays: '240-300', expectedYield: '250-400 q/ha', profitRange: '₹60,000-1,00,000/ha', regions: ['Kerala', 'TN', 'AP', 'Karnataka', 'Odisha'], soilTypes: ['Red', 'Laterite', 'Sandy Loam'], description: 'Starch crop with industrial and food processing demand.' },
  { name: 'Brinjal / Eggplant (Pusa Purple Long)', season: 'Year-round', waterNeed: 'Medium', growthDays: '60-80', expectedYield: '300-500 q/ha', profitRange: '₹80,000-1,50,000/ha', regions: ['WB', 'Bihar', 'Odisha', 'AP', 'Karnataka', 'Maharashtra', 'Gujarat'], soilTypes: ['Red', 'Loamy', 'Alluvial'], description: 'Popular vegetable with year-round demand.' },

  // ===== Sandy Soil Crops =====
  { name: 'Pearl Millet / Bajra (HHB-67)', season: 'Kharif', waterNeed: 'Low', growthDays: '70-90', expectedYield: '15-25 q/ha', profitRange: '₹20,000-35,000/ha', regions: ['Rajasthan', 'Gujarat', 'Haryana', 'UP', 'Maharashtra'], soilTypes: ['Sandy', 'Sandy Loam', 'Alluvial'], description: 'Extremely drought-tolerant grain for arid regions.' },
  { name: 'Moth Bean (RMO-40)', season: 'Kharif', waterNeed: 'Low', growthDays: '60-75', expectedYield: '5-8 q/ha', profitRange: '₹15,000-25,000/ha', regions: ['Rajasthan', 'Gujarat', 'MP'], soilTypes: ['Sandy', 'Sandy Loam'], description: 'Hardy pulse suited to extreme arid conditions.' },
  { name: 'Cluster Bean / Guar (RGC-1066)', season: 'Kharif', waterNeed: 'Low', growthDays: '90-120', expectedYield: '10-15 q/ha', profitRange: '₹25,000-50,000/ha', regions: ['Rajasthan', 'Gujarat', 'Haryana'], soilTypes: ['Sandy', 'Sandy Loam', 'Alluvial'], description: 'Industrial demand for guar gum drives prices.' },
  { name: 'Cumin (GC-4)', season: 'Rabi', waterNeed: 'Low', growthDays: '100-120', expectedYield: '5-8 q/ha', profitRange: '₹60,000-1,20,000/ha', regions: ['Rajasthan', 'Gujarat'], soilTypes: ['Sandy', 'Sandy Loam'], description: 'High-value spice with strong export market.' },
  { name: 'Date Palm (Barhee)', season: 'Year-round', waterNeed: 'Low', growthDays: 'Perennial (4-5 yr)', expectedYield: '60-100 q/ha', profitRange: '₹1,00,000-2,50,000/ha', regions: ['Rajasthan', 'Gujarat', 'Punjab', 'Haryana'], soilTypes: ['Sandy', 'Sandy Loam'], description: 'Arid zone fruit with growing commercial demand.' },
  { name: 'Fennel / Saunf (RF-125)', season: 'Rabi', waterNeed: 'Low', growthDays: '130-160', expectedYield: '8-12 q/ha', profitRange: '₹50,000-1,00,000/ha', regions: ['Rajasthan', 'Gujarat', 'MP'], soilTypes: ['Sandy', 'Sandy Loam', 'Loamy'], description: 'Premium spice seed with medicinal value.' },
  { name: 'Watermelon (Sugar Baby)', season: 'Zaid', waterNeed: 'Medium', growthDays: '70-90', expectedYield: '300-500 q/ha', profitRange: '₹60,000-1,50,000/ha', regions: ['Rajasthan', 'UP', 'Karnataka', 'AP', 'Gujarat', 'Maharashtra'], soilTypes: ['Sandy', 'Sandy Loam', 'Loamy'], description: 'Summer fruit with high returns in short duration.' },
  { name: 'Muskmelon (Pusa Sharbati)', season: 'Zaid', waterNeed: 'Medium', growthDays: '60-80', expectedYield: '150-250 q/ha', profitRange: '₹50,000-1,20,000/ha', regions: ['Rajasthan', 'UP', 'Punjab', 'Haryana', 'Gujarat'], soilTypes: ['Sandy', 'Sandy Loam', 'Loamy'], description: 'Short-season summer fruit with premium pricing.' },

  // ===== Laterite Soil Crops =====
  { name: 'Cashew (BPP-8)', season: 'Year-round', waterNeed: 'Low', growthDays: 'Perennial (3-5 yr)', expectedYield: '10-15 q/ha', profitRange: '₹1,00,000-2,00,000/ha', regions: ['Kerala', 'Karnataka', 'Goa', 'Maharashtra', 'Odisha'], soilTypes: ['Laterite', 'Red', 'Sandy Loam'], description: 'Perennial plantation with high export value.' },
  { name: 'Rubber (RRII 105)', season: 'Year-round', waterNeed: 'High', growthDays: 'Perennial (6-7 yr)', expectedYield: '15-20 q/ha', profitRange: '₹80,000-1,50,000/ha', regions: ['Kerala', 'TN', 'Karnataka', 'Tripura'], soilTypes: ['Laterite', 'Red'], description: 'Plantation crop with industrial rubber demand.' },
  { name: 'Coconut (WCT)', season: 'Year-round', waterNeed: 'Medium', growthDays: 'Perennial (5-6 yr)', expectedYield: '80-120 nuts/tree', profitRange: '₹60,000-1,20,000/ha', regions: ['Kerala', 'TN', 'Karnataka', 'AP', 'Goa'], soilTypes: ['Laterite', 'Sandy', 'Red', 'Loamy'], description: 'Multi-purpose plantation with copra and coir value.' },
  { name: 'Pepper (Panniyur-1)', season: 'Year-round', waterNeed: 'High', growthDays: 'Perennial (3-4 yr)', expectedYield: '3-5 q/ha', profitRange: '₹1,50,000-3,00,000/ha', regions: ['Kerala', 'Karnataka', 'TN'], soilTypes: ['Laterite', 'Red'], description: 'King of spices with premium export pricing.' },
  { name: 'Arecanut / Betel Nut (Mangala)', season: 'Year-round', waterNeed: 'High', growthDays: 'Perennial (5-7 yr)', expectedYield: '15-25 q/ha', profitRange: '₹1,50,000-3,00,000/ha', regions: ['Karnataka', 'Kerala', 'TN', 'AP', 'WB', 'Assam'], soilTypes: ['Laterite', 'Red', 'Loamy'], description: 'Plantation crop with strong pan-masala industry demand.' },
  { name: 'Tea (TV-1)', season: 'Year-round', waterNeed: 'High', growthDays: 'Perennial (3-4 yr)', expectedYield: '15-20 q/ha', profitRange: '₹1,00,000-2,00,000/ha', regions: ['Assam', 'WB', 'TN', 'Kerala', 'Karnataka', 'Tripura'], soilTypes: ['Laterite', 'Red', 'Loamy'], description: 'Beverage plantation with global export market.' },
  { name: 'Coffee (Selection-795)', season: 'Year-round', waterNeed: 'Medium', growthDays: 'Perennial (3-4 yr)', expectedYield: '8-12 q/ha', profitRange: '₹1,50,000-3,00,000/ha', regions: ['Karnataka', 'Kerala', 'TN'], soilTypes: ['Laterite', 'Red'], description: 'Premium beverage crop with specialty market potential.' },

  // ===== Loamy Soil Crops =====
  { name: 'Onion (Agrifound Dark Red)', season: 'Rabi', waterNeed: 'Medium', growthDays: '90-120', expectedYield: '200-300 q/ha', profitRange: '₹80,000-2,00,000/ha', regions: ['Maharashtra', 'Karnataka', 'MP', 'Gujarat', 'Rajasthan', 'Bihar'], soilTypes: ['Loamy', 'Alluvial', 'Red'], description: 'Essential vegetable with high demand, price volatile.' },
  { name: 'Chilli (Teja S-17)', season: 'Kharif', waterNeed: 'Medium', growthDays: '120-150', expectedYield: '15-25 q/ha (dry)', profitRange: '₹1,00,000-2,00,000/ha', regions: ['AP', 'Telangana', 'Karnataka', 'MP', 'Rajasthan'], soilTypes: ['Loamy', 'Black', 'Red'], description: 'Spice crop with strong domestic and export demand.' },
  { name: 'Turmeric (Erode Local)', season: 'Kharif', waterNeed: 'Medium', growthDays: '240-270', expectedYield: '50-80 q/ha (fresh)', profitRange: '₹1,50,000-3,00,000/ha', regions: ['AP', 'Telangana', 'TN', 'Maharashtra', 'Odisha'], soilTypes: ['Loamy', 'Red', 'Alluvial'], description: 'High-value spice with medicinal and cosmetic uses.' },
  { name: 'Banana (Grand Naine)', season: 'Year-round', waterNeed: 'High', growthDays: '300-365', expectedYield: '500-700 q/ha', profitRange: '₹2,00,000-4,00,000/ha', regions: ['TN', 'Maharashtra', 'Gujarat', 'AP', 'Karnataka', 'Bihar'], soilTypes: ['Loamy', 'Alluvial', 'Clay'], description: 'High-value fruit with consistent domestic demand.' },
  { name: 'Ginger (Varada)', season: 'Kharif', waterNeed: 'High', growthDays: '210-240', expectedYield: '150-250 q/ha (fresh)', profitRange: '₹2,00,000-4,00,000/ha', regions: ['Kerala', 'Karnataka', 'AP', 'Odisha', 'WB', 'Assam'], soilTypes: ['Loamy', 'Red', 'Laterite'], description: 'High-value spice with medicinal and culinary demand.' },
  { name: 'Garlic (G-282)', season: 'Rabi', waterNeed: 'Medium', growthDays: '120-150', expectedYield: '80-120 q/ha', profitRange: '₹80,000-2,00,000/ha', regions: ['MP', 'Gujarat', 'Rajasthan', 'UP', 'Maharashtra'], soilTypes: ['Loamy', 'Alluvial', 'Sandy Loam'], description: 'High-demand condiment with cold-storage potential.' },
  { name: 'Coriander (RCr-436)', season: 'Rabi', waterNeed: 'Low', growthDays: '90-120', expectedYield: '8-12 q/ha', profitRange: '₹40,000-80,000/ha', regions: ['Rajasthan', 'MP', 'Gujarat', 'AP', 'TN'], soilTypes: ['Loamy', 'Sandy Loam', 'Alluvial'], description: 'Essential spice seed with consistent kitchen demand.' },
  { name: 'Cabbage (Golden Acre)', season: 'Rabi', waterNeed: 'Medium', growthDays: '60-90', expectedYield: '200-350 q/ha', profitRange: '₹60,000-1,20,000/ha', regions: ['WB', 'Bihar', 'UP', 'MP', 'Odisha', 'Karnataka', 'Maharashtra'], soilTypes: ['Loamy', 'Alluvial', 'Clay'], description: 'Cool-season vegetable with steady market demand.' },
  { name: 'Cauliflower (Pusa Snowball)', season: 'Rabi', waterNeed: 'Medium', growthDays: '60-90', expectedYield: '150-250 q/ha', profitRange: '₹60,000-1,50,000/ha', regions: ['WB', 'Bihar', 'UP', 'Haryana', 'Punjab', 'MP'], soilTypes: ['Loamy', 'Alluvial', 'Clay'], description: 'Premium winter vegetable with high returns.' },
  { name: 'Okra / Bhindi (Pusa A-4)', season: 'Kharif', waterNeed: 'Medium', growthDays: '45-65', expectedYield: '80-120 q/ha', profitRange: '₹50,000-1,00,000/ha', regions: ['UP', 'Bihar', 'WB', 'AP', 'Gujarat', 'Maharashtra', 'MP'], soilTypes: ['Loamy', 'Alluvial', 'Sandy Loam'], description: 'Fast-growing summer vegetable with daily market sales.' },
  { name: 'Carrot (Pusa Rudhira)', season: 'Rabi', waterNeed: 'Medium', growthDays: '70-90', expectedYield: '200-300 q/ha', profitRange: '₹60,000-1,20,000/ha', regions: ['Haryana', 'Punjab', 'UP', 'Karnataka', 'TN', 'AP'], soilTypes: ['Loamy', 'Sandy Loam', 'Alluvial'], description: 'Root vegetable popular fresh and in juice market.' },

  // ===== Northeast & Hill Region Crops =====
  { name: 'Large Cardamom (Ramsey)', season: 'Year-round', waterNeed: 'High', growthDays: 'Perennial (3-4 yr)', expectedYield: '1-3 q/ha', profitRange: '₹2,00,000-5,00,000/ha', regions: ['Sikkim', 'WB', 'Assam'], soilTypes: ['Loamy', 'Red', 'Laterite'], description: 'Ultra-premium spice of northeast hills.' },
  { name: 'Pineapple (Kew)', season: 'Year-round', waterNeed: 'Medium', growthDays: '18-24 months', expectedYield: '400-600 q/ha', profitRange: '₹1,50,000-3,00,000/ha', regions: ['Assam', 'WB', 'Tripura', 'Kerala', 'Karnataka'], soilTypes: ['Laterite', 'Red', 'Sandy Loam'], description: 'Tropical fruit with juice and canning industry demand.' },
  { name: 'Bamboo (Bambusa balcooa)', season: 'Year-round', waterNeed: 'Medium', growthDays: 'Perennial (3-4 yr)', expectedYield: '50-80 tonnes/ha', profitRange: '₹50,000-1,50,000/ha', regions: ['Assam', 'Tripura', 'WB', 'Odisha', 'MP', 'Maharashtra'], soilTypes: ['Loamy', 'Red', 'Alluvial', 'Laterite'], description: 'Multi-use timber grass with construction and paper demand.' },

  // ===== Zaid / Summer Short-Duration Crops =====
  { name: 'Cucumber (Pusa Uday)', season: 'Zaid', waterNeed: 'Medium', growthDays: '45-60', expectedYield: '150-250 q/ha', profitRange: '₹50,000-1,00,000/ha', regions: ['UP', 'Bihar', 'Punjab', 'Haryana', 'Rajasthan', 'MP', 'Gujarat', 'Maharashtra'], soilTypes: ['Loamy', 'Sandy Loam', 'Alluvial'], description: 'Quick summer vegetable with salad and juice demand.' },
  { name: 'Bottle Gourd / Lauki (Pusa Naveen)', season: 'Zaid', waterNeed: 'Medium', growthDays: '55-75', expectedYield: '200-350 q/ha', profitRange: '₹40,000-80,000/ha', regions: ['UP', 'Bihar', 'Rajasthan', 'Punjab', 'Haryana', 'MP', 'Gujarat'], soilTypes: ['Loamy', 'Alluvial', 'Sandy Loam'], description: 'Popular gourd with steady household demand.' },
  { name: 'Bitter Gourd / Karela (Pusa Do Mausami)', season: 'Zaid', waterNeed: 'Medium', growthDays: '55-70', expectedYield: '100-150 q/ha', profitRange: '₹60,000-1,20,000/ha', regions: ['UP', 'Bihar', 'WB', 'AP', 'Karnataka', 'MP'], soilTypes: ['Loamy', 'Red', 'Alluvial'], description: 'Medicinal vegetable valued for diabetes management.' },
  { name: 'Sesame / Til (GT-10)', season: 'Kharif', waterNeed: 'Low', growthDays: '80-95', expectedYield: '4-7 q/ha', profitRange: '₹30,000-60,000/ha', regions: ['Rajasthan', 'Gujarat', 'MP', 'UP', 'TN', 'WB'], soilTypes: ['Sandy Loam', 'Loamy', 'Red'], description: 'Oilseed with rising demand in health-food and til oil market.' },
];

// Helper to get region abbreviation mapping
const regionAliases: Record<string, string[]> = {
  'Punjab': ['Punjab', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali', 'Pathankot'],
  'Haryana': ['Haryana', 'Karnal', 'Hisar', 'Rohtak', 'Panipat', 'Ambala', 'Kurukshetra', 'Faridabad', 'Gurugram', 'Sirsa'],
  'UP': ['Uttar Pradesh', 'UP', 'Lucknow', 'Agra', 'Varanasi', 'Kanpur', 'Allahabad', 'Prayagraj', 'Meerut', 'Bareilly', 'Gorakhpur', 'Mathura', 'Aligarh', 'Moradabad', 'Jhansi'],
  'MP': ['Madhya Pradesh', 'MP', 'Bhopal', 'Indore', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Rewa', 'Satna', 'Dewas'],
  'Rajasthan': ['Rajasthan', 'Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Bikaner', 'Ajmer', 'Alwar', 'Sikar', 'Bharatpur', 'Jaisalmer', 'Barmer', 'Chittorgarh'],
  'Gujarat': ['Gujarat', 'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Junagadh', 'Bhavnagar', 'Gandhinagar', 'Anand', 'Mehsana', 'Kutch', 'Morbi'],
  'Maharashtra': ['Maharashtra', 'Pune', 'Nagpur', 'Nashik', 'Aurangabad', 'Kolhapur', 'Mumbai', 'Solapur', 'Sangli', 'Satara', 'Ahmednagar', 'Jalgaon', 'Amravati', 'Latur', 'Osmanabad'],
  'Karnataka': ['Karnataka', 'Bangalore', 'Bengaluru', 'Mysore', 'Mysuru', 'Hubli', 'Dharwad', 'Belgaum', 'Belagavi', 'Shimoga', 'Shivamogga', 'Davangere', 'Hassan', 'Mandya', 'Tumkur', 'Chitradurga', 'Chikmagalur'],
  'AP': ['Andhra Pradesh', 'AP', 'Vijayawada', 'Visakhapatnam', 'Guntur', 'Tirupati', 'Kurnool', 'Nellore', 'Rajahmundry', 'Kakinada', 'Anantapur', 'Kadapa', 'Ongole', 'Eluru'],
  'Telangana': ['Telangana', 'Hyderabad', 'Warangal', 'Karimnagar', 'Nizamabad', 'Khammam', 'Nalgonda', 'Mahbubnagar', 'Adilabad', 'Medak', 'Rangareddy'],
  'TN': ['Tamil Nadu', 'TN', 'Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Trichy', 'Tiruchirappalli', 'Erode', 'Tirunelveli', 'Thanjavur', 'Dindigul', 'Vellore', 'Kanchipuram', 'Nilgiris'],
  'Kerala': ['Kerala', 'Kochi', 'Cochin', 'Thiruvananthapuram', 'Trivandrum', 'Kozhikode', 'Calicut', 'Thrissur', 'Kannur', 'Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Alappuzha'],
  'WB': ['West Bengal', 'WB', 'Kolkata', 'Howrah', 'Durgapur', 'Bardhaman', 'Siliguri', 'Malda', 'Murshidabad', 'Nadia', 'Hooghly', 'Medinipur'],
  'Bihar': ['Bihar', 'Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Darbhanga', 'Purnia', 'Begusarai', 'Munger', 'Nalanda', 'Vaishali'],
  'Odisha': ['Odisha', 'Orissa', 'Bhubaneswar', 'Cuttack', 'Berhampur', 'Sambalpur', 'Rourkela', 'Balasore', 'Puri', 'Koraput'],
  'Goa': ['Goa', 'Panaji', 'Margao', 'Vasco'],
  'Tripura': ['Tripura', 'Agartala'],
  'Assam': ['Assam', 'Guwahati', 'Jorhat', 'Dibrugarh', 'Silchar', 'Nagaon', 'Tezpur', 'Tinsukia'],
  'Sikkim': ['Sikkim', 'Gangtok'],
  'Jharkhand': ['Jharkhand', 'Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Hazaribagh'],
  'Chhattisgarh': ['Chhattisgarh', 'Raipur', 'Bilaspur', 'Durg', 'Korba', 'Jagdalpur'],
  'Uttarakhand': ['Uttarakhand', 'Dehradun', 'Haridwar', 'Nainital', 'Haldwani', 'Rishikesh'],
  'HP': ['Himachal Pradesh', 'HP', 'Shimla', 'Manali', 'Dharamshala', 'Kullu', 'Kangra', 'Mandi'],
  'JK': ['Jammu', 'Kashmir', 'J&K', 'JK', 'Srinagar', 'Anantnag', 'Baramulla', 'Jammu and Kashmir'],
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
