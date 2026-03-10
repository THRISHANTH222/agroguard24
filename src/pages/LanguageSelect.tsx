import { useState } from 'react';
import { motion } from 'framer-motion';
import { Leaf, Check } from 'lucide-react';
import { LANGUAGES, Language, useLanguage } from '@/contexts/LanguageContext';

export default function LanguageSelect() {
  const { setLanguage } = useLanguage();
  const [selected, setSelected] = useState<Language>('en');

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl gradient-earth flex items-center justify-center shadow-glow-primary mx-auto mb-4">
            <Leaf className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-display font-bold text-foreground">AgroGuard</h1>
          <p className="text-muted-foreground mt-2 text-lg">Select your preferred language</p>
          <p className="text-muted-foreground text-sm">अपनी भाषा चुनें · మీ భాషను ఎంచుకోండి</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          {LANGUAGES.map((lang) => (
            <motion.button
              key={lang.code}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelected(lang.code)}
              className={`relative p-4 rounded-xl border-2 text-left transition-colors ${
                selected === lang.code
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-card hover:border-primary/40'
              }`}
            >
              {selected === lang.code && (
                <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
              )}
              <p className="text-lg font-display font-bold text-foreground">{lang.nativeName}</p>
              <p className="text-sm text-muted-foreground">{lang.name}</p>
            </motion.button>
          ))}
        </div>

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => setLanguage(selected)}
          className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-display font-bold text-lg hover:bg-primary/90 shadow-glow-primary transition-colors"
        >
          Continue · जारी रखें
        </motion.button>
      </motion.div>
    </div>
  );
}
