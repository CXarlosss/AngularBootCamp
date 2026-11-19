import { create } from 'zustand';
import type { MortgageInput, MortgageResult, ExtraPaymentConfig, ClosingCostsConfig } from '../../../../shared/src/lib/mortgage-engine';
import { calculateMortgage } from '../../../../shared/src/lib/mortgage-engine';

interface MortgageState {
interface MortgageState {
  params: MortgageInput;
  result: MortgageResult;
  scenarioA: MortgageResult | null;
  setParams: (newParams: Partial<MortgageInput>) => void;
  setExpenses: (newExpenses: Partial<ClosingCostsConfig>) => void;
  addExtraPayment: (payment: ExtraPaymentConfig) => void;
  removeExtraPayment: (index: number) => void;
  saveScenarioA: () => void;
  clearScenarioA: () => void;
}

const DEFAULT_PARAMS: MortgageInput = {
  propertyPrice: 300000,
  downPayment: 60000,
  years: 30,
  annualInterestRate: 3.5,
  closingCosts: {
    itpPercentage: 8, // Assuming 8% as a default or override
    notaryFixed: 1000,
    registryFixed: 500,
    appraisalFixed: 300
  },
  extraPayments: []
};

export const useMortgageStore = create<MortgageState>((set) => ({
  params: DEFAULT_PARAMS,
  result: calculateMortgage(DEFAULT_PARAMS),
  scenarioA: null,

  setParams: (newParams) => 
    set((state) => {
      const updatedParams = { ...state.params, ...newParams };
      
      // Ensure downPayment never exceeds propertyPrice
      if (updatedParams.downPayment > updatedParams.propertyPrice) {
        updatedParams.downPayment = updatedParams.propertyPrice;
      }

      return {
        params: updatedParams,
        result: calculateMortgage(updatedParams)
      };
    }),

  setExpenses: (newExpenses) => 
    set((state) => {
      const updatedParams = { 
        ...state.params, 
        closingCosts: { ...state.params.closingCosts, ...newExpenses }
      };
      return {
        params: updatedParams,
        result: calculateMortgage(updatedParams)
      };
    }),

  addExtraPayment: (payment) =>
    set((state) => {
      const updatedParams = {
        ...state.params,
        extraPayments: [...(state.params.extraPayments || []), payment]
      };
      return {
        params: updatedParams,
        result: calculateMortgage(updatedParams)
      };
    }),

  removeExtraPayment: (index) =>
    set((state) => {
      const newExtras = [...(state.params.extraPayments || [])];
      newExtras.splice(index, 1);
      const updatedParams = {
        ...state.params,
        extraPayments: newExtras
      };
      return {
        params: updatedParams,
        result: calculateMortgage(updatedParams)
      };
    }),

  saveScenarioA: () => set((state) => ({ scenarioA: state.result })),
  clearScenarioA: () => set({ scenarioA: null })
}));
