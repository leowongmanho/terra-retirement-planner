const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require('path').join(__dirname,'..','script.js'),'utf8');
function extract(start,next){const a=src.indexOf(start),b=src.indexOf(next,a+start.length);assert.ok(a>=0&&b>a);return src.slice(a,b);}
const mockEls={terraBaseline:{innerHTML:''},terraReportResult:{innerHTML:''},terraPlanError:{textContent:''},terraExampleResult:{innerHTML:''}};
const state={basic:{retirementAge:65,lifeExpectancy:95,retirementYears:30,inflation:0},assets:{cash:3000000,fixed:0,insurance:0,stock:0,fund:0},mpf:0,expense:33000,income:0,mpfAccess:65,rate:0.02,order:['mpf','stock','fund','fixed','insurance','cash'],solution:0,vals:{terraPremium:2466360,terraGuarantee:9799,terraProjected:15554,terraDefer:0,terraMortgage:16940,terraMortgageStart:65,terraMortgageTerm:30,governmentSupportSelect:0}};
const ctx=vm.createContext({
 console,Math,Number,Object,Array,String,document:{getElementById(id){return mockEls[id]||{value:String(state.vals[id]||0)}},querySelectorAll(){return[]}},escapeHtml:s=>String(s).replace(/</g,'&lt;'),money:n=>'HK$ '+Math.round(n||0).toLocaleString('en-HK'),number:id=>Number(state.vals[id]||0),percentage:()=>0,getBasicData:()=>state.basic,calculateAssets:()=>({...state.assets}),calculateMPF:()=>state.mpf,
 calculateRetirementExpenses:()=>({rows:Array.from({length:state.basic.retirementYears},(_,i)=>({age:state.basic.retirementAge+i,year:i+1,annualExpense:state.expense*12})),firstMonthlyExpense:state.expense,totalExpense:state.expense*12*state.basic.retirementYears}),
 getRetirementReturnRates:()=>({cash:state.rate,mpf:0,stock:0,fund:0,fixed:0,insurance:0}),
 getActiveWithdrawalOrder:()=>state.order,getMpfAccessAge:()=>state.mpfAccess,getFixedIncomeAtAge:()=>state.income,getSemiRetirementIncomeAtAge:()=>0,getGovernmentSupportAtAge:()=>0,getOneOffWithdrawalMode:()=>'normal',
 calculateStep7Solutions:()=>({lumpFuture:state.solution,savingFuture:0,oneOffInvestmentFuture:0,tenYearInvestmentFuture:0,totalFuture:state.solution}),formatDateHK:()=> '29/12/2026',getClientInfo:()=>({clientName:'Test',planningDate:'2026-12-29'})
});
const code=extract('function sumSustainabilityAssets(','/* =========================================\n   升級 calculateGap')+
 extract('function simulateFinalRetirementPicture(options','function createStep8GapTimelineChart')+
 'function calculateGap(){return {simulation:simulateRetirementSustainability(),expense:calculateRetirementExpenses()};}\n'+
 extract('const terraLabels =','  terraInitReport();')+
 '\nthis.fn={simulateRetirementSustainability,simulateFinalRetirementPicture,terraReadPlan,terraScenario,terraCashMonths,terraPeriods,terraOutcome,terraRefreshBaseline,terraRefreshReport,terraRenderExample,terraCoverage};';
