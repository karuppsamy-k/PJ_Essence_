import { useState, useEffect } from 'react';
import { pricingService } from '../services/pricingService';

/**
 * React hook providing reactive access to centralized pricing & offer rules.
 * Automatically re-renders when Admin modifies prices or offers.
 */
export function usePricingRules(rulesOverride = null) {
  const [rules, setRules] = useState(() => rulesOverride || pricingService.getPricingRules());

  useEffect(() => {
    if (rulesOverride) {
      setRules(rulesOverride);
      return undefined;
    }
    setRules(pricingService.getPricingRules());
    return pricingService.subscribe((updated) => {
      setRules(updated);
    });
  }, [rulesOverride]);

  return rules;
}
