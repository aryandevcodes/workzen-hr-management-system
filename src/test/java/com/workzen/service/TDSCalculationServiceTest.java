package com.workzen.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class TDSCalculationServiceTest {

    private final TDSCalculationService tdsService = new TDSCalculationService();

    @Test
    void returnsZeroWhenTaxableIncomeIsWithinExemptionLimit() {
        // Gross 4,50,000 - 50,000 (std ded) - 1,50,000 (80C) = 2,50,000 (0% slab)
        assertEquals(0.0, tdsService.calculateMonthlyTDS(450_000, 150_000));
    }

    @Test
    void calculatesTaxInFivePercentSlabWithCess() {
        // Gross 6,00,000 - 50,000 - 1,50,000 = 4,00,000 -> (1,50,000 * 5%) = 7,500 + 4% cess = 7,800 / 12 = 650.00
        assertEquals(650.00, tdsService.calculateMonthlyTDS(600_000, 150_000));
    }

    @Test
    void calculatesTaxAcrossTwentyAndThirtyPercentSlabs() {
        // Gross 14,00,000 - 50,000 - 1,50,000 = 12,00,000 taxable
        // Slab 2: 2.5L * 5% = 12,500 | Slab 3: 5L * 20% = 1,00,000 | Slab 4: 2L * 30% = 60,000
        // Total = 1,72,500 + 4% cess (6,900) = 1,79,400 / 12 = 14,950.00
        assertEquals(14_950.00, tdsService.calculateMonthlyTDS(1_400_000, 150_000));
    }

    @Test
    void calculatesFromMonthlySalaryUsingStandard80CDeduction() {
        assertEquals(650.00, tdsService.calculateTDSFromMonthlySalary(50_000));
    }

    @Test
    void handlesZeroAnnualGrossSalarySafely() {
        assertEquals(0.0, tdsService.getEffectiveTaxRate(0));
        TDSCalculationService.TaxBreakdown breakdown = tdsService.getTaxBreakdown(0, 0);
        assertEquals(0.0, breakdown.getTaxableIncome());
        assertEquals(0.0, breakdown.getTotalAnnualTax());
        assertEquals(0.0, breakdown.getEffectiveTaxRate());
    }

    @Test
    void populatesTaxBreakdownAccurately() {
        TDSCalculationService.TaxBreakdown breakdown = tdsService.getTaxBreakdown(1_400_000, 150_000);
        assertEquals(1_200_000.0, breakdown.getTaxableIncome());
        assertEquals(172_500.0, breakdown.getIncomeTax());
        assertEquals(6_900.0, breakdown.getCess());
        assertEquals(179_400.0, breakdown.getTotalAnnualTax());
        assertEquals(14_950.0, breakdown.getMonthlyTDS(), 0.01);
    }
}