vm.runInContext(code,ctx);
const f=ctx.fn;
assert.equal(f.terraCashMonths(1900000,20000),103);
assert.equal(f.terraCashMonths(3000000,33000),98);
const baseline=f.simulateRetirementSustainability();
assert.equal(baseline.rows.length,30);
assert.ok(baseline.fundingGap>0);
for(const r of baseline.rows) assert.ok(Math.abs(r.openingAssets+r.annualGrowth+r.annualSurplus-r.totalWithdrawal-r.endingAssets)<0.1);
const p=f.terraReadPlan();assert.equal(p.valid,true);const after=f.terraScenario(p,true);const no=f.terraScenario(p,false);
assert.equal(after.simulation.initialAssets,533640);assert.equal(after.rows[0].annualIncome,26739*12);assert.equal(after.rows[7].annualIncome,32494*12);assert.equal(no.rows[7].annualIncome,26739*12);
assert.ok(no.remainingGap>=after.remainingGap);
assert.equal(after.simulation.rows[0].amountRequired,6261*12);
console.log('couple baseline first shortfall',baseline.firstShortfallAge,'projected new plan gap',Math.round(after.remainingGap),'guaranteed new plan gap',Math.round(no.remainingGap));
state.vals.terraPremium=4000000;assert.equal(f.terraReadPlan().valid,false);state.vals.terraPremium=2466360;
state.vals.terraDefer=5;const delayed=f.terraReadPlan();assert.equal(delayed.guaranteeAt(69),0);assert.equal(delayed.guaranteeAt(70),9799);assert.equal(delayed.nonGuaranteeAt(71),0);assert.equal(delayed.nonGuaranteeAt(72),5755);state.vals.terraDefer=0;
state.vals.reverseMortgage=100;assert.equal(f.terraReadPlan().valid,false);delete state.vals.reverseMortgage;
state.income=40000;const surplus=f.simulateRetirementSustainability();assert.equal(surplus.rows[0].annualSurplus,84000);assert.ok(Math.abs(surplus.rows[0].endingAssets-3144000)<0.01);state.income=0;
const old={...state,basic:state.basic,assets:state.assets};state.basic={retirementAge:60,lifeExpectancy:65,retirementYears:5,inflation:0};state.assets={cash:10000,fixed:0,insurance:0,stock:20000,fund:0};state.mpf=100000;state.expense=2500;state.rate=0;
const bridge=f.simulateRetirementSustainability();assert.equal(bridge.rows[0].withdrawals.mpf,0);assert.equal(bridge.rows[0].withdrawals.stock,20000);assert.equal(bridge.rows[0].withdrawals.cash,10000);assert.equal(bridge.rows[1].unmetShortfall,30000);assert.equal(bridge.usageStats.cash.yearsUsed,1);assert.equal(f.terraOutcome(bridge.rows,'unmetShortfall').firstAge,61);
Object.assign(state,old);
state.solution=100000;const final=f.simulateFinalRetirementPicture();assert.ok(final.totalSolutionUsed<=100000.0001);assert.ok(Math.abs(final.totalSolutionUsed+final.endingSolutionAssets-100000)<0.1);assert.ok(final.remainingGap<=baseline.fundingGap+0.1);state.solution=0;
const discontinuous=f.terraPeriods([{age:65,a:10},{age:66,a:0},{age:67,a:20}],r=>r.a);assert.equal(discontinuous.text,'65歲、67歲');assert.equal(discontinuous.count,2);
f.terraRefreshBaseline();assert.ok(mockEls.terraBaseline.innerHTML.includes('資金使用時間表'));
f.terraRefreshReport();assert.ok(mockEls.terraReportResult.innerHTML.includes('新增優悅年金'));assert.ok(mockEls.terraReportResult.innerHTML.includes('HK$ 2,466,360'));assert.ok(mockEls.terraReportResult.innerHTML.includes('逐年退休資金安排'));
for(let i=0;i<4;i++){state.vals.terraExampleSelect=i;f.terraRenderExample();assert.ok(mockEls.terraExampleResult.innerHTML.includes('自製長糧'));assert.ok(mockEls.terraExampleResult.innerHTML.includes(i<2?'第104個月':'第99個月'))}
console.log('PASS: 4 case cash-only, annual reconciliation, MPF access, overlap, annuity premium and phases, delayed start, duplicate mortgage, surplus, solution funds, report and timeline render.');

assert.equal(f.terraCoverage(26739,33000),'81%');
assert.equal(f.terraCoverage(0,0),'—');
assert.ok(mockEls.terraReportResult.innerHTML.includes('每月現金流覆蓋（HK$）'));
assert.ok(mockEls.terraReportResult.innerHTML.includes('81%'));
assert.ok(src.includes('const TERRA_CURRENCY = "HKD"'));
assert.ok(!/US\$|\bUSD\b/.test(src));
const html=fs.readFileSync(require('path').join(__dirname,'..','planner.html'),'utf8');
assert.ok(html.includes('金額單位：HK$（港幣）'));
assert.ok(!/US\$|\bUSD\b/.test(html));
console.log('PASS: HKD labels, coverage ratio, report unit and source currency check.');
