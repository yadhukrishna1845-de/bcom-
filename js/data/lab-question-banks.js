(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function fmtINR(n) {
    return "₹" + Math.round(n).toLocaleString("en-IN");
  }

  // All 26 Reference Companies organized by sector for realistic B.Com case studies
  const CO = {
    banking: ["HDFC Bank Ltd.", "State Bank of India (SBI)", "ICICI Bank Ltd.", "Axis Bank Ltd.", "Bajaj Finance Ltd."],
    it: ["Tata Consultancy Services (TCS)", "Infosys Ltd.", "Wipro Ltd.", "HCL Technologies Ltd."],
    fmcg: ["Hindustan Unilever Ltd. (HUL)", "ITC Ltd.", "Nestlé India Ltd.", "Britannia Industries Ltd.", "Dabur India Ltd."],
    auto: ["Tata Motors Ltd.", "Maruti Suzuki India Ltd.", "Mahindra & Mahindra Ltd.", "Bajaj Auto Ltd.", "Larsen & Toubro (L&T)"],
    pharma: ["Sun Pharmaceutical Industries Ltd.", "Dr. Reddy's Laboratories Ltd.", "Cipla Ltd."],
    conglom: ["Reliance Industries Ltd. (RIL)", "Tata Steel Ltd.", "NTPC Ltd.", "Bharti Airtel Ltd."]
  };

  function makeMCQ(seed, correctVal, distractors) {
    const cleanCorrect = String(correctVal);
    const seen = new Set([cleanCorrect]);
    const pool = [];
    for (const d of distractors) {
      const s = String(d);
      if (!seen.has(s)) {
        seen.add(s);
        pool.push(s);
      }
      if (pool.length === 3) break;
    }
    let pad = 1;
    while (pool.length < 3) {
      const candidate = cleanCorrect.includes("₹")
        ? fmtINR(Number(cleanCorrect.replace(/[^\d.-]/g, "")) + pad * 500)
        : cleanCorrect.includes("%")
          ? `${(parseFloat(cleanCorrect) + pad * 2.5).toFixed(1)}%`
          : `${cleanCorrect} (Alt ${pad})`;
      if (!seen.has(candidate)) {
        seen.add(candidate);
        pool.push(candidate);
      }
      pad++;
    }
    const ansIdx = seed % 4;
    const opts = [];
    let pIdx = 0;
    for (let i = 0; i < 4; i++) {
      if (i === ansIdx) opts.push(cleanCorrect);
      else opts.push(pool[pIdx++]);
    }
    return { opts, ans: ansIdx };
  }

  // ==================== 1. ACCOUNTING & FINANCE (110 QUESTIONS) ====================
  function buildAccountingBank() {
    const list = [];
    let n = 1;
    const pushQ = (topic, difficulty, q, opts, ans, exp) => {
      list.push({ id: `acc-q-${String(n++).padStart(3, "0")}`, deptId: "accounting", topic, difficulty, q, opts, ans, exp });
    };

    const curatedAcc = [
      ["Journal & Ledger", "Basic", "Goods purchased on credit from Dabur India Ltd. distributor for ₹45,000. Which account is credited?", ["Supplier / Creditor A/c", "Purchases A/c", "Cash A/c", "Sales A/c"], 0, "Under personal account rules, the supplier (giver) is credited and Purchases A/c is debited."],
      ["Journal & Ledger", "Basic", "Proprietor withdraws ₹12,000 cash for personal household use. Which account is debited?", ["Drawings A/c", "Salary A/c", "Capital A/c", "Cash A/c"], 0, "Personal withdrawals by the owner are debited to Drawings A/c and credited to Cash A/c."],
      ["Journal & Ledger", "Basic", "Depreciation of ₹18,000 charged on Machinery at Tata Motors Ltd. plant. What is the correct journal entry?", ["Dr. Depreciation A/c / Cr. Machinery A/c", "Dr. Machinery A/c / Cr. Cash A/c", "Dr. Cash A/c / Cr. Depreciation A/c", "Dr. Capital A/c / Cr. Machinery A/c"], 0, "Depreciation is a non-cash expense (Dr.) that reduces the carrying value of the asset (Cr. Machinery/Accumulated Dep)."],
      ["Journal & Ledger", "Intermediate", "Prepaid insurance or rent at year-end appears on which side of the Balance Sheet?", ["Current Assets", "Current Liabilities", "Debit side of Trading A/c", "Capital Reserve"], 0, "Prepaid expense represents a future economic benefit receivable, so it is classified under Current Assets."],
      ["Journal & Ledger", "Intermediate", "A credit sale of ₹50,000 to Britannia Industries Ltd. outlet was wrongly posted to ITC Ltd. A/c. This is an:", ["Error of Commission", "Error of Omission", "Error of Principle", "Compensating Error"], 0, "Posting the right amount to the wrong personal account is an Error of Commission (Trial Balance still tallies)."],
      ["Journal & Ledger", "Intermediate", "Wages paid ₹25,000 for installation of new factory machinery at Larsen & Toubro (L&T) were debited to Wages A/c. This is an:", ["Error of Principle", "Error of Casting", "Error of Omission", "Compensating Error"], 0, "Capital expenditure wrongly treated as revenue expenditure violates accounting principles (Error of Principle)."],
      ["Journal & Ledger", "Basic", "If Opening Capital is ₹4,00,000, Drawings ₹50,000, Profit ₹1,20,000, what is Closing Capital?", ["₹4,70,000", "₹5,70,000", "₹3,30,000", "₹5,20,000"], 0, "Closing Capital = 4,00,000 + 1,20,000 - 50,000 = ₹4,70,000."],
      ["Journal & Ledger", "Intermediate", "Goods costing ₹30,000 (Sale value ₹38,000) were lost by fire and insurer admitted a claim of ₹22,000. Net loss debited to P&L is:", ["₹8,000", "₹16,000", "₹30,000", "₹22,000"], 0, "Abnormal loss is valued at cost: ₹30,000 - ₹22,000 insurance claim = ₹8,000 net loss in P&L."],
      ["GST & Taxation", "Basic", "Under GST, which return serves as the auto-drafted monthly Input Tax Credit (ITC) statement for recipients?", ["GSTR-2B", "GSTR-1", "GSTR-9C", "GSTR-4"], 0, "GSTR-2B is the static auto-drafted ITC statement generated on the 14th of every month based on suppliers' GSTR-1."],
      ["GST & Taxation", "Intermediate", "Under Section 17(5) of CGST Act (Blocked Credit), ITC is NOT allowed on:", ["Food & beverages / employee club membership", "Raw materials used in taxable manufacturing", "Factory machinery used for taxable supplies", "Audit fees paid to a CA firm"], 0, "Section 17(5) specifically blocks ITC on food, beverages, outdoor catering, and club memberships unless obligatory by law."],
      ["GST & Taxation", "Intermediate", "What is the TDS rate under Section 194J(b) on professional audit fees (threshold ₹30,000)?", ["10%", "1%", "2%", "5%"], 0, "Section 194J mandates 10% TDS on professional fees (2% applies to technical services / call centers)."],
      ["GST & Taxation", "Intermediate", "Under Section 194C, TDS rate on payment to an Individual/HUF contractor exceeding ₹30,000 single bill is:", ["1%", "2%", "5%", "10%"], 0, "Section 194C levies 1% TDS for Individual/HUF contractors and 2% for Companies/Firms."],
      ["GST & Taxation", "Basic", "Standard Deduction allowed to salaried employees under New Tax Regime (Sec 115BAC) for FY 2024-25 is:", ["₹75,000", "₹50,000", "₹1,00,000", "Nil"], 0, "Budget 2024 enhanced Standard Deduction under the New Tax Regime from ₹50,000 to ₹75,000."],
      ["GST & Taxation", "Basic", "Health & Education Cess on Income Tax in India is levied at:", ["4% of Income Tax (plus surcharge, if any)", "2% of Gross Total Income", "5% of Taxable Income", "1% of Net Salary"], 0, "Health & Education Cess is 4% calculated on the Income Tax payable."],
      ["Auditing & Compliance", "Basic", "Vouching is primarily concerned with verifying:", ["Authenticity and authority of recorded transactions against documentary evidence", "Physical counting of plant and machinery", "Valuation of goodwill only", "Preparing board resolutions"], 0, "Vouching examines original vouchers/invoices to verify validity, accuracy, and authorization of entries."],
      ["Auditing & Compliance", "Intermediate", "Under Companies Act 2013 Section 139, an individual statutory auditor in a listed company (like Infosys Ltd. or ITC Ltd.) can serve for a maximum of:", ["1 term of 5 consecutive years", "2 terms of 5 consecutive years", "10 consecutive years", "3 years"], 0, "Individual auditors can serve 1 term of 5 years; an audit firm can serve 2 terms of 5 years before mandatory rotation."],
      ["Auditing & Compliance", "Intermediate", "CARO 2020 (Companies Auditor's Report Order) applies to statutory audit reports under:", ["Section 143(11) of Companies Act 2013", "Section 44AB of Income Tax Act", "Section 16 of CGST Act", "Section 138 of NI Act"], 0, "CARO 2020 is issued under Section 143(11) of the Companies Act, 2013."],
      ["Auditing & Compliance", "Intermediate", "If closing inventory at Nestlé India Ltd. is overstated by ₹60,000 at year-end, what is the immediate impact on Gross Profit?", ["Gross Profit is overstated by ₹60,000", "Gross Profit is understated by ₹60,000", "No effect on Gross Profit", "Only Cash Flow increases by ₹60,000"], 0, "Closing stock appears on the Credit side of Trading A/c; overstating it artificially inflates Gross Profit by ₹60,000."],
      ["Cost Accounting", "Basic", "Costs that remain unchanged in total regardless of production volume within the relevant range (e.g., Bajaj Auto Ltd. plant lease) are:", ["Fixed Costs", "Variable Costs", "Prime Costs", "Marginal Costs"], 0, "Total Fixed Cost stays constant, while fixed cost per unit falls as volume rises."],
      ["Cost Accounting", "Basic", "Prime Cost in manufacturing (e.g., Mahindra & Mahindra Ltd.) equals:", ["Direct Material + Direct Labour + Direct Expenses", "Factory Overhead + Admin Overhead", "Sales - Gross Profit", "Direct Material + Selling Overhead"], 0, "Prime Cost aggregates all direct manufacturing inputs before adding factory overheads."],
      ["Payroll & Bookkeeping", "Basic", "Under EPF rules, standard mandatory Employer/Employee contribution rate on Basic+DA (up to ₹15,000 ceiling) is:", ["12%", "8.33%", "3.25%", "10%"], 0, "Standard EPF deduction is 12% from employee wages matched by 12% from employer."],
      ["Payroll & Bookkeeping", "Intermediate", "Under ESIC, employee contribution rate on gross wages (for wages <= ₹21,000/month) is:", ["0.75%", "1.75%", "3.25%", "4.75%"], 0, "ESIC rates are 0.75% employee contribution and 3.25% employer contribution."]
    ];
    curatedAcc.forEach((c) => pushQ(c[0], c[1], c[2], c[3], c[4], c[5]));

    const gstCos = [...CO.fmcg, ...CO.pharma, ...CO.conglom];
    for (let i = 0; i < 22; i++) {
      const comp = gstCos[i % gstCos.length];
      const intra = (3 + i) * 100000;
      const inter = (1 + (i % 5)) * 100000;
      const rate = i % 3 === 0 ? 12 : 18;
      const outGst = Math.round((intra + inter) * (rate / 100));
      const itc = Math.round(outGst * (0.45 + (i % 4) * 0.1));
      const netPay = outGst - itc;
      const { opts, ans } = makeMCQ(i + 7, fmtINR(netPay), [fmtINR(outGst), fmtINR(netPay + 18000), fmtINR(Math.max(5000, netPay - 14000))]);
      pushQ(
        "GST & Taxation",
        i < 10 ? "Basic" : "Intermediate",
        `${comp} distributor reports Intra-state sales ${fmtINR(intra)} and Inter-state sales ${fmtINR(inter)}, both @ ${rate}% GST. Eligible GSTR-2B ITC is ${fmtINR(itc)}. Compute Net Cash GST Payable:`,
        opts,
        ans,
        `Total Output GST = (${fmtINR(intra + inter)} × ${rate}%) = ${fmtINR(outGst)}. Net Cash Payable = ${fmtINR(outGst)} − ${fmtINR(itc)} = ${fmtINR(netPay)}.`
      );
    }

    const ratioCos = [...CO.it, ...CO.fmcg, ...CO.pharma, ...CO.auto, ...CO.conglom];
    for (let i = 0; i < 24; i++) {
      const type = i % 4;
      const comp = ratioCos[i % ratioCos.length];
      if (type === 0) {
        const fmcgComp = CO.fmcg[i % CO.fmcg.length];
        const cl = 20 + (i % 6) * 5;
        const inv = 10 + (i % 4) * 5;
        const ca = cl * 2 + inv;
        const qr = ((ca - inv) / cl).toFixed(2);
        const { opts, ans } = makeMCQ(i + 11, `${qr}x`, [`${(ca / cl).toFixed(2)}x`, `${((ca - inv) / (cl + 10)).toFixed(2)}x`, `${(inv / cl).toFixed(2)}x`]);
        pushQ("Financial Ratios", "Intermediate", `FMCG Case (${fmcgComp}): Current Assets are ₹${ca}L (including Inventory ₹${inv}L) and Current Liabilities are ₹${cl}L. Calculate Quick Ratio:`, opts, ans, `Quick Assets = ₹${ca}L − ₹${inv}L = ₹${ca - inv}L. Quick Ratio = ${ca - inv} / ${cl} = ${qr}x.`);
      } else if (type === 1) {
        const rev = 100 + i * 10;
        const pat = Math.round(rev * (0.08 + (i % 5) * 0.02));
        const npm = ((pat / rev) * 100).toFixed(1) + "%";
        const { opts, ans } = makeMCQ(i + 19, npm, [`${((pat / rev) * 100 + 4.5).toFixed(1)}%`, `${((pat / rev) * 100 - 3.0).toFixed(1)}%`, `${((rev / pat)).toFixed(1)}%`]);
        pushQ("Financial Ratios", "Basic", `${comp} educational case: Revenue is ₹${rev}L and Net Profit After Tax (PAT) is ₹${pat}L. What is Net Profit Margin?`, opts, ans, `Net Profit Margin = (PAT / Revenue) × 100 = (${pat} / ${rev}) × 100 = ${npm}.`);
      } else if (type === 2) {
        const autoComp = CO.auto[i % CO.auto.length];
        const eq = 80 + (i % 5) * 20;
        const debt = 40 + (i % 4) * 20;
        const de = (debt / eq).toFixed(2);
        const { opts, ans } = makeMCQ(i + 23, `${de}x`, [`${(eq / debt).toFixed(2)}x`, `${((debt + eq) / eq).toFixed(2)}x`, `${(debt / (eq + 20)).toFixed(2)}x`]);
        pushQ("Financial Ratios", "Intermediate", `Manufacturing Leverage Case (${autoComp}): Long-Term Debt is ₹${debt}L and Shareholders' Equity is ₹${eq}L. Compute Debt-to-Equity Ratio:`, opts, ans, `Debt-to-Equity = Total Debt / Shareholders' Equity = ${debt} / ${eq} = ${de}x.`);
      } else {
        const itComp = CO.it[i % CO.it.length];
        const eq = 100 + (i % 5) * 25;
        const pat = 15 + (i % 6) * 5;
        const roe = ((pat / eq) * 100).toFixed(1) + "%";
        const { opts, ans } = makeMCQ(i + 31, roe, [`${((pat / eq) * 100 + 5).toFixed(1)}%`, `${((pat / eq) * 100 - 4).toFixed(1)}%`, `${(eq / pat).toFixed(1)}%`]);
        pushQ("Financial Ratios", "Intermediate", `IT Clean-Balance-Sheet Case (${itComp}): PAT is ₹${pat}L on Shareholders' Equity of ₹${eq}L. Calculate Return on Equity (ROE):`, opts, ans, `ROE = (PAT / Equity) × 100 = (${pat} / ${eq}) × 100 = ${roe}.`);
      }
    }

    for (let i = 0; i < 22; i++) {
      const mfg = CO.auto[i % CO.auto.length];
      const sp = 200 + (i % 5) * 50;
      const vc = 120 + (i % 4) * 20;
      const cm = sp - vc;
      const fc = cm * (400 + i * 25);
      const bep = fc / cm;
      const { opts, ans } = makeMCQ(i + 3, `${bep.toLocaleString("en-IN")} units`, [
        `${(bep + 150).toLocaleString("en-IN")} units`,
        `${Math.round(fc / sp).toLocaleString("en-IN")} units`,
        `${(bep - 100).toLocaleString("en-IN")} units`
      ]);
      pushQ(
        "Cost Accounting",
        i < 11 ? "Basic" : "Intermediate",
        `Component Costing (${mfg}): Selling Price is ₹${sp}/unit, Variable Cost is ₹${vc}/unit, and Fixed Cost is ${fmtINR(fc)}. Calculate Break-Even Point (in units):`,
        opts,
        ans,
        `Contribution/unit = ₹${sp} − ₹${vc} = ₹${cm}. Break-Even Units = Fixed Cost / Contribution = ${fmtINR(fc)} / ₹${cm} = ${bep} units.`
      );
    }

    const depCos = [...CO.auto, ...CO.conglom];
    const tdsCos = [...CO.it, ...CO.pharma];
    for (let i = 0; i < 20; i++) {
      if (i % 2 === 0) {
        const comp = depCos[i % depCos.length];
        const cost = (2 + (i % 6)) * 100000;
        const scrap = 20000 + (i % 3) * 10000;
        const life = 4 + (i % 4);
        const dep = Math.round((cost - scrap) / life);
        const { opts, ans } = makeMCQ(i + 5, fmtINR(dep), [fmtINR(Math.round(cost / life)), fmtINR(dep + 5000), fmtINR(Math.max(5000, dep - 6000))]);
        pushQ("Journal & Ledger", "Basic", `${comp} plant equipment purchased for ${fmtINR(cost)} has salvage value ${fmtINR(scrap)} and useful life ${life} years. Compute annual Straight-Line Depreciation:`, opts, ans, `SLM Depreciation = (Cost − Salvage) / Life = (${fmtINR(cost)} − ${fmtINR(scrap)}) / ${life} = ${fmtINR(dep)}.`);
      } else {
        const comp = tdsCos[i % tdsCos.length];
        const fee = (4 + (i % 8)) * 10000;
        const tds = fee * 0.10;
        const netPaid = fee - tds;
        const { opts, ans } = makeMCQ(i + 9, fmtINR(netPaid), [fmtINR(fee), fmtINR(fee - fee * 0.02), fmtINR(tds)]);
        pushQ("GST & Taxation", "Intermediate", `${comp} receives a legal advisory invoice for ${fmtINR(fee)} (excl. GST). After deducting 10% TDS u/s 194J, what net amount is payable?`, opts, ans, `TDS u/s 194J = 10% of ${fmtINR(fee)} = ${fmtINR(tds)}. Net payable = ${fmtINR(fee)} − ${fmtINR(tds)} = ${fmtINR(netPaid)}.`);
      }
    }

    return list;
  }

  // ==================== 2. BANKING & INSURANCE (110 QUESTIONS) ====================
  function buildBankingBank() {
    const list = [];
    let n = 1;
    const pushQ = (topic, difficulty, q, opts, ans, exp) => {
      list.push({ id: `bank-q-${String(n++).padStart(3, "0")}`, deptId: "banking", topic, difficulty, q, opts, ans, exp });
    };

    const curatedBank = [
      ["Branch & Compliance", "Basic", "In CAMEL bank evaluation (used for HDFC Bank Ltd., SBI, ICICI Bank Ltd., Axis Bank Ltd.), what does 'CAMEL' stand for?", ["Capital Adequacy, Asset Quality, Management, Earnings, Liquidity", "Cash, Assets, Margin, Equity, Loans", "Credit, Audit, Money, Exchange, Liability", "Current Account, Mortgage, EMI, Ledger"], 0, "CAMEL is the standard supervisory rating framework used to evaluate bank health."],
      ["Branch & Compliance", "Basic", "Which transfer rail in India is specifically meant for high-value real-time settlement starting at ₹2,00,000 with no upper limit?", ["RTGS", "IMPS", "UPI Lite", "NACH"], 0, "RTGS (Real Time Gross Settlement) handles transfers from ₹2,00,000 upwards 24x7."],
      ["Branch & Compliance", "Basic", "Mandatory PAN / Form 60 verification applies at SBI or Axis Bank counters when a customer makes a single-day cash deposit of:", ["₹50,000 or more", "₹10,000 or more", "₹5,00,000 or more", "₹1,000 or more"], 0, "Income Tax Rule 114B & RBI KYC norms mandate PAN for cash deposits of ₹50,000 or more in a single day."],
      ["Branch & Compliance", "Intermediate", "Under Section 138 of the Negotiable Instruments Act, a written legal demand notice must be sent within how many days of cheque dishonour memo?", ["30 days", "15 days", "60 days", "90 days"], 0, "Section 138 requires notice within 30 days of return memo; drawer then gets 15 days to pay."],
      ["Branch & Compliance", "Intermediate", "Splitting a ₹9,80,000 cash deposit into multiple ₹49,000 deposits across branches to evade PAN/CTR reporting is known as:", ["Structuring / Smurfing", "Window Dressing", "Factoring", "Arbitrage"], 0, "Smurfing (structuring) is a Money Laundering red flag reportable via Suspicious Transaction Report (STR)."],
      ["Branch & Compliance", "Basic", "Under RBI guidelines, what is the maximum validity period of a cheque in India from its date of issue?", ["3 months", "6 months", "1 month", "12 months"], 0, "RBI cheque validity is 3 months from the date of issue."],
      ["Branch & Compliance", "Intermediate", "Deposits insured by DICGC per depositor per bank (applicable to HDFC Bank, SBI, ICICI Bank, Axis Bank) are covered up to:", ["₹5,00,000 (Principal + Interest)", "₹1,00,000", "₹10,00,000", "Unlimited"], 0, "DICGC insures up to ₹5,00,000 per depositor in the same right and capacity across a bank."],
      ["Credit & Loans", "Basic", "In retail & NBFC lending (such as Bajaj Finance Ltd. or HDFC Bank Ltd.), FOIR stands for:", ["Fixed Obligation to Income Ratio", "First Operational Interest Rate", "Floating Overdraft Income Ratio", "Fixed Asset Output Index"], 0, "FOIR = (Existing EMIs + Proposed EMI) / Net Monthly Income; lenders usually cap FOIR around 50%."],
      ["Credit & Loans", "Intermediate", "A bank classifies a loan asset as a Non-Performing Asset (NPA) when interest or principal remains overdue for more than:", ["90 days", "30 days", "60 days", "180 days"], 0, "Per RBI IRAC norms, 90+ days past due (DPD) classifies a loan as a Sub-standard NPA."],
      ["Credit & Loans", "Intermediate", "For corporate term loans (e.g., to Tata Steel Ltd. or Bharti Airtel Ltd. vendors), DSCR measures:", ["Cash available for debt service divided by Principal + Interest obligations", "Total Assets divided by Equity", "Loan amount divided by Property Value", "Interest rate minus Repo rate"], 0, "Banks typically require DSCR >= 1.25x to ensure adequate cash buffer to repay debt."],
      ["Credit & Loans", "Intermediate", "If a property is valued at ₹60,00,000 and maximum permitted LTV is 80%, the maximum loan sanctionable is:", ["₹48,00,000", "₹50,00,000", "₹45,00,000", "₹54,00,000"], 0, "80% of ₹60,00,000 = ₹48,00,000; borrower funds the remaining 20% down payment."],
      ["Insurance Underwriting", "Basic", "In insurance, the principle requiring both proposer and insurer to disclose all material facts truthfully is:", ["Uberrimae Fidei (Utmost Good Faith)", "Subrogation", "Contribution", "Causa Proxima"], 0, "Utmost Good Faith allows underwriters to price risk accurately."],
      ["Insurance Underwriting", "Intermediate", "In health insurance, a 'Co-payment' clause means:", ["The policyholder agrees to pay a fixed percentage of every admissible claim", "The insurer pays 200% of hospital bills", "Premium is waived after age 60", "Two insurers share one policy"], 0, "A 20% co-pay requires the insured to bear 20% of the approved claim amount."],
      ["Insurance Underwriting", "Intermediate", "Which principle prevents an insured from making a profit out of a property/motor loss?", ["Indemnity", "Insurable Interest", "Proximate Cause", "Nomination"], 0, "Indemnity ensures compensation equals actual financial loss (applicable to general insurance)."],
      ["Insurance Underwriting", "Intermediate", "When an insurer transfers part of a high-value corporate risk (e.g., Reliance Industries Ltd. refinery cover) to another insurer, it is called:", ["Reinsurance", "Bancassurance", "Underwriting", "Surrender Value"], 0, "Reinsurance protects primary insurers against catastrophic claim shocks."],
      ["Wealth & Advisory", "Basic", "Which SEBI-mandated body certifies Mutual Fund Distributors in India (Series V-A)?", ["NISM (National Institute of Securities Markets)", "IRDAI", "IIBF", "NPCI"], 0, "NISM Series V-A certification is mandatory to distribute mutual funds in India."],
      ["Wealth & Advisory", "Basic", "Systematic Investment Plan (SIP) helps retail investors mitigate market timing volatility primarily through:", ["Rupee Cost Averaging", "Guaranteed Fixed Coupon", "Tax-free arbitrage", "Margin Leverage"], 0, "Rupee Cost Averaging buys more units when NAV dips and fewer when NAV rises."],
      ["Wealth & Advisory", "Intermediate", "Short-Term Capital Gains (STCG) on Equity Mutual Funds sold within 12 months (post July 2024 Budget) is taxed at:", ["20%", "10%", "15%", "30%"], 0, "Budget 2024 revised STCG u/s 111A on listed equity/equity funds from 15% to 20%."]
    ];
    curatedBank.forEach((c) => pushQ(c[0], c[1], c[2], c[3], c[4], c[5]));

    for (let i = 0; i < 24; i++) {
      const lender = CO.banking[i % CO.banking.length];
      const inc = (6 + (i % 10)) * 15000;
      const exEmi = (1 + (i % 4)) * 10000;
      const propEmi = (1 + (i % 5)) * 8000;
      const foir = (((exEmi + propEmi) / inc) * 100).toFixed(1) + "%";
      const { opts, ans } = makeMCQ(i + 2, foir, [
        `${((propEmi / inc) * 100).toFixed(1)}%`,
        `${(((exEmi + propEmi) / (inc - 15000)) * 100).toFixed(1)}%`,
        `${(((exEmi + propEmi) / inc) * 100 + 6.5).toFixed(1)}%`
      ]);
      pushQ(
        "Credit & Loans",
        i < 12 ? "Basic" : "Intermediate",
        `${lender} Credit Desk: Applicant earns net monthly salary ${fmtINR(inc)}, pays existing EMIs ${fmtINR(exEmi)}, and applies with proposed EMI ${fmtINR(propEmi)}. Calculate FOIR:`,
        opts,
        ans,
        `Total EMIs = ${fmtINR(exEmi + propEmi)}. FOIR = (${fmtINR(exEmi + propEmi)} / ${fmtINR(inc)}) × 100 = ${foir}.`
      );
    }

    const corpBorrowers = [...CO.auto, ...CO.pharma, ...CO.conglom];
    for (let i = 0; i < 22; i++) {
      if (i % 2 === 0) {
        const bankName = CO.banking[i % 4];
        const p = (1 + (i % 8)) * 50000;
        const r = 6 + (i % 4);
        const t = 2;
        const amt = Math.round(p * Math.pow(1 + r / 100, t));
        const { opts, ans } = makeMCQ(i + 13, fmtINR(amt), [fmtINR(Math.round(p * (1 + (r * t) / 100))), fmtINR(amt + 4200), fmtINR(amt - 3500)]);
        pushQ("Branch & Compliance", "Intermediate", `A customer invests ${fmtINR(p)} in an ${bankName} annual-compounding Fixed Deposit at ${r}% p.a. for ${t} years. What is the maturity value?`, opts, ans, `Maturity = ${fmtINR(p)} × (1 + ${r}/100)^2 = ${fmtINR(amt)}.`);
      } else {
        const borrower = corpBorrowers[i % corpBorrowers.length];
        const ebitda = 30 + i * 3;
        const debtOblig = 20 + (i % 5) * 4;
        const dscr = (ebitda / debtOblig).toFixed(2) + "x";
        const { opts, ans } = makeMCQ(i + 17, dscr, [`${(debtOblig / ebitda).toFixed(2)}x`, `${((ebitda + 6) / debtOblig).toFixed(2)}x`, `${((ebitda - 5) / debtOblig).toFixed(2)}x`]);
        pushQ("Credit & Loans", "Intermediate", `Supplier to ${borrower} generates ₹${ebitda}L annual cash flow available for debt service against debt obligations of ₹${debtOblig}L. Compute DSCR:`, opts, ans, `DSCR = Cash Available / Total Debt Service = ${ebitda} / ${debtOblig} = ${dscr}.`);
      }
    }

    for (let i = 0; i < 23; i++) {
      const sumL = 50 + (i % 6) * 25;
      const basePerL = 100 + (i % 3) * 40;
      const smokerLoad = i % 2 === 0 ? 40 : 0;
      const bmiLoad = i % 3 === 0 ? 15 : 0;
      const totalLoad = smokerLoad + bmiLoad;
      const net = sumL * basePerL * (1 + totalLoad / 100);
      const finalPrem = Math.round(net * 1.18);
      const { opts, ans } = makeMCQ(i + 21, fmtINR(finalPrem), [fmtINR(Math.round(net)), fmtINR(finalPrem + 2200), fmtINR(Math.round(sumL * basePerL * 1.18))]);
      pushQ(
        "Insurance Underwriting",
        i < 10 ? "Basic" : "Intermediate",
        `Term proposal for ₹${sumL} Lakhs Sum Assured (Base rate ₹${basePerL}/Lakh). Underwriter applies +${smokerLoad}% smoker loading and +${bmiLoad}% BMI loading, plus 18% GST. Compute final annual premium:`,
        opts,
        ans,
        `Base = ${sumL} × ₹${basePerL} = ${fmtINR(sumL * basePerL)}. With +${totalLoad}% loading = ${fmtINR(net)}. Incl. 18% GST = ${fmtINR(finalPrem)}.`
      );
    }

    for (let i = 0; i < 23; i++) {
      const eq = 40 + (i % 5) * 10;
      const debt = 90 - eq;
      const gold = 10;
      const blended = (eq * 12 + debt * 7 + gold * 8) / 100;
      const corpus = 1000000;
      const fv = Math.round(corpus * Math.pow(1 + blended / 100, 5));
      const { opts, ans } = makeMCQ(i + 29, `${blended.toFixed(2)}%`, [`${(blended + 1.4).toFixed(2)}%`, `${(blended - 1.2).toFixed(2)}%`, `${((12 + 7 + 8) / 3).toFixed(2)}%`]);
      pushQ(
        "Wealth & Advisory",
        "Intermediate",
        `A ₹10L client portfolio allocates ${eq}% to Blue-Chip Equity (TCS/HDFC/RIL basket @ 12% exp.), ${debt}% to Debt (7%), and ${gold}% to Gold (8%). What is the blended annual expected return?`,
        opts,
        ans,
        `Weighted Return = (${eq}%×12 + ${debt}%×7 + ${gold}%×8) = ${blended.toFixed(2)}% (5-yr value ~ ${fmtINR(fv)}).`
      );
    }

    return list;
  }

  // ==================== 3. CORPORATE & MANAGEMENT (110 QUESTIONS) ====================
  function buildCorporateBank() {
    const list = [];
    let n = 1;
    const pushQ = (topic, difficulty, q, opts, ans, exp) => {
      list.push({ id: `corp-q-${String(n++).padStart(3, "0")}`, deptId: "corporate", topic, difficulty, q, opts, ans, exp });
    };

    const curatedCorp = [
      ["HR & Payroll", "Basic", "In campus hiring at TCS, Infosys Ltd., or Wipro Ltd., ATS stands for:", ["Applicant Tracking System", "Annual Tax Statement", "Asset Transfer Schedule", "Automated Timesheet Server"], 0, "ATS software manages job postings, resume parsing, and interview stages."],
      ["HR & Payroll", "Intermediate", "Under the Payment of Gratuity Act, an employee generally becomes eligible for gratuity after completing continuous service of:", ["5 years", "1 year", "2 years", "10 years"], 0, "Continuous service of 5 years qualifies for statutory gratuity."],
      ["HR & Payroll", "Intermediate", "Employer's mandatory 12% PF contribution is part of CTC, while take-home pay equals:", ["Gross Earnings minus Employee PF, PT, ESIC & TDS", "Gross Earnings plus Employer Gratuity", "Basic Salary only", "CTC multiplied by 0.9"], 0, "Net Take-Home Pay = Gross Monthly Earnings minus statutory employee deductions."],
      ["HR & Payroll", "Intermediate", "Which HR metric measures the percentage of employees leaving an organization during a given period?", ["Attrition / Turnover Rate", "Offer Acceptance Ratio", "Cost Per Hire", "Span of Control"], 0, "Attrition Rate = (Separations / Average Headcount) × 100."],
      ["B2B Sales & CRM", "Basic", "In B2B enterprise sales at HCL Technologies Ltd. or Bharti Airtel Ltd., MQL vs SQL differentiates:", ["Marketing Qualified Lead vs Sales Qualified Lead", "Monthly Quota Limit vs Quarterly Sales Limit", "Margin Quality Line vs Standard Price", "Market Quote vs Supplier Quote"], 0, "MQL shows marketing engagement; SQL is vetted by sales for budget, authority, need, and timeline (BANT)."],
      ["B2B Sales & CRM", "Intermediate", "In B2B sales discovery, the BANT qualification framework stands for:", ["Budget, Authority, Need, Timeline", "Brand, Assets, Network, Target", "Buyer, Agent, Negotiation, Terms", "Billing, Account, Net, Tax"], 0, "BANT assesses whether a prospect can buy, has decision authority, a real pain point, and an active timeline."],
      ["B2B Sales & CRM", "Basic", "If an Annual Recurring Revenue (ARR) contract is ₹4,80,000, what is its Monthly Recurring Revenue (MRR)?", ["₹40,000", "₹48,000", "₹36,000", "₹60,000"], 0, "MRR = ARR / 12 = ₹4,80,000 / 12 = ₹40,000."],
      ["B2B Sales & CRM", "Intermediate", "When a B2B prospect objects that your fee is 15% higher than a competitor, the strongest consultative response is:", ["Demonstrate quantifiable ROI & time/penalty savings exceeding the 15% fee delta", "Immediately offer a 30% unapproved discount", "Criticize the competitor aggressively", "End the call"], 0, "Value-based selling reframes price around Total Cost of Ownership (TCO) and ROI."],
      ["Supply Chain & EOQ", "Basic", "In procurement at Hindustan Unilever Ltd. (HUL) or ITC Ltd., '3-Way Matching' verifies consistency across:", ["Purchase Order (PO), Goods Receipt Note (GRN), and Vendor Invoice", "Sales Order, Balance Sheet, and Cheque", "RFQ, Delivery Van RC, and PAN", "Form 16, TDS Challan, and Bank Passbook"], 0, "3-way matching prevents duplicate payments, quantity mismatches, and price overbilling."],
      ["Supply Chain & EOQ", "Intermediate", "Under ABC Inventory Classification, 'Class A' items typically represent:", ["~70–80% of annual consumption value with ~10–20% of SKUs", "Low-value bulk nuts & bolts", "Obsolete dead stock", "Items with zero lead time"], 0, "Class A items require tightest inventory control and frequent cycle counts."],
      ["Supply Chain & EOQ", "Intermediate", "Safety Stock is held in a distribution warehouse primarily to buffer against:", ["Uncertain demand spikes and supplier delivery lead-time delays", "Zero-demand seasonal shutdowns", "Excess cash balances", "Employee payroll audits"], 0, "Safety stock prevents stockouts during lead-time variability."],
      ["Supply Chain & EOQ", "Intermediate", "In Incoterms 2020, 'FOB (Free On Board)' means the seller fulfills delivery when:", ["Goods are loaded onto the vessel at the named port of shipment", "Goods arrive inside the buyer's warehouse", "Goods clear import customs at destination", "Buyer picks up goods from seller's factory gate"], 0, "Under FOB, risk transfers once goods pass on board the ship at the port of origin."],
      ["Operations & Procurement", "Basic", "An RFQ (Request for Quotation) is floated by procurement when:", ["Specifications are clear and vendor price/terms comparison is needed", "Evaluating employee appraisal scores", "Closing monthly bank reconciliation", "Filing annual ROC returns"], 0, "RFQ compares pricing, lead time, quality terms, and credit days across qualified suppliers."],
      ["Operations & Procurement", "Intermediate", "Lean Six Sigma's DMAIC methodology used across Maruti Suzuki India Ltd. plants stands for:", ["Define, Measure, Analyze, Improve, Control", "Design, Market, Audit, Inspect, Close", "Deliver, Manage, Allocate, Invoice, Collect", "Draft, Monitor, Approve, Implement, Cancel"], 0, "DMAIC is the core structured framework for operational process improvement."]
    ];
    curatedCorp.forEach((c) => pushQ(c[0], c[1], c[2], c[3], c[4], c[5]));

    const hrCos = [...CO.it, ...CO.pharma];
    for (let i = 0; i < 24; i++) {
      const comp = hrCos[i % hrCos.length];
      const basic = 15000 + (i % 8) * 2000;
      const hra = Math.round(basic * 0.5);
      const spl = 6000 + (i % 4) * 1500;
      const gross = basic + hra + spl;
      const pf = Math.round(basic * 0.12);
      const pt = 200;
      const net = gross - pf - pt;
      const { opts, ans } = makeMCQ(i + 3, fmtINR(net), [fmtINR(gross - pt), fmtINR(net - 1200), fmtINR(net + pf)]);
      pushQ(
        "HR & Payroll",
        i < 12 ? "Basic" : "Intermediate",
        `${comp} Payroll Case: Employee earns Basic ${fmtINR(basic)}, HRA ${fmtINR(hra)}, Special Allowance ${fmtINR(spl)}. Employee PF is 12% of Basic and Professional Tax is ₹200. Compute Net Take-Home Pay:`,
        opts,
        ans,
        `Gross = ${fmtINR(gross)}. Employee PF = 12% of ${fmtINR(basic)} = ${fmtINR(pf)}. Net Pay = ${fmtINR(gross)} − ${fmtINR(pf)} − ₹200 = ${fmtINR(net)}.`
      );
    }

    const salesCos = [...CO.fmcg, ...CO.pharma, ...CO.conglom];
    for (let i = 0; i < 24; i++) {
      const comp = salesCos[i % salesCos.length];
      if (i % 2 === 0) {
        const quota = (5 + (i % 6)) * 100000;
        const closed = Math.round(quota * (0.75 + (i % 5) * 0.12));
        const att = Math.round((closed / quota) * 100) + "%";
        const { opts, ans } = makeMCQ(i + 9, att, [`${Math.round((closed / quota) * 100) + 12}%`, `${Math.round((closed / quota) * 100) - 10}%`, `${Math.round((quota / closed) * 100)}%`]);
        pushQ("B2B Sales & CRM", "Basic", `${comp} territory manager has a monthly B2B quota of ${fmtINR(quota)} and closes ${fmtINR(closed)}. What is their quota attainment %?`, opts, ans, `Attainment = (${fmtINR(closed)} / ${fmtINR(quota)}) × 100 = ${att}.`);
      } else {
        const listPrice = (2 + (i % 5)) * 100000;
        const disc = 10 + (i % 3) * 5;
        const netPrice = listPrice * (1 - disc / 100);
        const cost = listPrice * 0.60;
        const marginPct = (((netPrice - cost) / netPrice) * 100).toFixed(1) + "%";
        const { opts, ans } = makeMCQ(i + 15, marginPct, [`${(((netPrice - cost) / listPrice) * 100).toFixed(1)}%`, `${(40 - disc).toFixed(1)}%`, `${(((netPrice - cost) / netPrice) * 100 + 6).toFixed(1)}%`]);
        pushQ("B2B Sales & CRM", "Intermediate", `${comp} institutional order list price is ${fmtINR(listPrice)} (COGS ${fmtINR(cost)}). After a ${disc}% trade discount, net invoice is ${fmtINR(netPrice)}. What is Gross Margin % on Net Sales?`, opts, ans, `Gross Profit = ${fmtINR(netPrice - cost)}. Margin % = (${fmtINR(netPrice - cost)} / ${fmtINR(netPrice)}) × 100 = ${marginPct}.`);
      }
    }

    const scmCos = [...CO.fmcg, ...CO.auto];
    for (let i = 0; i < 24; i++) {
      const comp = scmCos[i % scmCos.length];
      if (i % 2 === 0) {
        const daily = 25 + (i % 7) * 10;
        const lead = 4 + (i % 5);
        const safety = 50 + (i % 4) * 25;
        const rop = daily * lead + safety;
        const { opts, ans } = makeMCQ(i + 5, `${rop} units`, [`${daily * lead} units`, `${rop + daily} units`, `${rop - safety} units`]);
        pushQ("Supply Chain & EOQ", "Intermediate", `${comp} warehouse: Daily usage is ${daily} units, supplier lead time is ${lead} days, and Safety Stock is ${safety} units. Compute Reorder Point (ROP):`, opts, ans, `ROP = (Daily Demand × Lead Time) + Safety Stock = (${daily} × ${lead}) + ${safety} = ${rop} units.`);
      } else {
        const k = 2 + (i % 6);
        const D = 2000 * k;
        const S = 400;
        const H = 16;
        const eoq = Math.round(Math.sqrt((2 * D * S) / H));
        const { opts, ans } = makeMCQ(i + 11, `${eoq} units`, [`${eoq + 120} units`, `${Math.round(eoq / 2)} units`, `${eoq - 95} units`]);
        pushQ("Supply Chain & EOQ", "Intermediate", `${comp} SKU demand is ${D.toLocaleString("en-IN")} units/year, Ordering Cost is ₹${S}/order, and Holding Cost is ₹${H}/unit/year. Calculate Economic Order Quantity (EOQ):`, opts, ans, `EOQ = √(2DS / H) = √(2 × ${D} × ${S} / ${H}) ≈ ${eoq} units.`);
      }
    }

    const procCos = [...CO.auto, ...CO.conglom];
    for (let i = 0; i < 24; i++) {
      const comp = procCos[i % procCos.length];
      const qty = 500 + (i % 5) * 250;
      const unitP = 80 + (i % 6) * 10;
      const defectPct = 2 + (i % 4) * 2;
      const goodUnits = qty * (1 - defectPct / 100);
      const totalSpend = qty * unitP;
      const effCost = (totalSpend / goodUnits).toFixed(2);
      const { opts, ans } = makeMCQ(i + 19, `₹${effCost}/unit`, [`₹${unitP.toFixed(2)}/unit`, `₹${(unitP * (1 + defectPct / 100) + 3.5).toFixed(2)}/unit`, `₹${(unitP - 4).toFixed(2)}/unit`]);
      pushQ(
        "Operations & Procurement",
        i < 12 ? "Basic" : "Intermediate",
        `${comp} vendor quotes ₹${unitP}/unit for ${qty} units with a ${defectPct}% defect rejection rate. What is the effective cost per usable unit?`,
        opts,
        ans,
        `Total Spend = ${fmtINR(totalSpend)}. Usable units = ${qty} × ${(100 - defectPct)}% = ${goodUnits}. Effective Cost = ${fmtINR(totalSpend)} / ${goodUnits} = ₹${effCost}/unit.`
      );
    }

    return list;
  }

  // ==================== 4. GOVERNMENT SECTOR (110 QUESTIONS) ====================
  function buildGovernmentBank() {
    const list = [];
    let n = 1;
    const pushQ = (topic, difficulty, q, opts, ans, exp) => {
      list.push({ id: `gov-q-${String(n++).padStart(3, "0")}`, deptId: "government", topic, difficulty, q, opts, ans, exp });
    };

    const curatedGov = [
      ["CAG & Govt Audit", "Basic", "Under which Article of the Constitution of India is the Comptroller and Auditor General (CAG) appointed?", ["Article 148", "Article 280", "Article 324", "Article 110"], 0, "Article 148 establishes the independent office of the CAG of India."],
      ["CAG & Govt Audit", "Intermediate", "Splitting a single procurement into multiple smaller bills below tender limit to avoid open bidding violates:", ["General Financial Rules (GFR) Canons of Financial Propriety", "Section 80C of Income Tax Act", "Basel III Capital Norm", "SEBI LODR Regulation 33"], 0, "GFR Rules 149/161 prohibit splitting demands to circumvent financial powers or open tendering."],
      ["CAG & Govt Audit", "Intermediate", "Audit that examines whether public sector undertakings like NTPC Ltd. achieved outcomes with Economy, Efficiency & Effectiveness (3Es) is:", ["Performance Audit", "Vouching Audit", "Cash Audit", "Secretarial Audit"], 0, "CAG Performance Audits evaluate Economy, Efficiency, and Effectiveness (3Es)."],
      ["CAG & Govt Audit", "Intermediate", "In government accounting, all revenues received by the Government of India and loans raised go into:", ["Consolidated Fund of India (Article 266(1))", "Contingency Fund of India", "Public Account of India", "RBI Statutory Reserve"], 0, "Article 266(1) defines the Consolidated Fund of India; withdrawals require Parliamentary Appropriation Act."],
      ["Commercial Tax & GST", "Basic", "Who is the statutory Chairperson of the Goods and Services Tax (GST) Council under Article 279A?", ["Union Finance Minister", "Prime Minister", "RBI Governor", "CAG of India"], 0, "The Union Finance Minister chairs the GST Council with State Finance Ministers as members."],
      ["Commercial Tax & GST", "Intermediate", "E-Way Bill is mandatory for inter-state movement of goods (e.g., ITC Ltd. or Tata Steel Ltd. dispatches) when consignment value exceeds:", ["₹50,000", "₹25,000", "₹10,000", "₹2,00,000"], 0, "Rule 138 of CGST Rules requires an E-Way Bill when consignment value exceeds ₹50,000."],
      ["Commercial Tax & GST", "Intermediate", "Under Section 129(1)(a) of CGST Act, when the owner comes forward for release of detained taxable goods without valid documents, penalty is:", ["200% of tax payable on such goods", "50% of invoice value", "Flat ₹1,000", "10% of tax payable"], 0, "Finance Act 2021 amended Section 129(1)(a) to levy 200% penalty of tax payable on taxable goods."],
      ["Commercial Tax & GST", "Intermediate", "Which GST portal form is filed annually as a Reconciliation Statement (self-certified above ₹5 Cr turnover)?", ["GSTR-9C", "GSTR-3B", "GSTR-1", "CMP-08"], 0, "GSTR-9 is the annual return and GSTR-9C is the annual reconciliation statement."],
      ["RBI & Banking Policy", "Basic", "The policy interest rate at which RBI injects short-term liquidity to scheduled banks (SBI, HDFC Bank, ICICI Bank, Axis Bank) against G-Sec collateral is:", ["Repo Rate", "Reverse Repo Rate", "CRR", "Bank Deposit Rate"], 0, "Repo (Repurchase Option) Rate is RBI's primary policy signaling rate."],
      ["RBI & Banking Policy", "Basic", "Statutory Liquidity Ratio (SLR) is maintained by scheduled commercial banks in the form of:", ["Cash, Gold, or Unencumbered Approved Government Securities", "Unsecured Personal Loans", "Corporate Equity Shares", "Foreign Real Estate"], 0, "Section 24 of the Banking Regulation Act mandates SLR maintenance in liquid assets."],
      ["RBI & Banking Policy", "Intermediate", "Treasury Bills (T-Bills) issued by Government of India have standard tenors of:", ["91 days, 182 days, and 364 days", "7 days, 14 days, and 30 days", "2 years, 5 years, and 10 years", "180 days only"], 0, "GoI T-Bills are zero-coupon short-term money market instruments."],
      ["RBI & Banking Policy", "Intermediate", "Monetary Policy Committee (MPC) of RBI consists of how many members?", ["6 members (3 from RBI + 3 Govt-nominated)", "5 members", "10 members", "4 members"], 0, "The 6-member MPC meets bi-monthly to set the policy Repo Rate."],
      ["SSC & PSU Commerce", "Basic", "Which Constitutional Article deals with the Finance Commission that recommends Centre-State tax devolution?", ["Article 280", "Article 356", "Article 112", "Article 368"], 0, "Article 280 mandates the President to constitute a Finance Commission every 5 years."],
      ["SSC & PSU Commerce", "Basic", "Annual Financial Statement (Union Budget) is presented in Parliament under which Constitutional Article?", ["Article 112", "Article 123", "Article 148", "Article 279A"], 0, "Article 112 refers to the Annual Financial Statement of estimated receipts and expenditure."],
      ["SSC & PSU Commerce", "Intermediate", "Fiscal Deficit equals:", ["Total Expenditure minus Total Receipts excluding Borrowings", "Revenue Expenditure minus Revenue Receipts", "Primary Deficit minus Interest", "Exports minus Imports"], 0, "Fiscal deficit indicates the government's total borrowing requirement in a fiscal year."],
      ["SSC & PSU Commerce", "Intermediate", "Under Ind AS 2 (followed by Maharatna PSUs like NTPC Ltd.), Inventories are valued at:", ["Lower of Cost or Net Realizable Value (NRV)", "Market Selling Price only", "Historical Cost regardless of damage", "Replacement Cost plus 10%"], 0, "Conservatism requires valuing inventory at Cost or NRV, whichever is lower."],
      ["SSC & PSU Commerce", "Intermediate", "For an NTPC Ltd. or SBI statutory audit, contingent liabilities (e.g., disputed tax demands) are disclosed:", ["By way of Notes to Accounts (off-Balance Sheet)", "As Current Assets", "Directly deducted from Share Capital", "Ignored until paid"], 0, "Ind AS 37 / Schedule III requires disclosure of contingent liabilities in Notes to Accounts."],
      ["SSC & PSU Commerce", "Basic", "Which section of Income Tax Act allows deduction up to ₹25,000 (₹50,000 for senior citizens) on Health Insurance Premium?", ["Section 80D", "Section 80C", "Section 80G", "Section 24(b)"], 0, "Section 80D covers medical insurance premia and preventive health checkups."]
    ];
    curatedGov.forEach((c) => pushQ(c[0], c[1], c[2], c[3], c[4], c[5]));

    for (let i = 0; i < 24; i++) {
      const markup = 20 + (i % 6) * 5;
      const disc = 10 + (i % 3) * 5;
      const net = ((1 + markup / 100) * (1 - disc / 100) - 1) * 100;
      const ansStr = `${net.toFixed(2)}%`;
      const { opts, ans } = makeMCQ(i + 4, ansStr, [`${(markup - disc).toFixed(2)}%`, `${(net + 3.5).toFixed(2)}%`, `${(net - 2.5).toFixed(2)}%`]);
      pushQ("Quantitative Aptitude", i < 12 ? "Basic" : "Intermediate", `A trader marks goods ${markup}% above Cost Price and allows a ${disc}% discount on Marked Price. What is the net profit %?`, opts, ans, `Let CP = 100. MP = ${100 + markup}. SP = ${100 + markup} × ${(100 - disc) / 100} = ${(100 + net).toFixed(2)}. Net Profit = ${ansStr}.`);
    }

    for (let i = 0; i < 24; i++) {
      if (i % 2 === 0) {
        const len = 150 + (i % 6) * 30;
        const sec = 6 + (i % 4) * 3;
        const kmh = ((len / sec) * 18) / 5;
        const ansStr = `${kmh.toFixed(1)} km/h`;
        const { opts, ans } = makeMCQ(i + 11, ansStr, [`${(len / sec).toFixed(1)} km/h`, `${(kmh + 12).toFixed(1)} km/h`, `${Math.max(10, kmh - 9).toFixed(1)} km/h`]);
        pushQ("Quantitative Aptitude", "Basic", `A ${len}m long railway train crosses a signal pole in ${sec} seconds. Find its speed in km/h (RRB NTPC Pattern):`, opts, ans, `Speed = ${len}/${sec} m/s × 18/5 = ${ansStr}.`);
      } else {
        const p = (1 + (i % 8)) * 10000;
        const r = 5 + (i % 5);
        const ciDiff = Math.round(p * Math.pow(r / 100, 2));
        const { opts, ans } = makeMCQ(i + 15, fmtINR(ciDiff), [fmtINR(ciDiff * 2), fmtINR(Math.round((p * r * 2) / 100)), fmtINR(ciDiff + 150)]);
        pushQ("Quantitative Aptitude", "Intermediate", `Find the difference between Compound Interest and Simple Interest on ${fmtINR(p)} at ${r}% p.a. for 2 years:`, opts, ans, `2-Year CI − SI = P × (r/100)^2 = ${fmtINR(p)} × (${r}/100)^2 = ${fmtINR(ciDiff)}.`);
      }
    }

    for (let i = 0; i < 22; i++) {
      if (i % 2 === 0) {
        const base = 3 + (i % 6);
        const ratio = 2 + (i % 2);
        const t1 = base;
        const t2 = t1 * ratio;
        const t3 = t2 * ratio;
        const t4 = t3 * ratio;
        const t5 = t4 * ratio;
        const { opts, ans } = makeMCQ(i + 7, String(t5), [String(t4 + t2), String(t5 + ratio * 2), String(t4 * (ratio + 1))]);
        pushQ("Reasoning & DI", "Basic", `Find the next number in the series: ${t1}, ${t2}, ${t3}, ${t4}, ?`, opts, ans, `Each term is multiplied by ${ratio}: ${t4} × ${ratio} = ${t5}.`);
      } else {
        const q1 = 200 + i * 10;
        const q2 = q1 + 60;
        const pct = (((q2 - q1) / q1) * 100).toFixed(1) + "%";
        const { opts, ans } = makeMCQ(i + 13, pct, [`${(((q2 - q1) / q2) * 100).toFixed(1)}%`, `${(((q2 - q1) / q1) * 100 + 4.5).toFixed(1)}%`, "15.0%"]);
        pushQ("Reasoning & DI", "Intermediate", `State commercial tax collection rose from ₹${q1} Cr in FY24 to ₹${q2} Cr in FY25. What is the percentage growth?`, opts, ans, `Growth % = ((${q2} − ${q1}) / ${q1}) × 100 = ${pct}.`);
      }
    }

    const transitCos = [...CO.fmcg, ...CO.conglom];
    for (let i = 0; i < 22; i++) {
      const comp = transitCos[i % transitCos.length];
      const val = (2 + (i % 9)) * 100000;
      const rate = i % 2 === 0 ? 18 : 12;
      const tax = Math.round(val * (rate / 100));
      const penalty = tax * 2;
      const { opts, ans } = makeMCQ(i + 19, fmtINR(penalty), [fmtINR(tax), fmtINR(Math.round(val * 0.5)), fmtINR(penalty + 10000)]);
      pushQ(
        "Commercial Tax & GST",
        "Intermediate",
        `Commercial Tax Officer case: Consignment from a ${comp} dealer valued at ${fmtINR(val)} (${rate}% GST = ${fmtINR(tax)}) is detained without valid E-Way Bill. Under Sec 129(1)(a) (owner comes forward), compute penalty:`,
        opts,
        ans,
        `Tax = ${fmtINR(tax)}. Under Sec 129(1)(a), penalty = 200% of tax payable = 2 × ${fmtINR(tax)} = ${fmtINR(penalty)}.`
      );
    }

    return list;
  }

  // ==================== 5. TECH & MODERN ROLES (110 QUESTIONS) ====================
  function buildTechBank() {
    const list = [];
    let n = 1;
    const pushQ = (topic, difficulty, q, opts, ans, exp) => {
      list.push({ id: `tech-q-${String(n++).padStart(3, "0")}`, deptId: "tech", topic, difficulty, q, opts, ans, exp });
    };

    const curatedTech = [
      ["SAP FICO", "Basic", "Which SAP FICO T-Code is used by finance teams (e.g., at Tata Steel Ltd. or Reliance Industries Ltd.) to enter a G/L Account Document directly?", ["FB50", "FB60", "FB70", "F-53"], 0, "FB50 posts General Ledger entries (Document Type SA)."],
      ["SAP FICO", "Basic", "Which SAP T-Code records an incoming Vendor Invoice in Accounts Payable (without MM PO)?", ["FB60", "FB50", "F-28", "FS00"], 0, "FB60 posts vendor invoices in FI-AP using Document Type KR."],
      ["SAP FICO", "Intermediate", "In SAP FI, what is the standard Posting Key for Crediting a Vendor account?", ["31", "40", "50", "01"], 0, "Standard SAP posting keys: 40 (Dr G/L), 50 (Cr G/L), 31 (Cr Vendor), 25 (Dr Vendor Payment), 01 (Dr Customer)."],
      ["SAP FICO", "Intermediate", "Which SAP T-Code is used to post an Incoming Customer Payment and clear open AR items?", ["F-28", "F-53", "FB70", "FBL1N"], 0, "F-28 records incoming customer payments (Doc Type DZ); F-53 posts outgoing vendor payments."],
      ["SAP FICO", "Intermediate", "Which SAP report T-Code displays Vendor Line Items (open, cleared, overdue)?", ["FBL1N", "FBL5N", "FS10N", "OB52"], 0, "FBL1N = Vendor Line Items, FBL3N = G/L Line Items, FBL5N = Customer Line Items."],
      ["SAP FICO", "Intermediate", "During Procure-to-Pay (MM-FI) integration at Larsen & Toubro (L&T), Goods Receipt (MIGO) triggers:", ["Dr. Inventory A/c / Cr. GR/IR Clearing A/c", "Dr. Vendor A/c / Cr. Bank A/c", "Dr. Customer A/c / Cr. Revenue A/c", "Dr. Capital A/c / Cr. Asset A/c"], 0, "At MIGO (GR), Inventory is debited and GR/IR Clearing is credited until MIRO invoice verification."],
      ["SAP FICO", "Intermediate", "Which SAP T-Code opens and closes Accounting Posting Periods?", ["OB52", "FB01", "OX02", "MIRO"], 0, "OB52 controls open/closed posting period variants by account type and fiscal period."],
      ["BI & Data Analytics", "Basic", "In SQL, which clause filters aggregated grouped results AFTER a GROUP BY operation?", ["HAVING", "WHERE", "ORDER BY", "DISTINCT"], 0, "WHERE filters raw rows before grouping; HAVING filters grouped aggregates (e.g., HAVING SUM(revenue) > 50000)."],
      ["BI & Data Analytics", "Basic", "In Power BI, the formula language used by TCS & Infosys analysts to write dynamic KPI measures is:", ["DAX (Data Analysis Expressions)", "HTML", "SAP ABAP", "CSS Grid"], 0, "Power BI uses DAX for dynamic measures and Power Query (M) for ETL transformations."],
      ["BI & Data Analytics", "Intermediate", "In MS Excel, which function looks up a value in a table without breaking when columns are inserted?", ["XLOOKUP / INDEX-MATCH", "SUMIF", "CONCATENATE", "TODAY"], 0, "XLOOKUP and INDEX-MATCH are resilient to column insertions compared to static VLOOKUP column indices."],
      ["BI & Data Analytics", "Intermediate", "In E-Commerce Operations (e.g., Dabur or Britannia D2C portals), 'RTO %' on Cash-on-Delivery orders stands for:", ["Return to Origin % (undelivered orders returned to seller warehouse)", "Real Time Optimization", "Retail Tax Output", "Revenue Turnover Ratio"], 0, "High RTO % erodes D2C profitability due to two-way shipping and blocked inventory."],
      ["Digital Marketing & E-Com", "Basic", "In Digital Marketing, CTR (Click-Through Rate) equals:", ["(Total Clicks / Total Impressions) × 100", "(Total Revenue / Ad Spend) × 100", "(Ad Spend / Conversions)", "(Orders / Clicks) × 100"], 0, "CTR measures ad creative relevance = Clicks divided by Impressions."],
      ["Digital Marketing & E-Com", "Intermediate", "An FMCG D2C brand (like Nestlé India or HUL) has 40% Gross Margin on sales. What is its Break-Even ROAS?", ["2.50x (1 / 0.40)", "4.00x", "1.40x", "0.40x"], 0, "Break-Even ROAS = 1 / Gross Margin % = 1 / 0.40 = 2.50x."],
      ["Financial Modeling", "Basic", "In a 3-Statement Financial Model, Net Income from the Income Statement flows directly into:", ["Cash Flow from Operations (top line) & Retained Earnings on Balance Sheet", "Long-Term Debt only", "Cost of Goods Sold", "Share Premium only"], 0, "Net Income links P&L to both Operating Cash Flow and Shareholders' Equity (Retained Earnings)."],
      ["Financial Modeling", "Intermediate", "Free Cash Flow to Firm (FCFF) represents cash available to:", ["All capital providers (both Debt holders and Equity shareholders)", "Equity shareholders only after debt repayments", "Vendors only", "Tax authorities"], 0, "FCFF = NOPAT + D&A − CapEx − ΔWorking Capital, discounted at WACC to yield Enterprise Value."],
      ["Financial Modeling", "Intermediate", "To convert Enterprise Value (EV) into Equity Value for companies like Bharti Airtel Ltd. or Tata Motors Ltd., an analyst must:", ["Subtract Total Debt and Add Cash & Cash Equivalents", "Add Total Debt and Subtract Cash", "Multiply EV by Tax Rate", "Subtract Revenue from EV"], 0, "Equity Value = Enterprise Value − Total Debt + Cash."]
    ];
    curatedTech.forEach((c) => pushQ(c[0], c[1], c[2], c[3], c[4], c[5]));

    const biCos = [...CO.it, ...CO.fmcg];
    for (let i = 0; i < 24; i++) {
      const comp = biCos[i % biCos.length];
      const units = 300 + i * 25;
      const rev = units * (800 + (i % 5) * 100);
      const cost = Math.round(rev * (0.62 + (i % 4) * 0.04));
      const gp = rev - cost;
      const gm = ((gp / rev) * 100).toFixed(1) + "%";
      const { opts, ans } = makeMCQ(i + 5, gm, [`${(100 - parseFloat(gm)).toFixed(1)}%`, `${(parseFloat(gm) + 5.5).toFixed(1)}%`, `${(parseFloat(gm) - 4.0).toFixed(1)}%`]);
      pushQ("BI & Data Analytics", i < 12 ? "Basic" : "Intermediate", `${comp} BI Slice: ${units} units sold generating Revenue ${fmtINR(rev)} with COGS ${fmtINR(cost)}. Calculate Gross Margin %:`, opts, ans, `Gross Profit = ${fmtINR(gp)}. Gross Margin % = (${fmtINR(gp)} / ${fmtINR(rev)}) × 100 = ${gm}.`);
    }

    const sapBank = [
      ["FB50", "SA", "40", "50", "G/L-to-G/L Rent expense voucher"],
      ["FB60", "KR", "40", "31", "Non-PO Vendor Invoice in FI-AP"],
      ["F-53", "KZ", "25", "50", "Outgoing Payment to clear Vendor open item"],
      ["FB70", "DR", "01", "50", "Outgoing Customer Invoice in FI-AR"],
      ["F-28", "DZ", "40", "15", "Incoming Customer Payment clearing open AR"]
    ];
    const sapCos = [...CO.it, ...CO.auto];
    for (let i = 0; i < 22; i++) {
      const s = sapBank[i % sapBank.length];
      const comp = sapCos[i % sapCos.length];
      if (i % 2 === 0) {
        const { opts, ans } = makeMCQ(i + 3, s[0], ["FB50", "FB60", "F-53", "FB70", "F-28", "OB52"].filter((x) => x !== s[0]));
        pushQ("SAP FICO", i < 10 ? "Basic" : "Intermediate", `${comp} ERP Desk #${i + 1}: Which SAP T-Code executes "${s[4]}" (Doc Type ${s[1]})?`, opts, ans, `${s[0]} executes "${s[4]}" using Document Type ${s[1]}.`);
      } else {
        const { opts, ans } = makeMCQ(i + 7, s[1], ["SA", "KR", "KZ", "DR", "DZ"].filter((x) => x !== s[1]));
        pushQ("SAP FICO", "Intermediate", `${comp} ERP Config #${i + 1}: When posting "${s[4]}" via ${s[0]} (Debit Key ${s[2]} / Credit Key ${s[3]}), which standard Document Type applies?`, opts, ans, `Document Type ${s[1]} is the standard SAP FI document type for ${s[0]} (${s[4]}).`);
      }
    }

    for (let i = 0; i < 24; i++) {
      const brand = CO.fmcg[i % CO.fmcg.length];
      if (i % 2 === 0) {
        const spend = (4 + (i % 7)) * 10000;
        const cpc = 10 + (i % 4) * 5;
        const clicks = Math.round(spend / cpc);
        const convRate = 3 + (i % 3);
        const orders = Math.round((clicks * convRate) / 100);
        const aov = 1800 + (i % 4) * 200;
        const rev = orders * aov;
        const roas = (rev / spend).toFixed(2) + "x";
        const { opts, ans } = makeMCQ(i + 9, roas, [`${(spend / rev).toFixed(2)}x`, `${(rev / spend + 1.2).toFixed(2)}x`, `${Math.max(0.5, rev / spend - 0.9).toFixed(2)}x`]);
        pushQ("Digital Marketing & E-Com", "Intermediate", `${brand} D2C campaign: Ad Spend ${fmtINR(spend)} at CPC ₹${cpc} (${clicks} clicks). Conversion rate is ${convRate}% (${orders} orders) with AOV ${fmtINR(aov)}. Calculate ROAS:`, opts, ans, `Revenue = ${orders} × ${fmtINR(aov)} = ${fmtINR(rev)}. ROAS = ${fmtINR(rev)} / ${fmtINR(spend)} = ${roas}.`);
      } else {
        const spend = (5 + (i % 6)) * 10000;
        const orders = 50 + (i % 5) * 25;
        const cac = Math.round(spend / orders);
        const { opts, ans } = makeMCQ(i + 13, fmtINR(cac), [fmtINR(cac + 250), fmtINR(Math.max(100, cac - 180)), fmtINR(Math.round(spend / (orders * 2)))]);
        pushQ("Digital Marketing & E-Com", "Basic", `${brand} online store spends ${fmtINR(spend)} and acquires ${orders} new customers. Compute Customer Acquisition Cost (CAC):`, opts, ans, `CAC = Total Ad Spend / New Customers = ${fmtINR(spend)} / ${orders} = ${fmtINR(cac)}.`);
      }
    }

    const dcfCos = [...CO.pharma, ...CO.conglom];
    for (let i = 0; i < 24; i++) {
      const comp = dcfCos[i % dcfCos.length];
      if (i % 2 === 0) {
        const rev = 100 + (i % 6) * 20;
        const margin = 20 + (i % 4) * 5;
        const ebitda = rev * (margin / 100);
        const tax = ebitda * 0.25;
        const capex = rev * 0.05;
        const fcff = (ebitda - tax - capex).toFixed(2);
        const { opts, ans } = makeMCQ(i + 11, `₹${fcff} Cr`, [`₹${ebitda.toFixed(2)} Cr`, `₹${(ebitda - tax).toFixed(2)} Cr`, `₹${(Number(fcff) + 6.5).toFixed(2)} Cr`]);
        pushQ("Financial Modeling", "Intermediate", `${comp} DCF Case: Year-1 Revenue is ₹${rev} Cr, EBITDA margin ${margin}%, effective tax 25% on EBITDA (zero D&A), and CapEx 5% of Revenue. Compute Year-1 FCFF:`, opts, ans, `EBITDA = ₹${ebitda.toFixed(2)} Cr. Tax = ₹${tax.toFixed(2)} Cr. CapEx = ₹${capex.toFixed(2)} Cr. FCFF = ₹${fcff} Cr.`);
      } else {
        const fcf3 = 20 + (i % 5) * 5;
        const wacc = 12;
        const g = 4;
        const tv = (fcf3 * (1 + g / 100)) / ((wacc - g) / 100);
        const { opts, ans } = makeMCQ(i + 17, `₹${tv.toFixed(1)} Cr`, [`₹${(fcf3 / 0.08).toFixed(1)} Cr`, `₹${(tv + 25).toFixed(1)} Cr`, `₹${(tv * 0.7).toFixed(1)} Cr`]);
        pushQ("Financial Modeling", "Intermediate", `${comp} Valuation Model: Year-3 FCFF is ₹${fcf3} Cr, WACC is 12%, and terminal growth (g) is 4%. Compute Terminal Value at Year 3:`, opts, ans, `TV = FCFF₃ × (1 + g) / (WACC − g) = ${fcf3} × 1.04 / 0.08 = ₹${tv.toFixed(1)} Cr.`);
      }
    }

    return list;
  }

  window.BComApp.QUESTION_BANKS = {
    accounting: buildAccountingBank(),
    banking: buildBankingBank(),
    corporate: buildCorporateBank(),
    government: buildGovernmentBank(),
    tech: buildTechBank()
  };
})();
