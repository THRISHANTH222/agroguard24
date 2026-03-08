import { motion } from 'framer-motion';
import { mockMarketData } from '@/data/mockData';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function MarketIntel() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">Market Intelligence</h1>
        <p className="text-sm text-muted-foreground mt-1">Real-time crop prices, demand signals, and optimal sell windows</p>
      </div>

      <div className="rounded-xl border border-border gradient-card shadow-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="text-left px-5 py-3 text-xs font-display font-semibold text-muted-foreground uppercase tracking-wider">Crop</th>
              <th className="text-right px-5 py-3 text-xs font-display font-semibold text-muted-foreground uppercase tracking-wider">Price (₹/quintal)</th>
              <th className="text-right px-5 py-3 text-xs font-display font-semibold text-muted-foreground uppercase tracking-wider">Change</th>
              <th className="text-center px-5 py-3 text-xs font-display font-semibold text-muted-foreground uppercase tracking-wider">Demand</th>
              <th className="text-center px-5 py-3 text-xs font-display font-semibold text-muted-foreground uppercase tracking-wider">Forecast</th>
              <th className="text-right px-5 py-3 text-xs font-display font-semibold text-muted-foreground uppercase tracking-wider">Best Sell Window</th>
            </tr>
          </thead>
          <tbody>
            {mockMarketData.map((item, i) => (
              <motion.tr
                key={item.crop}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.08 }}
                className="border-b border-border last:border-0 hover:bg-accent/30 transition-colors"
              >
                <td className="px-5 py-4 font-display font-semibold text-foreground">{item.crop}</td>
                <td className="px-5 py-4 text-right font-display font-bold text-foreground">₹{item.currentPrice.toLocaleString()}</td>
                <td className="px-5 py-4 text-right">
                  <span className={`inline-flex items-center gap-1 text-sm font-medium ${
                    item.priceChange > 0 ? 'text-success' : item.priceChange < 0 ? 'text-destructive' : 'text-muted-foreground'
                  }`}>
                    {item.priceChange > 0 ? <TrendingUp className="w-3.5 h-3.5" /> :
                     item.priceChange < 0 ? <TrendingDown className="w-3.5 h-3.5" /> :
                     <Minus className="w-3.5 h-3.5" />}
                    {item.priceChange > 0 ? '+' : ''}{item.priceChange}%
                  </span>
                </td>
                <td className="px-5 py-4 text-center">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    item.demand === 'High' ? 'bg-success/15 text-success' :
                    item.demand === 'Medium' ? 'bg-warning/15 text-warning' :
                    'bg-muted text-muted-foreground'
                  }`}>{item.demand}</span>
                </td>
                <td className="px-5 py-4 text-center">
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    item.forecast === 'Rising' ? 'bg-success/15 text-success' :
                    item.forecast === 'Falling' ? 'bg-destructive/15 text-destructive' :
                    'bg-muted text-muted-foreground'
                  }`}>{item.forecast}</span>
                </td>
                <td className="px-5 py-4 text-right text-sm text-muted-foreground">{item.bestSellWindow}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
