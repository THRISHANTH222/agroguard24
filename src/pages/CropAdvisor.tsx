import { motion } from 'framer-motion';
import { mockCropRecommendations } from '@/data/mockData';
import { Droplets, TrendingUp, Calendar, Shield } from 'lucide-react';

export default function CropAdvisor() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Crop Recommendation Engine</h1>
        <p className="text-sm text-muted-foreground mt-1">
          AI-powered climate-resilient crop suggestions based on your soil, weather, and market data
        </p>
      </div>

      <div className="grid gap-4">
        {mockCropRecommendations.map((crop, i) => (
          <motion.div
            key={crop.name}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="rounded-xl border border-border gradient-card shadow-card p-6 hover:shadow-elevated transition-shadow"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-display font-bold text-lg text-foreground">{crop.name}</h3>
                  <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-primary/10">
                    <span className="text-sm font-bold text-primary">{crop.score}</span>
                    <span className="text-xs text-primary/70">/100</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{crop.reason}</p>

                <div className="flex flex-wrap gap-4 mt-4">
                  <div className="flex items-center gap-1.5 text-sm">
                    <Droplets className="w-4 h-4 text-info" />
                    <span className="text-muted-foreground">Water:</span>
                    <span className="font-medium text-foreground">{crop.waterNeed}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <TrendingUp className="w-4 h-4 text-success" />
                    <span className="text-muted-foreground">Demand:</span>
                    <span className="font-medium text-foreground">{crop.marketDemand}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <Calendar className="w-4 h-4 text-warning" />
                    <span className="text-muted-foreground">Growth:</span>
                    <span className="font-medium text-foreground">{crop.growthDays} days</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <Shield className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">Resilience:</span>
                    <span className="font-medium text-foreground">{crop.climateResilience}%</span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-2xl font-display font-bold text-success">{crop.profitEstimate}</p>
                <p className="text-xs text-muted-foreground">est. profit/ha</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
