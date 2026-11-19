import { create } from 'zustand';
import { calculateMortgage, calculateInvestmentMetrics } from '../../../shared/src/lib/mortgage-engine';
import type { MortgageInput, MortgageResult, InvestmentAssumptions, InvestmentResult } from '../../../shared/src/lib/mortgage-engine';
import { useProjectStore } from '../../../shared/src/lib/useProjectStore';
import { api } from '../../../shared/src/lib/apiClient';

interface SimulatorState {
  propertyId?: string;
  mortgageInput: MortgageInput;
  investmentAssumptions: InvestmentAssumptions;
  mortgageResult: MortgageResult;
  investmentResult: InvestmentResult;
  setPropertyId: (id: string) => void;
  setMortgageInput: (input: Partial<MortgageInput>) => void;
  setInvestmentAssumptions: (assumptions: Partial<InvestmentAssumptions>) => void;
  hydrateState: (data: any) => void;
}

let saveTimeout: NodeJS.Timeout | null = null;
const debouncedSync = (state: SimulatorState) => {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(async () => {
    const projectId = useProjectStore.getState().activeProjectId;
    if (!projectId) return;

    try {
      const payload = {
        propertyPrice: state.mortgageInput.propertyPrice,
        downPayment: state.mortgageInput.downPayment,
        loanTermYears: state.mortgageInput.years,
        interestRate: state.mortgageInput.annualInterestRate,
        region: state.mortgageInput.region,
        monthlyExpenses: state.investmentAssumptions.monthlyRent * (state.investmentAssumptions.operatingExpensesPercent / 100),
        expectedRent: state.investmentAssumptions.monthlyRent
      };
      await api.updateProjectMortgage(projectId, payload);
    } catch (e) {
      console.error('Failed to sync mortgage scenario', e);
    }
  }, 500);
};

const defaultMortgageInput: MortgageInput = {
  propertyPrice: 300000,
  downPayment: 60000,
  years: 30,
  annualInterestRate: 3.5,
  region: 'madrid',
};

const defaultInvestmentAssumptions: InvestmentAssumptions = {
  monthlyRent: 1500,
  operatingExpensesPercent: 15,
  vacancyRatePercent: 5,
  annualAppreciationRate: 3,
  discountRate: 5,
  holdingPeriodYears: 10,
};

const initialMortgageResult = calculateMortgage(defaultMortgageInput);
const initialInvestmentResult = calculateInvestmentMetrics(
  initialMortgageResult,
  defaultMortgageInput.propertyPrice,
  defaultMortgageInput.downPayment,
  defaultInvestmentAssumptions
);

export const useSimulatorStore = create<SimulatorState>((set) => ({
  mortgageInput: defaultMortgageInput,
  investmentAssumptions: defaultInvestmentAssumptions,
  mortgageResult: initialMortgageResult,
  investmentResult: initialInvestmentResult,

  setPropertyId: (id) => set({ propertyId: id }),

  setMortgageInput: (input) => set((state) => {
    const updatedInput = { ...state.mortgageInput, ...input };
    // Ensure downPayment never exceeds propertyPrice
    if (updatedInput.downPayment > updatedInput.propertyPrice) {
      updatedInput.downPayment = updatedInput.propertyPrice;
    }
    const newMortgageResult = calculateMortgage(updatedInput);
    const newInvestmentResult = calculateInvestmentMetrics(
      newMortgageResult,
      updatedInput.propertyPrice,
      updatedInput.downPayment,
      state.investmentAssumptions
    );
    // Trigger sync back to canvas if propertyId exists
    if (state.propertyId) {
      window.dispatchEvent(new CustomEvent('sync-mortgage-est', {
        detail: {
          propertyId: state.propertyId,
          monthlyPayment: newMortgageResult.monthlyPayment
        }
      }));
    }

    const newState = {
      mortgageInput: updatedInput,
      mortgageResult: newMortgageResult,
      investmentResult: newInvestmentResult
    };
    debouncedSync({ ...state, ...newState });
    return newState;
  }),

  setInvestmentAssumptions: (assumptions) => set((state) => {
    const updatedAssumptions = { ...state.investmentAssumptions, ...assumptions };
    const newInvestmentResult = calculateInvestmentMetrics(
      state.mortgageResult,
      state.mortgageInput.propertyPrice,
      state.mortgageInput.downPayment,
      updatedAssumptions
    );
    const newState = {
      investmentAssumptions: updatedAssumptions,
      investmentResult: newInvestmentResult
    };
    debouncedSync({ ...state, ...newState });
    return newState;
  }),

  hydrateState: (data) => {
    if (!data || !data.mortgageScenario) return;
    const s = data.mortgageScenario;
    set((state) => {
      const updatedInput = {
        propertyPrice: s.propertyPrice || state.mortgageInput.propertyPrice,
        downPayment: s.downPayment || state.mortgageInput.downPayment,
        years: s.loanTermYears || state.mortgageInput.years,
        annualInterestRate: s.interestRate || state.mortgageInput.annualInterestRate,
        region: s.region || state.mortgageInput.region
      };
      const updatedAssumptions = {
        ...state.investmentAssumptions,
        monthlyRent: s.expectedRent || state.investmentAssumptions.monthlyRent
      };
      const newMortgageResult = calculateMortgage(updatedInput);
      const newInvestmentResult = calculateInvestmentMetrics(
        newMortgageResult,
        updatedInput.propertyPrice,
        updatedInput.downPayment,
        updatedAssumptions
      );
      return {
        mortgageInput: updatedInput,
        investmentAssumptions: updatedAssumptions,
        mortgageResult: newMortgageResult,
        investmentResult: newInvestmentResult
      };
    });
  }
}));
if (typeof window !== 'undefined') { window.addEventListener('proptech-hydrate-project', (e: Event) => { const customEvent = e as CustomEvent<any>; useSimulatorStore.getState().hydrateState(customEvent.detail); }); }
