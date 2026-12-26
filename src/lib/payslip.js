// The official payslip, printed or saved as PDF from the browser. HR and the employee get the
// same document.
import { printPage, kv, tableHtml, esc } from './files.js'
import { inr, dmy, amountInWords } from './format.js'

const EARNINGS = [['basicSalary', 'Basic + DA'], ['hraAllowance', 'HRA'], ['performanceBonus', 'Performance bonus'], ['otherEarnings', 'Other earnings']]
const DEDUCTIONS = [['providentFund', 'Provident Fund'], ['otherDeductions', 'Professional Tax'], ['incomeTax', 'Income Tax'], ['healthInsurance', 'Health insurance'], ['lopDeduction', 'Loss of pay']]
// The first two lines always show, the others only when they hold an amount.
export const linesOf = (kind, o = {}) => (kind === 'earnings' ? EARNINGS : DEDUCTIONS).filter(([k], i) => i < 2 || o[k] > 0).map(([k, l]) => [l, o[k] || 0])

export function printPayslip(slip, emp) {
  printPage(`Payslip ${slip.monthLabel}`, `${kv([
    ['Employee', emp.name], ['Employee ID', emp.employeeId], ['Designation', emp.designation], ['Department', emp.department],
    ['Date of joining', dmy(emp.joiningDate, '')], ['Pay period', slip.monthLabel], ['PF account no.', emp.pfAccountNumber], ['UAN', emp.uan],
  ])}
  <h2>Earnings</h2>${tableHtml(['Component', 'Amount'], [...linesOf('earnings', slip.earnings).map(([l, v]) => [l, inr(v)]), ['Gross earnings', inr(slip.totalGross)]])}
  <h2>Deductions</h2>${tableHtml(['Component', 'Amount'], [...linesOf('deductions', slip.deductions).map(([l, v]) => [l, inr(v)]), ['Total deductions', inr(slip.totalDeductions)]])}
  <h2>Net pay: ${esc(inr(slip.netPay))}</h2><p>Amount in words: ${esc(amountInWords(slip.netPay))}</p><p class="mut">This is a computer-generated payslip and needs no signature.</p>`)
}
