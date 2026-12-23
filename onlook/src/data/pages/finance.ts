/** Made-up numbers. The keys are the names of the inputs in the plan. */
import { TODAY } from '../../lib/date'

const nextYear = +TODAY.slice(0, 4) + 1

export const financeData = {
  asOf: TODAY,
  fetchedAt: new Date().toISOString(),
  plan: {
    name: 'Demo plan',
    pageId: 'demo',
    savedPlans: '',
    inputs: {
      'Start Year': nextYear,
      'Start Age': 34,
      'Gross Monthly Salary': 18000,
      'Net Monthly Salary': 13500,
      'Income Tax Monthly': 2600,
      'National Insurance Monthly': 1400,
      'Annual Raise': 0.02,
      'Portfolio Start': 240000,
      'Portfolio Cost Basis': 190000,
      'Monthly Investment': 3500,
      'Money Market Start': 45000,
      'Money Market Monthly': 500,
      'Checking Start': 15000,
      'Pension Start': 170000,
      'Pension Contribution Rate': 0.19,
      'Pension Real Return': 0.035,
      'Pension Access Age': 62,
      'Hishtalmut Salaried Start': 60000,
      'Hishtalmut Salaried Monthly': 1300,
      'Hishtalmut Tax-Free Cap': 1500,
      'Hishtalmut Self-Employed Start': 20000,
      'Hishtalmut Self-Employed Monthly': 300,
      'Nominal Return': 0.08,
      Inflation: 0.025,
      'Scenario Spread': 0.02,
      'Withdrawal Rate': 0.04,
      'Monthly Spend in Retirement': 9500,
      'Capital Gains Tax': 0.3,
      'Annuity Tax Rate': 0.15,
      'Annuity Factor': 200,
    },
  },
  history: [90000, 150000, 205000, 290000, 360000, 450000, 550000].map((total, i) => ({
    year: nextYear - 6 + i,
    total,
    note: i === 6 ? 'Forecast' : 'Estimate',
  })),
}
