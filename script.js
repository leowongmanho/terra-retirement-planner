document.addEventListener("DOMContentLoaded", () => {

  const steps =
    Array.from(
      document.querySelectorAll(".planner-step")
    );

  const prevBtn =
    document.getElementById("prevBtn");

  const nextBtn =
    document.getElementById("nextBtn");

  const stepLabel =
    document.getElementById("stepLabel");

  const progressBar =
    document.getElementById("progressBar");

  const plannerMainTitle =
    document.getElementById(
      "plannerMainTitle"
    );

  const lifestyleCards =
    document.querySelectorAll(".lifestyle-card");

  const todayExpenseInput =
    document.getElementById("todayExpense");

  const acceptedExpenseInput =
    document.getElementById("acceptedExpense");

  const age80Options =
    document.querySelectorAll(
      'input[name="age80ExpenseOption"]'
    );

  const mpfProfileCards =
    document.querySelectorAll(
      ".mpf-profile-card"
    );


  let currentStep = 1;
  let acceptedExpenseAuto = true;


  /* =================================
     基本工具
  ================================= */

  const number = (id) => {

    const el =
      document.getElementById(id);

    return el
      ? Number(el.value) || 0
      : 0;
  };


  const TERRA_CURRENCY = "HKD"; // All monetary values in the model are HKD, never raw foreign-currency amounts.

  const money = (value) => {

    return (
      "HK$ " +
      Math.round(value || 0)
        .toLocaleString("en-HK")
    );
  };


  const compactMoney = (value) => {

    const amount =
      Number(value) || 0;


    if (amount >= 1000000) {

      return (
        "HK$" +
        (amount / 1000000)
          .toFixed(1) +
        "M"
      );
    }


    if (amount >= 1000) {

      return (
        "HK$" +
        Math.round(amount / 1000) +
        "K"
      );
    }


    return (
      "HK$" +
      Math.round(amount)
    );
  };


  const percentage = (id) => {

    return number(id) / 100;
  };


  /* =================================
     客戶資料 / 規劃日期
  ================================= */

  function formatDateHK(value) {

    if (!value) {
      return "—";
    }


    const parts =
      String(value).split("-");


    if (parts.length !== 3) {
      return value;
    }


    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }


  function getClientInfo() {

    const nameEl =
      document.getElementById("clientName");


    const dateEl =
      document.getElementById("planningDate");


    return {
      clientName:
        nameEl && nameEl.value.trim()
          ? nameEl.value.trim()
          : "—",

      planningDate:
        dateEl ? dateEl.value : ""
    };
  }


  function addOneYearToDate(value) {

    if (!value) {
      return "";
    }


    const [
      year,
      month,
      day
    ] =
      value.split("-").map(Number);


    if (
      !year ||
      !month ||
      !day
    ) {
      return "";
    }


    const date =
      new Date(
        year + 1,
        month - 1,
        day
      );


    return [
      date.getFullYear(),
      String(
        date.getMonth() + 1
      ).padStart(2, "0"),
      String(
        date.getDate()
      ).padStart(2, "0")
    ].join("-");
  }


  function setDefaultPlanningDate() {

    const dateEl =
      document.getElementById(
        "planningDate"
      );


    if (
      !dateEl ||
      dateEl.value
    ) {
      return;
    }


    const today =
      new Date();


    const localDate = [
      today.getFullYear(),
      String(
        today.getMonth() + 1
      ).padStart(2, "0"),
      String(
        today.getDate()
      ).padStart(2, "0")
    ].join("-");


    dateEl.value =
      localDate;
  }


  /* =================================
     80歲後生活費選項
  ================================= */

  function shouldReduceAfter80() {

    const selected =
      document.querySelector(
        'input[name="age80ExpenseOption"]:checked'
      );


    if (!selected) {

      return true;
    }


    return (
      selected.value === "reduce"
    );
  }


  /* =================================
     基本退休資料
  ================================= */

  function getBasicData() {

    const currentAge =
      number("currentAge");

    const retirementAge =
      number("retirementAge");

    const lifeExpectancy =
      number("lifeExpectancy");

    const inflation =
      percentage("inflationRate");


    const yearsToRetire =
      Math.max(
        retirementAge -
        currentAge,
        0
      );


    const retirementYears =
      Math.max(
        lifeExpectancy -
        retirementAge,
        0
      );


    return {
      currentAge,
      retirementAge,
      lifeExpectancy,
      inflation,
      yearsToRetire,
      retirementYears
    };
  }

  function getExpenseSplit() {
    let essentialPct = Math.max(0, Math.min(number("essentialExpensePct"), 100));
    let enjoymentPct = Math.max(0, Math.min(number("enjoymentExpensePct"), 100));
    if (essentialPct + enjoymentPct <= 0) {
      essentialPct = 70;
      enjoymentPct = 30;
    }
    return { essentialPct, enjoymentPct };
  }

  function updateExpenseSplitPreview() {
    const total = number("todayExpense");
    const split = getExpenseSplit();
    const essentialEl = document.getElementById("essentialExpensePreview");
    const enjoymentEl = document.getElementById("enjoymentExpensePreview");
    if (essentialEl) essentialEl.textContent = money(total * split.essentialPct / 100) + " / 月";
    if (enjoymentEl) enjoymentEl.textContent = money(total * split.enjoymentPct / 100) + " / 月";
  }

  function getMpfAccessAge() {
    const selected = document.querySelector('input[name="mpfAccessAge"]:checked');
    return selected ? Number(selected.value) || 65 : 65;
  }

  function getSemiRetirementData() {
    const enabledEl = document.getElementById("semiRetirementEnabled");
    const basic = getBasicData();
    const enabled = Boolean(enabledEl && enabledEl.checked);
    const income = enabled ? number("semiRetirementIncome") : 0;
    const startAge = enabled ? (number("semiRetirementStartAge") || basic.retirementAge) : basic.retirementAge;
    const endAge = enabled ? (number("semiRetirementEndAge") || Math.min(getMpfAccessAge(), basic.lifeExpectancy)) : basic.retirementAge;
    return { enabled, income, startAge, endAge: Math.max(endAge, startAge) };
  }

  function getSemiRetirementIncomeAtAge(age) {
    const data = getSemiRetirementData();
    return data.enabled && data.income > 0 && age >= data.startAge && age < data.endAge
      ? data.income
      : 0;
  }

  function syncSemiRetirementUI() {
    const data = getSemiRetirementData();
    const fields = document.getElementById("semiRetirementFields");
    const preview = document.getElementById("incomeSemiRetirementPreview");
    if (fields) fields.hidden = !data.enabled;
    if (preview) preview.textContent = money(data.enabled ? data.income : 0);
  }


  /* =================================
     退休第一年生活費
  ================================= */

  function calculateSuggestedExpense() {

    const {
      yearsToRetire,
      inflation,
      retirementAge
    } = getBasicData();


    const todayExpense =
      number("todayExpense");


    let suggested =
      todayExpense *
      Math.pow(
        1 + inflation,
        yearsToRetire
      );


    if (
      retirementAge >= 80 &&
      shouldReduceAfter80()
    ) {

      suggested *= 0.70;
    }


    const output =
      document.getElementById(
        "suggestedExpense"
      );


    if (output) {

      output.textContent =
        todayExpense > 0

          ? money(suggested) +
            " / 月"

          : "HK$ —";
    }


    return suggested;
  }


  function updateSuggestedAndAccepted() {

    const suggested =
      calculateSuggestedExpense();


    if (
      acceptedExpenseInput &&
      acceptedExpenseAuto
    ) {

      acceptedExpenseInput.value =
        suggested > 0
          ? Math.round(suggested)
          : "";
    }


    updateCashBufferTargetUI();
    return suggested;
  }


  function getRetirementMonthlyExpense() {

    const accepted =
      number("acceptedExpense");


    if (accepted > 0) {

      return accepted;
    }


    return calculateSuggestedExpense();
  }


  /* =================================
     退休年度支出
  ================================= */

  function calculateRetirementExpenses() {

    const {
      retirementAge,
      retirementYears,
      inflation
    } = getBasicData();


    const firstMonthlyExpense =
      getRetirementMonthlyExpense();


    let totalExpense = 0;

    const rows = [];


    for (
      let year = 0;
      year < retirementYears;
      year++
    ) {

      const age =
        retirementAge +
        year;


      let factor = 1;


      if (
        retirementAge < 80 &&
        age >= 80 &&
        shouldReduceAfter80()
      ) {

        factor = 0.70;
      }


      const monthlyExpense =
        firstMonthlyExpense *
        Math.pow(
          1 + inflation,
          year
        ) *
        factor;


      const annualExpense =
        monthlyExpense *
        12;


      totalExpense +=
        annualExpense;


      rows.push({

        year:
          year + 1,

        age,

        monthlyExpense,

        annualExpense,

        reducedAfter80:
          age >= 80 &&
          shouldReduceAfter80()
      });
    }


    return {
      firstMonthlyExpense,
      totalExpense,
      rows
    };
  }


  /* =================================
     Step 2 圖表
  ================================= */

  function createExpenseTrendChart(rows) {

    if (
      !rows ||
      rows.length === 0
    ) {

      return "";
    }


    const width = 760;
    const height = 350;

    const paddingLeft = 76;
    const paddingRight = 30;
    const paddingTop = 38;
    const paddingBottom = 62;


    const chartWidth =
      width -
      paddingLeft -
      paddingRight;


    const chartHeight =
      height -
      paddingTop -
      paddingBottom;


    const values =
      rows.map(
        row =>
          row.annualExpense
      );


    const actualMaxValue =
      Math.max(...values);


    const minValue = 0;


    const maxValue =
      Math.max(
        actualMaxValue * 1.10,
        1
      );


    const range =
      maxValue -
      minValue;


    const points =
      rows.map(
        (row, index) => {

          const x =
            paddingLeft +
            (
              index /
              Math.max(
                rows.length - 1,
                1
              )
            ) *
            chartWidth;


          const normalized =
            (
              row.annualExpense -
              minValue
            ) /
            range;


          const y =
            paddingTop +
            chartHeight -
            normalized *
            chartHeight;


          return {
            x,
            y,
            year: row.year,
            age: row.age,
            value: row.annualExpense
          };
        }
      );


    const linePoints =
      points
        .map(
          point =>
            `${point.x},${point.y}`
        )
        .join(" ");


    const areaPoints =
      [

        `${paddingLeft},${paddingTop + chartHeight}`,

        ...points.map(
          point =>
            `${point.x},${point.y}`
        ),

        `${paddingLeft + chartWidth},${paddingTop + chartHeight}`

      ].join(" ");


    const horizontalLines = [];


    for (
      let i = 0;
      i <= 4;
      i++
    ) {

      const ratio =
        i / 4;


      const y =
        paddingTop +
        chartHeight -
        ratio *
        chartHeight;


      const value =
        minValue +
        ratio *
        range;


      horizontalLines.push(`

        <line
          x1="${paddingLeft}"
          y1="${y}"
          x2="${paddingLeft + chartWidth}"
          y2="${y}"
          stroke="#eadfcd"
          stroke-width="1"
        />


        <text
          x="${paddingLeft - 12}"
          y="${y + 5}"
          text-anchor="end"
          font-size="12"
          fill="#687386"
        >
          ${compactMoney(value)}
        </text>

      `);
    }


    const startPoint =
      points[0];


    const endPoint =
      points[
        points.length - 1
      ];


    const middlePoint =
      points[
        Math.floor(
          points.length / 2
        )
      ];


    const age80Point =
      points.find(
        point =>
          point.age === 80
      );


    let age80Marker = "";


    if (
      age80Point &&
      shouldReduceAfter80()
    ) {

      age80Marker = `

        <line
          x1="${age80Point.x}"
          y1="${paddingTop}"
          x2="${age80Point.x}"
          y2="${paddingTop + chartHeight}"
          stroke="#9f1020"
          stroke-width="2"
          stroke-dasharray="6 6"
        />


        <text
          x="${age80Point.x + 8}"
          y="${paddingTop + 18}"
          font-size="12"
          fill="#9f1020"
          font-weight="700"
        >
          80歲後 -30%
        </text>

      `;
    }


    const modeDescription =
      shouldReduceAfter80()

        ? "80歲後假設日常生活消費下降30%，其後繼續按通脹調整。"

        : "80歲後維持原有生活費水平，並繼續按通脹調整。";


    return `

      <div
        class="expense-chart-card"
        style="
          margin-top:22px;
          padding:22px;
          border:1px solid #eadfcd;
          border-radius:18px;
          background:#fffdf8;
        "
      >

        <h3
          style="
            margin:0 0 4px;
            color:#122f57;
          "
        >
          退休年度生活開支趨勢
        </h3>


        <p
          style="
            margin:0 0 16px;
            color:#687386;
            font-size:14px;
          "
        >
          ${modeDescription}
        </p>


        <div
          style="
            display:flex;
            gap:22px;
            flex-wrap:wrap;
            margin-bottom:14px;
            font-size:13px;
            color:#687386;
          "
        >

          <span>

            退休第一年：

            <strong
              style="
                color:#122f57;
              "
            >
              ${money(
                startPoint.value
              )} / 年
            </strong>

          </span>


          <span>

            最高年度支出：

            <strong
              style="
                color:#122f57;
              "
            >
              ${money(
                actualMaxValue
              )} / 年
            </strong>

          </span>

        </div>


        <div
          style="
            width:100%;
            overflow-x:auto;
          "
        >

          <svg
            viewBox="0 0 ${width} ${height}"
            width="100%"
            style="
              min-width:620px;
              display:block;
            "
          >

            <defs>

              <linearGradient
                id="expenseAreaGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >

                <stop
                  offset="0%"
                  stop-color="#d7a922"
                  stop-opacity="0.28"
                />

                <stop
                  offset="100%"
                  stop-color="#d7a922"
                  stop-opacity="0.02"
                />

              </linearGradient>

            </defs>


            ${horizontalLines.join("")}


            <polygon
              points="${areaPoints}"
              fill="url(#expenseAreaGradient)"
            />


            <polyline
              points="${linePoints}"
              fill="none"
              stroke="#d7a922"
              stroke-width="5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />


            ${age80Marker}


            ${points
              .map(
                (point, index) => {

                  const showPoint =
                    index === 0 ||
                    index ===
                      points.length - 1 ||
                    point.age === 80;


                  if (!showPoint) {

                    return "";
                  }


                  return `

                    <circle
                      cx="${point.x}"
                      cy="${point.y}"
                      r="6"
                      fill="#ffffff"
                      stroke="#9f1020"
                      stroke-width="3"
                    />

                  `;
                }
              )
              .join("")}


            <line
              x1="${paddingLeft}"
              y1="${paddingTop + chartHeight}"
              x2="${paddingLeft + chartWidth}"
              y2="${paddingTop + chartHeight}"
              stroke="#122f57"
              stroke-width="2"
            />


            <text
              x="${startPoint.x}"
              y="${height - 22}"
              text-anchor="start"
              font-size="13"
              fill="#687386"
            >
              ${startPoint.age}歲
            </text>


            <text
              x="${middlePoint.x}"
              y="${height - 22}"
              text-anchor="middle"
              font-size="13"
              fill="#687386"
            >
              ${middlePoint.age}歲
            </text>


            <text
              x="${endPoint.x}"
              y="${height - 22}"
              text-anchor="end"
              font-size="13"
              fill="#687386"
            >
              ${endPoint.age}歲
            </text>

          </svg>

        </div>

      </div>

    `;
  }


  /* =================================
     資產複利
  ================================= */

  function compoundValue(
    balance,
    annualRate,
    years
  ) {

    return (
      balance *
      Math.pow(
        1 + annualRate,
        years
      )
    );
  }


  /* =================================
     Step 3 資產計算
     銀行 + 定息 + 保險 + 股票 + 基金
  ================================= */

  function calculateAssets() {

    const {
      yearsToRetire
    } = getBasicData();


    const cashBalance =
      number("cashBalance");

    const fixedBalance =
      number("fixedBalance");

    const insuranceBalance =
      number("insuranceBalance");

    const stockBalance =
      number("stockBalance");

    const fundBalance =
      number("fundBalance");


    const cash =
      compoundValue(
        cashBalance,
        percentage("cashReturn"),
        yearsToRetire
      );


    const fixed =
      compoundValue(
        fixedBalance,
        percentage("fixedReturn"),
        yearsToRetire
      );


    const insurance =
      compoundValue(
        insuranceBalance,
        percentage("insuranceReturn"),
        yearsToRetire
      );


    const stock =
      compoundValue(
        stockBalance,
        percentage("stockReturn"),
        yearsToRetire
      );


    const fund =
      compoundValue(
        fundBalance,
        percentage("fundReturn"),
        yearsToRetire
      );


    const currentTotal =
      cashBalance +
      fixedBalance +
      insuranceBalance +
      stockBalance +
      fundBalance;


    const futureTotal =
      cash +
      fixed +
      insurance +
      stock +
      fund;


    return {

      cashBalance,
      fixedBalance,
      insuranceBalance,
      stockBalance,
      fundBalance,

      cash,
      fixed,
      insurance,
      stock,
      fund,

      currentTotal,

      futureTotal,

      growth:
        futureTotal -
        currentTotal,

      total:
        futureTotal
    };
  }


  /* =================================
     Step 3 資產增值預覽
  ================================= */

  function updateAssetSummary() {

    const step3 =
      document.querySelector(
        '.planner-step[data-step="3"]'
      );


    if (!step3) {

      return;
    }


    let container =
      document.getElementById(
        "assetProjectionSummary"
      );


    if (!container) {

      container =
        document.createElement(
          "div"
        );


      container.id =
        "assetProjectionSummary";


      step3.appendChild(
        container
      );
    }


    const data =
      calculateAssets();


    const {
      yearsToRetire
    } = getBasicData();


    function assetCard(
      title,
      current,
      future
    ) {

      const growth =
        future -
        current;


      return `

        <div
          style="
            padding:18px;
            border:1px solid #eadfcd;
            border-radius:16px;
            background:#fffdf8;
          "
        >

          <div
            style="
              font-size:16px;
              font-weight:800;
              color:#122f57;
              margin-bottom:12px;
            "
          >
            ${title}
          </div>


          <div
            style="
              display:grid;
              grid-template-columns:
                repeat(
                  3,
                  minmax(0,1fr)
                );
              gap:12px;
            "
          >

            <div>

              <span
                style="
                  display:block;
                  color:#687386;
                  font-size:13px;
                "
              >
                現有金額
              </span>

              <strong
                style="
                  display:block;
                  margin-top:4px;
                  color:#122f57;
                  font-size:18px;
                "
              >
                ${money(current)}
              </strong>

            </div>


            <div>

              <span
                style="
                  display:block;
                  color:#687386;
                  font-size:13px;
                "
              >
                預計增值
              </span>

              <strong
                style="
                  display:block;
                  margin-top:4px;
                  color:#9f1020;
                  font-size:18px;
                "
              >
                + ${money(growth)}
              </strong>

            </div>


            <div>

              <span
                style="
                  display:block;
                  color:#687386;
                  font-size:13px;
                "
              >
                退休時預計
              </span>

              <strong
                style="
                  display:block;
                  margin-top:4px;
                  color:#122f57;
                  font-size:18px;
                "
              >
                ${money(future)}
              </strong>

            </div>

          </div>

        </div>

      `;
    }


    container.innerHTML = `

      <div
        style="
          margin-top:30px;
        "
      >

        <h3
          style="
            margin-bottom:6px;
          "
        >
          資產增值預覽
        </h3>


        <p
          style="
            color:#687386;
            margin-bottom:18px;
          "
        >

          根據你設定的預期回報率，
          以下估算現有資產在

          <strong
            style="
              color:#122f57;
            "
          >
            ${yearsToRetire} 年
          </strong>

          後退休時的預計價值。

        </p>


        <div
          style="
            display:grid;
            grid-template-columns:
              repeat(
                2,
                minmax(0,1fr)
              );
            gap:14px;
          "
        >

          ${assetCard(
            "銀行活期存款",
            data.cashBalance,
            data.cash
          )}


          ${assetCard(
            "定息戶口",
            data.fixedBalance,
            data.fixed
          )}


          ${assetCard(
            "保險戶口",
            data.insuranceBalance,
            data.insurance
          )}


          ${assetCard(
            "股票戶口",
            data.stockBalance,
            data.stock
          )}


          ${assetCard(
            "基金戶口",
            data.fundBalance,
            data.fund
          )}

        </div>


        <div
          style="
            margin-top:18px;
            padding:22px;
            border-radius:18px;
            background:#122f57;
            color:#ffffff;
          "
        >

          <div
            style="
              margin-bottom:14px;
              font-size:17px;
              font-weight:800;
            "
          >
            資產總覽
          </div>


          <div
            style="
              display:grid;
              grid-template-columns:
                repeat(
                  3,
                  minmax(0,1fr)
                );
              gap:16px;
            "
          >

            <div>

              <span
                style="
                  display:block;
                  opacity:0.72;
                  font-size:13px;
                "
              >
                現有總資產
              </span>

              <strong
                style="
                  display:block;
                  margin-top:5px;
                  font-size:22px;
                "
              >
                ${money(
                  data.currentTotal
                )}
              </strong>

            </div>


            <div>

              <span
                style="
                  display:block;
                  opacity:0.72;
                  font-size:13px;
                "
              >
                預計總增值
              </span>

              <strong
                style="
                  display:block;
                  margin-top:5px;
                  font-size:22px;
                  color:#d7a922;
                "
              >
                + ${money(
                  data.growth
                )}
              </strong>

            </div>


            <div>

              <span
                style="
                  display:block;
                  opacity:0.72;
                  font-size:13px;
                "
              >
                退休時預計總資產
              </span>

              <strong
                style="
                  display:block;
                  margin-top:5px;
                  font-size:22px;
                "
              >
                ${money(
                  data.futureTotal
                )}
              </strong>

            </div>

          </div>

        </div>


        <p
          style="
            margin-top:12px;
            color:#687386;
            font-size:13px;
            line-height:1.7;
          "
        >

          *以上只按你輸入的預期回報率作複利估算，
          不代表保證回報，實際結果可能有所不同。

        </p>

      </div>

    `;
  }


  /* =================================
     Step 4
     MPF 即時計算
  ================================= */

  function calculateMPF() {

    const {
      yearsToRetire
    } = getBasicData();


    const balance =
      number("mpfBalance");


    const monthly =
      number("mpfMonthly");


    const annualRate =
      percentage("mpfReturn");


    const months =
      yearsToRetire *
      12;


    const monthlyRate =
      annualRate /
      12;


    /* 現有 MPF 增值 */

    const futureBalance =
      balance *
      Math.pow(
        1 + annualRate,
        yearsToRetire
      );


    /* 每月供款未來價值 */

    let futureContribution = 0;


    if (months > 0) {

      if (
        monthlyRate > 0
      ) {

        futureContribution =
          monthly *
          (
            (
              Math.pow(
                1 + monthlyRate,
                months
              ) - 1
            ) /
            monthlyRate
          );

      } else {

        futureContribution =
          monthly *
          months;
      }
    }


    /*
      真正供款本金
      不包括投資增值
    */

    const contributionPrincipal =
      monthly *
      months;


    const total =
      futureBalance +
      futureContribution;


    /*
      投資增值 =
      最終總值
      - 現有MPF本金
      - 未來新增供款本金
    */

    const investmentGrowth =
      total -
      balance -
      contributionPrincipal;


    /* 預計退休時 MPF */

    const output =
      document.getElementById(
        "futureMPF"
      );


    if (output) {

      output.textContent =
        money(total);
    }


    /* 現有 MPF */

    const currentPreview =
      document.getElementById(
        "mpfCurrentPreview"
      );


    if (currentPreview) {

      currentPreview.textContent =
        money(balance);
    }


    /* 新增供款本金 */

    const contributionPreview =
      document.getElementById(
        "mpfContributionPreview"
      );


    if (contributionPreview) {

      contributionPreview.textContent =
        money(
          contributionPrincipal
        );
    }


    /* 預計投資增值 */

    const growthPreview =
      document.getElementById(
        "mpfGrowthPreview"
      );


    if (growthPreview) {

      growthPreview.textContent =
        (
          investmentGrowth >= 0
            ? "+ "
            : ""
        ) +
        money(
          investmentGrowth
        );
    }


    /* 距離退休 */

    const yearsPreview =
      document.getElementById(
        "mpfYearsPreview"
      );


    if (yearsPreview) {

      yearsPreview.textContent =
        `${yearsToRetire} 年`;
    }


    return total;
  }


  /* =================================
     固定退休收入
  ================================= */

  function calculateRetirementIncome() {

    const {
      retirementYears
    } = getBasicData();


    const monthlyIncome =
      number("governmentSupport") +
      number("familySupport") +
      number("rentalIncome") +
      number("hkAnnuity") +
      number("reverseMortgage") +
      number("otherIncome");


    const totalIncome =
      monthlyIncome *
      12 *
      retirementYears;


    return {
      monthlyIncome,
      totalIncome
    };
  }


  /* =================================
     退休缺口
  ================================= */

  function calculateGap() {

    const expense =
      calculateRetirementExpenses();


    const assets =
      calculateAssets();


    const mpf =
      calculateMPF();


    const income =
      calculateRetirementIncome();


    const totalAssets =
      assets.total +
      mpf;


    const gap =
      expense.totalExpense -
      totalAssets -
      income.totalIncome;


    return {

      expense,
      assets,
      mpf,
      income,
      totalAssets,
      gap
    };
  }


  /* =================================
     Step 2 顯示
  ================================= */

  function updateExpenseSummary() {

    const container =
      document.getElementById(
        "expenseSummary"
      );


    if (!container) {

      return;
    }


    const data =
      calculateRetirementExpenses();


    if (
      !data.firstMonthlyExpense
    ) {

      container.innerHTML =
        "<p>請先完成第一步的退休生活費設定。</p>";

      return;
    }


    const {
      retirementYears
    } = getBasicData();


    const chart =
      createExpenseTrendChart(
        data.rows
      );


    let html = `

      <div class="result-grid">

        <div class="calculation-preview">

          <p>
            退休第一年每月生活費
          </p>

          <strong>
            ${money(
              data.firstMonthlyExpense
            )}
          </strong>

        </div>


        <div class="calculation-preview">

          <p>
            預計退休年期
          </p>

          <strong>
            ${retirementYears} 年
          </strong>

        </div>

      </div>


      <div class="calculation-preview">

        <p>
          整個退休期估算總支出
        </p>

        <strong>
          ${money(
            data.totalExpense
          )}
        </strong>

      </div>


      ${chart}


      <div
        style="
          margin-top:18px;
          padding:15px 18px;
          background:#fff8f7;
          border-left:4px solid #9f1020;
          border-radius:10px;
          color:#27364a;
          font-size:14px;
          line-height:1.75;
        "
      >

        <strong>
          提示：
        </strong>


        ${
          shouldReduceAfter80()

            ? `
              本規劃假設 80 歲後日常生活消費下降 30%，
              並在其後年份繼續按通脹調整；
              實際支出仍會因個人生活模式及醫療需要而有所不同。
            `

            : `
              你已選擇維持80歲後原有生活費水平，
              系統會繼續按通脹調整；
              實際支出仍會因個人生活模式及醫療需要而有所不同。
            `
        }

      </div>


      <h3
        style="
          margin-top:28px;
        "
      >
        退休年度支出預覽
      </h3>

    `;

    const firstFive = data.rows.slice(0, Math.min(5, data.rows.length));
    const lastThree = data.rows.length > 5 ? data.rows.slice(-3) : [];

    const renderExpenseRows = rows => rows.map(
      row => `
        <div style="display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid #f0ebe1;">
          <span style="color:#687386;font-size:12px;">${row.age}歲 · 第${row.year}年</span>
          <strong style="color:#122f57;font-size:12px;">${money(row.annualExpense)}</strong>
        </div>
      `
    ).join("");

    const firstAnnual =
      data.rows[0]
        ? data.rows[0].annualExpense
        : 0;

    const lastAnnual =
      data.rows.length
        ? data.rows[data.rows.length - 1].annualExpense
        : 0;

    const expenseIncreasePct =
      firstAnnual > 0
        ? ((lastAnnual / firstAnnual) - 1) * 100
        : 0;


    html += `
      <div style="display:grid;grid-template-columns:1fr 56px 1fr;gap:12px;align-items:stretch;margin-top:10px;">
        <div style="padding:14px;border:1px solid #eadfcd;border-radius:14px;background:#fffdf8;">
          <strong style="display:block;color:#122f57;font-size:14px;margin-bottom:6px;">退休初期 · 首5年</strong>
          ${renderExpenseRows(firstFive)}
        </div>

        <div style="display:flex;align-items:center;justify-content:center;color:#d7a922;font-size:26px;font-weight:900;">…</div>

        <div style="padding:14px;border:2px solid #d7a922;border-radius:14px;background:#fff9e8;">
          <strong style="display:block;color:#7f1020;font-size:14px;margin-bottom:6px;">退休後期 · 最後3年</strong>
          ${renderExpenseRows(lastThree)}
        </div>
      </div>

      <div style="margin-top:12px;padding:12px 14px;border-radius:12px;background:#122f57;color:#ffffff;display:flex;justify-content:center;align-items:center;gap:12px;flex-wrap:wrap;text-align:center;">
        <strong style="font-size:13px;">退休第1年 ${money(firstAnnual)}</strong>
        <span style="color:#d7a922;font-size:18px;font-weight:900;">→</span>
        <strong style="font-size:13px;">最後1年 ${money(lastAnnual)}</strong>
        <span style="color:#d7a922;font-size:13px;font-weight:900;">+${expenseIncreasePct.toFixed(0)}%</span>
      </div>
    `;


    container.innerHTML =
      html;
  }


  /* =================================
     第6步
  ================================= */

  function updateGapResult() {

    const data =
      calculateGap();


    const totalExpense =
      document.getElementById(
        "totalExpenseResult"
      );


    const totalAssets =
      document.getElementById(
        "totalAssetsResult"
      );


    const income =
      document.getElementById(
        "incomeValueResult"
      );


    const gap =
      document.getElementById(
        "retirementGapResult"
      );


    if (totalExpense) {

      totalExpense.textContent =
        money(
          data.expense
            .totalExpense
        );
    }


    if (totalAssets) {

      totalAssets.textContent =
        money(
          data.totalAssets
        );
    }


    if (income) {

      income.textContent =
        money(
          data.income
            .totalIncome
        );
    }


    if (gap) {

      gap.textContent =
        data.gap > 0

          ? money(
              data.gap
            ) +
            " 缺口"

          : money(
              Math.abs(
                data.gap
              )
            ) +
            " 盈餘";
    }
  }


  /* =================================
     第8步
     解決方案 / Whole Picture
  ================================= */

  function getOneOffWithdrawalMode() {
    const selected =
      document.querySelector(
        'input[name="oneOffWithdrawalMode"]:checked'
      );

    return selected
      ? selected.value
      : "normal";
  }


  function calculateOneOffFourPercentProjection(
    startAssets,
    annualRate
  ) {

    const {
      retirementYears
    } = getBasicData();

    const initialAssets =
      Math.max(
        Number(startAssets) || 0,
        0
      );

    const annualWithdrawal =
      initialAssets * 0.04;

    let balance =
      initialAssets;

    let totalWithdrawn = 0;

    for (
      let year = 0;
      year < retirementYears;
      year++
    ) {

      const take =
        Math.min(
          balance,
          annualWithdrawal
        );

      balance -= take;
      totalWithdrawn += take;

      balance *=
        1 + annualRate;
    }

    return {
      initialAssets,
      annualWithdrawal,
      monthlyWithdrawal:
        annualWithdrawal / 12,
      totalWithdrawn,
      endingAssets:
        Math.max(balance, 0)
    };
  }


  function simulateFinalRetirementPicture(options = {}) {
    const simulation = options.simulation || calculateGap().simulation;
    const solution = calculateStep7Solutions();
    const fourPercent = getOneOffWithdrawalMode() === "fourPercent";

    const pools = {
      lump: Math.max(solution.lumpFuture || 0, 0),
      saving: Math.max(solution.savingFuture || 0, 0),
      oneOff: Math.max(solution.oneOffInvestmentFuture || 0, 0),
      tenYear: Math.max(solution.tenYearInvestmentFuture || 0, 0)
    };

    /*
      第8步 與 第7步 分開：
      第7步 負責累積方案；第8步 負責退休後實際使用次序。

      退休後方案使用次序：
      較需要管理／市場波動較高的投資資產較早使用，
      較簡單的儲蓄及整筆安排留到較後。
    */
    const solutionUseOrder = [
      "oneOff",
      "tenYear",
      "lump",
      "saving"
    ];

    const oneOffAnnualLimit = pools.oneOff * 0.04;
    let totalSolutionUsed = 0;
    let remainingGap = 0;

    const rows = simulation.rows.map(row => {
      let need = Math.max(row.unmetShortfall || 0, 0);

      const solutionWithdrawals = {
        lump: 0,
        saving: 0,
        oneOff: 0,
        tenYear: 0
      };

      const usePool = (key, limit = Infinity) => {
        if (need <= 0 || pools[key] <= 0) return;

        const take = Math.min(
          need,
          pools[key],
          limit
        );

        pools[key] -= take;
        need -= take;
        solutionWithdrawals[key] += take;
        totalSolutionUsed += take;
      };

      solutionUseOrder.forEach(key => {
        if (
          key === "oneOff" &&
          fourPercent
        ) {
          usePool(
            "oneOff",
            oneOffAnnualLimit
          );
        } else {
          usePool(key);
        }
      });

      if (
        fourPercent &&
        pools.oneOff > 0
      ) {
        pools.oneOff *=
          1 + percentage("oneOffInvestmentReturn");
      }

      remainingGap += need;

      return {
        ...row,
        solutionWithdrawals,
        solutionUsed:
          Object.values(solutionWithdrawals)
            .reduce((a, b) => a + b, 0),
        remainingShortfall: need,
        solutionBalances: { ...pools }
      };
    });

    return {
      rows,
      totalSolutionUsed,
      remainingGap,
      endingSolutionAssets:
        Object.values(pools)
          .reduce((a, b) => a + b, 0),
      solution,
      simulation,
      solutionUseOrder
    };
  }


  function createStep8GapTimelineChart(finalPicture) {
    const rows = finalPicture.rows || [];

    if (!rows.length) {
      return "";
    }

    const basic = getBasicData();
    const startAge = basic.retirementAge;
    const endAge = basic.lifeExpectancy;
    const totalYears = Math.max(endAge - startAge, 1);

    const originalShortfallRows =
      rows.filter(
        row =>
          (row.unmetShortfall || 0) > 0
      );

    const firstGapAge =
      originalShortfallRows.length
        ? originalShortfallRows[0].age
        : null;

    const baseEndAge =
      firstGapAge !== null
        ? Math.max(
            startAge,
            firstGapAge - 1
          )
        : endAge;

    const age80Pct =
      startAge < 80 &&
      endAge > 80
        ? (
            (80 - startAge) /
            totalYears
          ) * 100
        : null;

    const makeTrack = (
      leftPct,
      widthPct,
      color
    ) => `
      <div style="position:relative;height:18px;border-radius:999px;background:#eee7da;overflow:hidden;">
        ${
          age80Pct !== null
            ? `
              <div style="position:absolute;left:${age80Pct}%;top:0;width:2px;height:100%;background:#7f1020;opacity:.55;z-index:2;"></div>
            `
            : ""
        }
        <div style="position:absolute;left:${leftPct}%;width:${widthPct}%;height:100%;border-radius:999px;background:${color};"></div>
      </div>
    `;

    const baseWidthPct =
      Math.max(
        3,
        Math.min(
          100,
          (
            (baseEndAge - startAge + 1) /
            totalYears
          ) * 100
        )
      );

    const baseRow = `
      <div style="display:grid;grid-template-columns:150px 1fr 120px;gap:10px;align-items:center;margin:9px 0;">
        <strong style="color:#122f57;font-size:11px;">現有資產基礎</strong>
        ${makeTrack(0, baseWidthPct, "#bfc8d4")}
        <span style="text-align:right;color:#687386;font-size:10px;">
          ${
            firstGapAge !== null
              ? `${startAge}–${baseEndAge}歲`
              : `${startAge}–${endAge}歲`
          }
        </span>
      </div>
    `;

    const solutionKeys = [
      ["oneOff", "一次性投資", "#7f1020"],
      ["tenYear", "十年投資計劃", "#122f57"],
      ["lump", "靈活整筆投入", "#d7a922"],
      ["saving", "五年儲蓄計劃", "#6d7f99"]
    ];

    const bars =
      solutionKeys
        .map(
          ([key, label, color]) => {

            const usedRows =
              rows.filter(
                row =>
                  row.solutionWithdrawals &&
                  (
                    row.solutionWithdrawals[key] ||
                    0
                  ) > 0
              );

            if (!usedRows.length) {
              return "";
            }

            const first =
              usedRows[0].age;

            const last =
              usedRows[
                usedRows.length - 1
              ].age;

            const leftPct =
              Math.max(
                0,
                (
                  (first - startAge) /
                  totalYears
                ) * 100
              );

            const widthPct =
              Math.max(
                3,
                Math.min(
                  100 - leftPct,
                  (
                    (last - first + 1) /
                    totalYears
                  ) * 100
                )
              );

            const totalUsed =
              usedRows.reduce(
                (total, row) =>
                  total +
                  (
                    row.solutionWithdrawals[key] ||
                    0
                  ),
                0
              );

            return `
              <div style="display:grid;grid-template-columns:150px 1fr 120px;gap:10px;align-items:center;margin:9px 0;">
                <strong style="color:#122f57;font-size:11px;">${label}</strong>
                ${makeTrack(leftPct, widthPct, color)}
                <span style="text-align:right;color:#687386;font-size:10px;">${first}–${last}歲 · ${money(totalUsed)}</span>
              </div>
            `;
          }
        )
        .join("");

    const finalShortfallRows =
      rows.filter(
        row =>
          (row.remainingShortfall || 0) > 0
      );

    const resultText =
      finalShortfallRows.length
        ? `尚有缺口 ${money(finalPicture.remainingGap)}`
        : `已覆蓋至 ${endAge} 歲`;

    const age80Label =
      age80Pct !== null
        ? `
          <div style="display:grid;grid-template-columns:150px 1fr 120px;gap:10px;align-items:center;margin-bottom:4px;">
            <span></span>
            <div style="position:relative;height:14px;">
              <span style="position:absolute;left:${age80Pct}%;transform:translateX(-50%);color:#7f1020;font-size:8px;font-weight:900;white-space:nowrap;">80歲</span>
            </div>
            <span></span>
          </div>
        `
        : "";

    return `
      <div style="padding:14px;border:1px solid #eadfcd;border-radius:14px;background:#ffffff;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;">
          <span style="color:#687386;font-size:10px;">${startAge}歲</span>
          <strong style="color:${finalShortfallRows.length ? "#7f1020" : "#122f57"};font-size:12px;">${resultText}</strong>
          <span style="color:#687386;font-size:10px;">${endAge}歲</span>
        </div>

        ${age80Label}
        ${baseRow}
        ${
          bars ||
          '<div style="padding:12px;color:#687386;font-size:11px;text-align:center;">第7步尚未設定補位方案。</div>'
        }
      </div>
    `;
  }
  function createStep8GapPieChart(
    preparedResources,
    gapAmount
  ) {

    const prepared =
      Math.max(
        Number(preparedResources) || 0,
        0
      );

    const gap =
      Math.max(
        Number(gapAmount) || 0,
        0
      );

    const total =
      Math.max(
        prepared + gap,
        1
      );

    const preparedPct =
      Math.max(
        0,
        Math.min(
          100,
          (prepared / total) * 100
        )
      );

    const gapPct =
      Math.max(
        0,
        Math.min(
          100,
          (gap / total) * 100
        )
      );


    const size = 330;
    const cx = 165;
    const cy = 140;
    const radius = 108;
    const depth = 18;


    const gapAngle =
      gapPct / 100 * 360;

    const gapMidAngle = 220;

    const gapStartAngle =
      gapMidAngle -
      gapAngle / 2;

    const gapEndAngle =
      gapMidAngle +
      gapAngle / 2;


    const polar = (
      centerX,
      centerY,
      r,
      angleDeg
    ) => {

      const rad =
        (angleDeg - 90) *
        Math.PI /
        180;

      return {
        x:
          centerX +
          r * Math.cos(rad),

        y:
          centerY +
          r * Math.sin(rad)
      };
    };


    const slicePath = (
      centerX,
      centerY,
      r,
      startAngle,
      endAngle
    ) => {

      const start =
        polar(
          centerX,
          centerY,
          r,
          endAngle
        );

      const end =
        polar(
          centerX,
          centerY,
          r,
          startAngle
        );

      const largeArcFlag =
        endAngle -
          startAngle <= 180
          ? 0
          : 1;

      return [
        `M ${centerX} ${centerY}`,
        `L ${start.x} ${start.y}`,
        `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
        "Z"
      ].join(" ");
    };


    const gapOffset = 23;

    const gapMidRad =
      (gapMidAngle - 90) *
      Math.PI /
      180;

    const gapCx =
      cx +
      gapOffset *
      Math.cos(gapMidRad);

    const gapCy =
      cy +
      gapOffset *
      Math.sin(gapMidRad);


    const fullCirclePath = `
      M ${cx} ${cy - radius}
      A ${radius} ${radius} 0 1 1 ${cx - 0.01} ${cy - radius}
      Z
    `;


    const cutoutPath =
      gapPct > 0
        ? slicePath(
            cx,
            cy,
            radius + 2,
            gapStartAngle,
            gapEndAngle
          )
        : "";


    const gapTopPath =
      gapPct > 0
        ? slicePath(
            gapCx,
            gapCy,
            radius,
            gapStartAngle,
            gapEndAngle
          )
        : "";


    const preparedLabelPos =
      polar(
        cx,
        cy,
        radius * 0.50,
        (gapMidAngle + 180) % 360
      );


    const gapLabelPos =
      polar(
        gapCx,
        gapCy,
        radius * 0.58,
        gapMidAngle
      );


    return `
      <div
        style="
          display:grid;
          justify-items:center;
          gap:8px;
        "
      >

        <svg
          viewBox="0 0 ${size} ${size}"
          width="100%"
          style="
            max-width:365px;
            display:block;
            overflow:visible;
          "
          aria-label="退休資金缺口立體圓餅圖"
        >

          <defs>

            <linearGradient
              id="terraPreparedTop"
              x1="0"
              y1="0"
              x2="1"
              y2="1"
            >
              <stop
                offset="0%"
                stop-color="#183f72"
              />
              <stop
                offset="55%"
                stop-color="#122f57"
              />
              <stop
                offset="100%"
                stop-color="#0a203d"
              />
            </linearGradient>


            <linearGradient
              id="terraGapTop"
              x1="0"
              y1="0"
              x2="1"
              y2="1"
            >
              <stop
                offset="0%"
                stop-color="#a9152a"
              />
              <stop
                offset="55%"
                stop-color="#7f1020"
              />
              <stop
                offset="100%"
                stop-color="#5e0a16"
              />
            </linearGradient>


            <linearGradient
              id="terraPreparedSide"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stop-color="#0e2a4d"
              />
              <stop
                offset="100%"
                stop-color="#07162a"
              />
            </linearGradient>


            <linearGradient
              id="terraGapSide"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stop-color="#6d0d1c"
              />
              <stop
                offset="100%"
                stop-color="#3f0710"
              />
            </linearGradient>


            <filter
              id="terraPieShadow3d"
              x="-35%"
              y="-35%"
              width="170%"
              height="190%"
            >
              <feDropShadow
                dx="0"
                dy="16"
                stdDeviation="10"
                flood-color="#122f57"
                flood-opacity=".22"
              />
            </filter>


            <filter
              id="terraGapShadow3d"
              x="-40%"
              y="-40%"
              width="180%"
              height="200%"
            >
              <feDropShadow
                dx="0"
                dy="17"
                stdDeviation="8"
                flood-color="#7f1020"
                flood-opacity=".34"
              />
            </filter>

          </defs>


          <ellipse
            cx="${cx}"
            cy="${cy + radius + depth + 10}"
            rx="${radius * .88}"
            ry="18"
            fill="#122f57"
            opacity=".10"
          />


          <g filter="url(#terraPieShadow3d)">

            <path
              d="${fullCirclePath}"
              fill="url(#terraPreparedSide)"
              transform="translate(0 ${depth})"
            />

            ${
              gapPct > 0
                ? `
                  <path
                    d="${cutoutPath}"
                    fill="#fffdf8"
                    transform="translate(0 ${depth})"
                  />
                `
                : ""
            }

            <path
              d="${fullCirclePath}"
              fill="url(#terraPreparedTop)"
              stroke="#d7a922"
              stroke-width="1.5"
            />

            ${
              gapPct > 0
                ? `
                  <path
                    d="${cutoutPath}"
                    fill="#fffdf8"
                  />
                `
                : ""
            }

          </g>


          ${
            gapPct > 0
              ? `
                <path
                  d="${gapTopPath}"
                  fill="url(#terraGapSide)"
                  transform="translate(0 ${depth})"
                  filter="url(#terraGapShadow3d)"
                  stroke="#6d0d1c"
                  stroke-width="1"
                />

                <path
                  d="${gapTopPath}"
                  fill="url(#terraGapTop)"
                  filter="url(#terraGapShadow3d)"
                  stroke="#d7a922"
                  stroke-width="2.8"
                />
              `
              : ""
          }


          <text
            x="${preparedLabelPos.x}"
            y="${preparedLabelPos.y - 7}"
            text-anchor="middle"
            fill="#ffffff"
            font-size="13"
            font-weight="900"
          >
            已準備
          </text>

          <text
            x="${preparedLabelPos.x}"
            y="${preparedLabelPos.y + 18}"
            text-anchor="middle"
            fill="#ffffff"
            font-size="24"
            font-weight="900"
          >
            ${preparedPct.toFixed(0)}%
          </text>


          ${
            gapPct > 0
              ? `
                <text
                  x="${gapLabelPos.x}"
                  y="${gapLabelPos.y - 6}"
                  text-anchor="middle"
                  fill="#ffffff"
                  font-size="11"
                  font-weight="900"
                >
                  缺口
                </text>

                <text
                  x="${gapLabelPos.x}"
                  y="${gapLabelPos.y + 15}"
                  text-anchor="middle"
                  fill="#ffffff"
                  font-size="20"
                  font-weight="900"
                >
                  ${gapPct.toFixed(0)}%
                </text>
              `
              : ""
          }

        </svg>


        <div
          style="
            display:flex;
            gap:16px;
            flex-wrap:wrap;
            justify-content:center;
            font-size:10px;
            font-weight:800;
          "
        >
          <span style="color:#122f57;">
            ● 已準備 ${preparedPct.toFixed(0)}%
          </span>

          <span style="color:#7f1020;">
            ● 缺口 ${gapPct.toFixed(0)}%
          </span>
        </div>

      </div>
    `;
  }


  function updateActionPlan() {

    const basic =
      getBasicData();

    const gapData =
      calculateGap();

    const simulation =
      gapData.simulation;

    const solution =
      calculateStep7Solutions();

    const currentGap =
      Math.max(
        simulation.fundingGap || 0,
        0
      );

    const solutionTotal =
      Math.max(
        solution.totalFuture || 0,
        0
      );

    const coverage =
      currentGap > 0
        ? (
            solutionTotal /
            currentGap
          ) * 100
        : 100;

    const remainingGap =
      Math.max(
        currentGap -
        solutionTotal,
        0
      );

    const surplus =
      Math.max(
        solutionTotal -
        currentGap,
        0
      );

    const combinedRetirementAssets =
      Math.max(
        simulation.initialAssets || 0,
        0
      ) +
      solutionTotal;

    const setText =
      (
        id,
        value
      ) => {
        const el =
          document.getElementById(id);
        if (el) {
          el.textContent = value;
        }
      };

    const clientInfo =
      getClientInfo();

    setText(
      "step8ClientName",
      clientInfo.clientName
    );

    setText(
      "step8PlanningDate",
      formatDateHK(
        clientInfo.planningDate
      )
    );

    setText(
      "step8RetirementAge",
      `${basic.retirementAge}歲`
    );

    setText(
      "step8LifeExpectancy",
      `${basic.lifeExpectancy}歲`
    );

    setText(
      "step8MonthlyExpense",
      money(
        gapData.expense
          .firstMonthlyExpense
      )
    );

    setText(
      "step8TotalExpense",
      money(
        gapData.expense
          .totalExpense
      )
    );

    setText(
      "step8ProjectedAssets",
      money(
        simulation.initialAssets
      )
    );

    setText(
      "step8Gap",
      money(currentGap)
    );

    const preparedResources =
      Math.max(
        gapData.expense.totalExpense -
        currentGap,
        0
      );

    setText(
      "step8PreparedResources",
      money(preparedResources)
    );

    setText(
      "step8GapOverviewAmount",
      money(currentGap)
    );

    const gapDonut =
      document.getElementById(
        "step8GapPieChart"
      );

    if (gapDonut) {
      gapDonut.innerHTML =
        createStep8GapPieChart(
          preparedResources,
          currentGap
        );
    }

    const positiveGapMessage =
      document.getElementById(
        "step8PositiveGapMessage"
      );

    if (positiveGapMessage) {
      positiveGapMessage.textContent =
        currentGap > 0
          ? `只需要再準備 ${money(currentGap)}，便可享受更完善的退休生活。`
          : "你的退休資源已覆蓋目前規劃需要，可繼續為更理想的退休生活增加儲備。";
    }

    setText(
      "step8SolutionTotal",
      money(solutionTotal)
    );

    setText(
      "step8CoverageText",
      `覆蓋率 ${Math.max(coverage,0).toFixed(0)}%`
    );

    setText(
      "step8LumpFuture",
      money(solution.lumpFuture)
    );

    setText(
      "step8SavingFuture",
      money(solution.savingFuture)
    );

    setText(
      "step8OneOffInvestmentFuture",
      money(solution.oneOffInvestmentFuture)
    );

    setText(
      "step8TenYearInvestmentFuture",
      money(solution.tenYearInvestmentFuture)
    );

    setText(
      "step8InvestmentFuture",
      money(solution.investmentFuture)
    );

    setText(
      "step8CombinedRetirementAssets",
      money(combinedRetirementAssets)
    );

    const gapHero =
      document.getElementById(
        "step8GapHero"
      );

    const gapMessage =
      document.getElementById(
        "step8GapMessage"
      );

    const balanceLabel =
      document.getElementById(
        "step8BalanceLabel"
      );

    const outcomeHeadline =
      document.getElementById(
        "step8OutcomeHeadline"
      );

    if (
      currentGap <= 0
    ) {

      if (gapHero) {
        gapHero.style.background =
          "#122f57";
      }

      if (gapMessage) {
        gapMessage.textContent =
          `按目前第6步假設，退休資產可支持至 ${simulation.lifeExpectancy} 歲；第7步方案可作額外退休儲備參考。`;
      }

      if (balanceLabel) {
        balanceLabel.textContent =
          "預計退休盈餘 / 傳承";
      }

      setText(
        "step8Balance",
        money(solutionTotal)
      );

      if (outcomeHeadline) {
        outcomeHeadline.textContent =
          "現有退休基礎已足夠，方案可增加安全墊";
      }

    } else if (
      remainingGap > 0
    ) {

      if (gapHero) {
        gapHero.style.background =
          "#7f1020";
      }

      if (gapMessage) {
        gapMessage.textContent =
          `只需要再準備 ${money(currentGap)}，便可進一步完善退休生活安排。`;
      }

      if (balanceLabel) {
        balanceLabel.textContent =
          "尚餘缺口";
      }

      setText(
        "step8Balance",
        money(remainingGap)
      );

      if (outcomeHeadline) {
        outcomeHeadline.textContent =
          `方案已向目標推進 ${Math.min(Math.max(coverage,0),999).toFixed(0)}%`;
      }

    } else {

      if (gapHero) {
        gapHero.style.background =
          "#122f57";
      }

      if (gapMessage) {
        gapMessage.textContent =
          "按目前假設，第7步 建議方案的退休時預計價值已可覆蓋退休資金缺口。";
      }

      if (balanceLabel) {
        balanceLabel.textContent =
          "預計退休盈餘 / 傳承";
      }

      setText(
        "step8Balance",
        money(surplus)
      );

      if (outcomeHeadline) {
        outcomeHeadline.textContent =
          "建議方案已覆蓋退休資金缺口";
      }
    }

    const finalPicture =
      simulateFinalRetirementPicture();
    const timeline =
      document.getElementById(
        "step8GapTimelineChart"
      );

    if (timeline) {
      timeline.innerHTML =
        createStep8GapTimelineChart(
          finalPicture
        );
    }


    const fourPercentCard =
      document.getElementById(
        "step8FourPercentCard"
      );

    const useFourPercent =
      getOneOffWithdrawalMode() ===
        "fourPercent" &&
      solution.oneOffInvestmentFuture > 0;

    if (fourPercentCard) {
      fourPercentCard.hidden =
        !useFourPercent;
    }

    if (useFourPercent) {

      const projection =
        calculateOneOffFourPercentProjection(
          solution.oneOffInvestmentFuture,
          percentage(
            "oneOffInvestmentReturn"
          )
        );

      setText(
        "step8FourPercentStartAssets",
        money(projection.initialAssets)
      );

      setText(
        "step8FourPercentAnnual",
        money(projection.annualWithdrawal)
      );

      setText(
        "step8FourPercentMonthly",
        money(projection.monthlyWithdrawal)
      );

      setText(
        "step8FourPercentLegacy",
        money(projection.endingAssets)
      );
    }
  }


  function getStep8ShareText() {

    const basic =
      getBasicData();

    const gapData =
      calculateGap();

    const solution =
      calculateStep7Solutions();

    const simulation =
      gapData.simulation;

    const gap =
      Math.max(
        simulation.fundingGap || 0,
        0
      );

    const balance =
      solution.totalFuture >= gap
        ? `預計退休盈餘 / 傳承：${money(solution.totalFuture - gap)}（為規劃情境下的參考差額，實際結果會受回報、提款及市場情況影響）`
        : `尚餘缺口：${money(gap - solution.totalFuture)}`;

    const clientInfo =
      getClientInfo();

    const lines = [
      "TERRA 退休解決方案",
      "所有金額以 HK$（港幣）計算",
      "",
      `客戶姓名：${clientInfo.clientName}`,
      `規劃日期：${formatDateHK(clientInfo.planningDate)}`,
      "",
      `退休目標：${basic.retirementAge}歲退休，規劃至${basic.lifeExpectancy}歲`,
      `退休首年每月生活費：${money(gapData.expense.firstMonthlyExpense)}`,
      `總退休生活費用：${money(gapData.expense.totalExpense)}`,
      `退休時預計現有資產：${money(simulation.initialAssets)}`,
      `需要處理的退休資金缺口：${money(gap)}`,
      gap > 0
        ? `只需要再準備 ${money(gap)}，便可享受更完善的退休生活。`
        : "目前退休資源已覆蓋規劃需要。",
      `MPF預計開始動用年齡：${getMpfAccessAge()}歲`,
      `退休過渡期：${basic.retirementAge < getMpfAccessAge() ? `${basic.retirementAge}–${getMpfAccessAge()}歲` : "沒有"}`,
      `半退休／過渡工作收入：${getSemiRetirementData().enabled ? `${money(getSemiRetirementData().income)}／月（${getSemiRetirementData().startAge}–${getSemiRetirementData().endAge}歲）` : "沒有"}`,
      "",
      "建議退休方案：",
      `靈活整筆投入：${money(solution.lumpFuture)}`,
      `五年儲蓄計劃：${money(solution.savingFuture)}`,
      `一次性投資方案：${money(solution.oneOffInvestmentFuture)}`,
      `十年投資計劃：${money(solution.tenYearInvestmentFuture)}`,
      `方案合計退休時預計價值：${money(solution.totalFuture)}`,
      balance,
      "",
      "退休資金使用安排：先以現有資產基礎支撐退休生活，再由建議方案按階段逐步填補退休資金缺口。"
    ];

    if (
      getOneOffWithdrawalMode() ===
        "fourPercent" &&
      solution.oneOffInvestmentFuture > 0
    ) {

      const projection =
        calculateOneOffFourPercentProjection(
          solution.oneOffInvestmentFuture,
          percentage(
            "oneOffInvestmentReturn"
          )
        );

      lines.push(
        "",
        "4%退休提取參考（只適用於一次性投資方案）：",
        `每年參考提款：${money(projection.annualWithdrawal)}`,
        `平均每月參考現金流：${money(projection.monthlyWithdrawal)}`,
        `預計壽命時尚餘資產：${money(projection.endingAssets)}`,
        "*4% 提取參考法則為經驗法則，並非保證回報、保證收入或保證本金不減。"
      );
    }

    lines.push(
      "",
      "下一步：確認退休目標、投入預算及方案組合，開始執行並每年檢視。",
      "",
      "*以上只作退休規劃及教育參考。"
    );

    return lines.join("\n");
  }


  /* =================================
     第9步
     時間價值分析
  ================================= */

  function calculateCurrentStep7Principal() {

    const {
      yearsToRetire
    } = getBasicData();


    let lumpPrincipal = 0;


    for (
      let i = 1;
      i <= lumpSumEntryCount;
      i++
    ) {

      const year =
        Math.max(
          0,
          Math.min(
            number(
              `lumpSumYear${i}`
            ),
            yearsToRetire
          )
        );


      if (
        year <= yearsToRetire
      ) {

        lumpPrincipal +=
          number(
            `lumpSumAmount${i}`
          );
      }
    }


    const maxSavingCount =
      getMaxSavingPlanCount();


    let savingPrincipal = 0;


    for (
      let i = 1;
      i <= Math.min(
        savingPlanCount,
        maxSavingCount
      );
      i++
    ) {

      savingPrincipal +=
        number(
          `savingPlan${i}`
        ) *
        5;
    }


    let investmentPrincipal = 0;


    for (
      let i = 1;
      i <= oneOffInvestmentEntryCount;
      i++
    ) {

      const year =
        Math.max(
          0,
          Math.min(
            number(
              `oneOffInvestmentYear${i}`
            ),
            yearsToRetire
          )
        );


      if (
        year <= yearsToRetire
      ) {
        investmentPrincipal +=
          number(
            `oneOffInvestmentAmount${i}`
          );
      }
    }


    if (
      yearsToRetire >= 10
    ) {

      investmentPrincipal +=
        number(
          "investmentContribution"
        ) *
        10;
    }


    if (
      investmentTopUpEnabled &&
      yearsToRetire >= 20
    ) {

      investmentPrincipal +=
        number(
          "investmentTopUp"
        ) *
        10;
    }


    return {
      lumpPrincipal,
      savingPrincipal,
      investmentPrincipal,
      totalPrincipal:
        lumpPrincipal +
        savingPrincipal +
        investmentPrincipal
    };
  }


  function calculateDelayedStep7Scenario(
    delayYears = 5
  ) {

    const {
      yearsToRetire
    } = getBasicData();


    const target =
      calculateStep7Solutions();


    const lumpRate =
      percentage(
        "lumpSumReturn"
      );


    const savingRate =
      percentage(
        "savingPlanReturn"
      );


    const investmentRate =
      percentage(
        "futureInvestmentReturn"
      );


    let delayedLumpFuture = 0;
    let delayedLumpPrincipal = 0;


    for (
      let i = 1;
      i <= lumpSumEntryCount;
      i++
    ) {

      const originalYear =
        Math.max(
          0,
          Math.min(
            number(
              `lumpSumYear${i}`
            ),
            yearsToRetire
          )
        );


      const delayedYear =
        originalYear +
        delayYears;


      const amount =
        number(
          `lumpSumAmount${i}`
        );


      if (
        delayedYear >
        yearsToRetire
      ) {

        continue;
      }


      delayedLumpPrincipal +=
        amount;


      const growthYears =
        Math.max(
          yearsToRetire -
          delayedYear -
          4,
          0
        );


      delayedLumpFuture +=
        amount *
        Math.pow(
          1 + lumpRate,
          growthYears
        );
    }


    const maxSavingCount =
      getMaxSavingPlanCount();


    let delayedSavingFuture = 0;
    let delayedSavingPrincipal = 0;


    for (
      let i = 1;
      i <= Math.min(
        savingPlanCount,
        maxSavingCount
      );
      i++
    ) {

      const delayedStartYear =
        (i - 1) *
        5 +
        delayYears;


      const annualAmount =
        number(
          `savingPlan${i}`
        );


      /*
        要完整完成5年供款，
        最後一次供款不能遲過退休時點。
      */

      if (
        delayedStartYear + 5 >
        yearsToRetire
      ) {

        continue;
      }


      const principal =
        annualAmount *
        5;


      delayedSavingPrincipal +=
        principal;


      const growthYears =
        Math.max(
          yearsToRetire -
          delayedStartYear -
          7,
          0
        );


      delayedSavingFuture +=
        principal *
        Math.pow(
          1 + savingRate,
          growthYears
        );
    }


    let delayedInvestmentFuture = 0;
    let delayedInvestmentPrincipal = 0;


    /*
      一次性投資方案：每一筆整體延遲5年，
      只要仍在退休前，就按相同回報率累積。
    */

    const oneOffInvestmentRate =
      percentage(
        "oneOffInvestmentReturn"
      );


    for (
      let i = 1;
      i <= oneOffInvestmentEntryCount;
      i++
    ) {

      const originalYear =
        Math.max(
          0,
          Math.min(
            number(
              `oneOffInvestmentYear${i}`
            ),
            yearsToRetire
          )
        );

      const delayedYear =
        originalYear +
        delayYears;

      const amount =
        number(
          `oneOffInvestmentAmount${i}`
        );

      if (
        delayedYear > yearsToRetire
      ) {
        continue;
      }

      delayedInvestmentPrincipal +=
        amount;

      delayedInvestmentFuture +=
        amount *
        Math.pow(
          1 + oneOffInvestmentRate,
          Math.max(
            yearsToRetire - delayedYear,
            0
          )
        );
    }


    /*
      第1個10年投資：
      延遲5年後仍要有完整10年。
    */

    if (
      yearsToRetire >=
      delayYears + 10
    ) {

      const annualAmount =
        number(
          "investmentContribution"
        );


      delayedInvestmentPrincipal +=
        annualAmount *
        10;


      delayedInvestmentFuture +=
        futureValueOfAnnualContributions(
          annualAmount,
          investmentRate,
          delayYears,
          10,
          yearsToRetire
        );
    }


    /*
      第2個10年 追加投資：
      原本第11年開始，延遲5年即第16年開始。
      必須仍有完整10年才納入。
    */

    if (
      investmentTopUpEnabled &&
      yearsToRetire >=
        delayYears + 20
    ) {

      const annualAmount =
        number(
          "investmentTopUp"
        );


      delayedInvestmentPrincipal +=
        annualAmount *
        10;


      delayedInvestmentFuture +=
        futureValueOfAnnualContributions(
          annualAmount,
          investmentRate,
          10 + delayYears,
          10,
          yearsToRetire
        );
    }


    const baseDelayedFuture =
      delayedLumpFuture +
      delayedSavingFuture +
      delayedInvestmentFuture;


    const baseDelayedPrincipal =
      delayedLumpPrincipal +
      delayedSavingPrincipal +
      delayedInvestmentPrincipal;


    const targetFuture =
      Math.max(
        target.totalFuture || 0,
        0
      );


    const scaleFactor =
      targetFuture > 0 &&
      baseDelayedFuture > 0
        ? targetFuture /
          baseDelayedFuture
        : 0;


    return {
      delayYears,
      targetFuture,
      baseDelayedFuture,
      baseDelayedPrincipal,
      scaleFactor,
      delayedPrincipal:
        baseDelayedPrincipal *
        scaleFactor,
      delayedLumpPrincipal:
        delayedLumpPrincipal *
        scaleFactor,
      delayedSavingPrincipal:
        delayedSavingPrincipal *
        scaleFactor,
      delayedInvestmentPrincipal:
        delayedInvestmentPrincipal *
        scaleFactor,
      lostInvestmentTopUp:
        investmentTopUpEnabled &&
        yearsToRetire <
          delayYears + 20
    };
  }


  function updateDelayNoMore() {

    const basic =
      getBasicData();


    const current =
      calculateCurrentStep7Principal();


    const delayed =
      calculateDelayedStep7Scenario(
        5
      );


    const setText =
      (
        id,
        value
      ) => {

        const el =
          document.getElementById(id);


        if (el) {
          el.textContent = value;
        }
      };


    const extraCost =
      Math.max(
        delayed.delayedPrincipal -
        current.totalPrincipal,
        0
      );


    const increasePct =
      current.totalPrincipal > 0
        ? (
            extraCost /
            current.totalPrincipal
          ) *
          100
        : 0;


    setText(
      "delayNowAge",
      `${basic.currentAge} 歲開始`
    );


    setText(
      "delayLaterAge",
      `${basic.currentAge + 5} 歲開始`
    );


    setText(
      "delayNowYears",
      `${basic.yearsToRetire} 年`
    );


    setText(
      "delayLaterYears",
      `${Math.max(basic.yearsToRetire - 5,0)} 年`
    );


    setText(
      "delayNowPrincipal",
      money(current.totalPrincipal)
    );


    setText(
      "delayLaterPrincipal",
      money(delayed.delayedPrincipal)
    );


    setText(
      "delayExtraCost",
      money(extraCost)
    );


    setText(
      "delayIncreasePct",
      `+${increasePct.toFixed(0)}%`
    );


    setText(
      "delayTargetFuture",
      money(delayed.targetFuture)
    );


    setText(
      "delayLumpNow",
      money(current.lumpPrincipal)
    );


    setText(
      "delaySavingNow",
      money(current.savingPrincipal)
    );


    setText(
      "delayInvestmentNow",
      money(current.investmentPrincipal)
    );


    setText(
      "delayLumpLater",
      money(delayed.delayedLumpPrincipal)
    );


    setText(
      "delaySavingLater",
      money(delayed.delayedSavingPrincipal)
    );


    setText(
      "delayInvestmentLater",
      money(delayed.delayedInvestmentPrincipal)
    );


    const hero =
      document.getElementById(
        "delayNoMoreHero"
      );


    const message =
      document.getElementById(
        "delayHeroMessage"
      );


    const methodNote =
      document.getElementById(
        "delayMethodNote"
      );


    if (
      delayed.targetFuture <= 0
    ) {

      if (hero) {
        hero.style.background =
          "#122f57";
      }


      setText(
        "delayExtraCost",
        "請先完成第7步"
      );


      setText(
        "delayIncreasePct",
        "—"
      );


      if (message) {
        message.textContent =
          "第7步尚未設定退休儲備方案，因此暫時未能計算延遲5年的代價。";
      }


      if (methodNote) {
        methodNote.textContent =
          "請返回第7步 輸入建議方案後，再作延遲比較。";
      }


      return;
    }


    if (
      delayed.baseDelayedFuture <= 0
    ) {

      if (hero) {
        hero.style.background =
          "#7f1020";
      }


      setText(
        "delayExtraCost",
        "時間不足"
      );


      setText(
        "delayIncreasePct",
        "—"
      );


      if (message) {
        message.textContent =
          "延遲5年後，現有方案結構已沒有足夠時間完成，因此不能用相同方式達到原本退休儲備目標。";
      }


      if (methodNote) {
        methodNote.textContent =
          "這代表延遲除了增加供款壓力，也可能令部分原定方案失去足夠完成年期，需要重新設計退休策略。";
      }


      return;
    }


    if (hero) {
      hero.style.background =
        "#7f1020";
    }


    if (message) {
      message.textContent =
        `若延遲5年，按同一退休時儲備目標估算，總投入將由 ${money(current.totalPrincipal)} 增至約 ${money(delayed.delayedPrincipal)}。`;
    }


    if (methodNote) {

      let note =
        "計算方法：保持同一個退休目標及同一套回報假設，只把目前第7步方案整體延遲5年；再按比例提高仍可完成的供款，使退休時預計價值回到與現在開始相同的目標。";


      if (
        delayed.lostInvestmentTopUp
      ) {

        note +=
          " 由於延遲後時間不足以完成第2個10年追加投資，該段不再納入，所需目標將由其餘可完成方案承擔。";
      }


      note +=
        " 此為數學情境比較，並非產品報價或回報保證；重點是顯示延遲開始對所需投入的影響。";


      methodNote.textContent =
        note;
    }

  }


  /* =================================
     舊 第9步 summary function
     保留以兼容，但新流程不再使用。
  ================================= */

  function updateFinalSummary() {

    const data =
      calculateGap();


    const finalExpense =
      document.getElementById(
        "finalExpense"
      );


    const finalTotalExpense =
      document.getElementById(
        "finalTotalExpense"
      );


    const finalAssets =
      document.getElementById(
        "finalAssets"
      );


    const finalGap =
      document.getElementById(
        "finalGap"
      );


    if (finalExpense) {

      finalExpense.textContent =
        money(
          data.expense
            .firstMonthlyExpense
        );
    }


    if (finalTotalExpense) {

      finalTotalExpense.textContent =
        money(
          data.expense
            .totalExpense
        );
    }


    if (finalAssets) {

      finalAssets.textContent =
        money(
          data.totalAssets
        );
    }


    if (finalGap) {

      finalGap.textContent =
        data.gap > 0

          ? money(
              data.gap
            ) +
            " 缺口"

          : money(
              Math.abs(
                data.gap
              )
            ) +
            " 盈餘";
    }


    createCashflowTable();
  }


  function createCashflowTable() {

    const container =
      document.getElementById(
        "cashflowTable"
      );


    if (!container) {

      return;
    }


    const data =
      calculateGap();


    let remainingAssets =
      data.totalAssets;


    const fixedIncomeAnnual =
      data.income
        .monthlyIncome *
      12;


    let html = `

      <div
        style="
          overflow-x:auto;
        "
      >

        <table
          style="
            width:100%;
            border-collapse:collapse;
            margin-top:20px;
          "
        >

          <thead>

            <tr>

              <th>年齡</th>
              <th>年度支出</th>
              <th>固定收入</th>
              <th>資產提款</th>
              <th>年末剩餘資產</th>

            </tr>

          </thead>

          <tbody>

    `;


    data.expense.rows
      .forEach(
        row => {

          const withdrawal =
            Math.max(
              row.annualExpense -
              fixedIncomeAnnual,
              0
            );


          remainingAssets -=
            withdrawal;


          if (
            remainingAssets < 0
          ) {

            remainingAssets =
              0;
          }


          html += `

            <tr>

              <td>
                ${row.age}
              </td>

              <td>
                ${money(
                  row.annualExpense
                )}
              </td>

              <td>
                ${money(
                  fixedIncomeAnnual
                )}
              </td>

              <td>
                ${money(
                  withdrawal
                )}
              </td>

              <td>
                ${money(
                  remainingAssets
                )}
              </td>

            </tr>

          `;
        }
      );


    html += `

          </tbody>

        </table>

      </div>

    `;


    container.innerHTML =
      html;
  }


  /* =================================
     Step 10
     Annual 檢視 客戶資料
  ================================= */

  function updateAnnualReview() {

    const clientInfo =
      getClientInfo();


    const setText =
      (
        id,
        value
      ) => {

        const el =
          document.getElementById(id);


        if (el) {
          el.textContent = value;
        }
      };


    setText(
      "step10ClientName",
      clientInfo.clientName
    );


    setText(
      "step10PlanningDate",
      formatDateHK(
        clientInfo.planningDate
      )
    );


    const nextReviewDate =
      addOneYearToDate(
        clientInfo.planningDate
      );


    setText(
      "step10NextReviewDate",
      nextReviewDate
        ? formatDateHK(
            nextReviewDate
          )
        : "12 個月內"
    );
  }



  /* =================================
     TERRA 個案管理
     只儲存在目前裝置瀏覽器
  ================================= */

  const TERRA_CASE_STORAGE_KEY =
    "terra_retirement_cases_v2";

  let currentCaseId = null;


  function readStoredCases() {

    try {

      const raw =
        localStorage.getItem(
          TERRA_CASE_STORAGE_KEY
        );

      if (!raw) {
        return [];
      }

      const parsed =
        JSON.parse(raw);

      return Array.isArray(parsed)
        ? parsed
        : [];

    } catch (error) {

      console.warn(
        "Unable to read saved TERRA cases.",
        error
      );

      return [];
    }
  }


  function writeStoredCases(cases) {

    localStorage.setItem(
      TERRA_CASE_STORAGE_KEY,
      JSON.stringify(cases)
    );
  }


  function getTodayLocalDate() {
    const today = new Date();
    return [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0")
    ].join("-");
  }

  function createCaseId(prefix = "case") {
    return prefix + "_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  }

  function getCurrentStoredCase() {
    if (!currentCaseId) return null;
    return readStoredCases().find(item => item.id === currentCaseId) || null;
  }


  function showSaveSuccessModal(title, message) {

    const modal =
      document.getElementById(
        "terraSaveSuccessModal"
      );

    const titleEl =
      document.getElementById(
        "terraSaveSuccessTitle"
      );

    const messageEl =
      document.getElementById(
        "terraSaveSuccessMessage"
      );


    if (!modal) {

      alert(
        message ||
        title ||
        "個案已成功儲存。"
      );

      return;
    }


    if (titleEl) {

      titleEl.textContent =
        title ||
        "個案已成功儲存";
    }


    if (messageEl) {

      messageEl.textContent =
        message ||
        "退休解決方案已保存於目前裝置。";
    }


    modal.hidden = false;
    modal.style.display = "flex";
  }


  function closeSaveSuccessModal() {

    const modal =
      document.getElementById(
        "terraSaveSuccessModal"
      );


    if (modal) {

      modal.hidden = true;
      modal.style.display = "none";
    }
  }


  function getFormControlKey(
    el,
    index
  ) {

    if (el.id) {
      return `id:${el.id}`;
    }

    if (el.name) {
      return `name:${el.name}:value:${el.value}:index:${index}`;
    }

    return "";
  }


  function capturePlannerState() {

    const controls =
      Array.from(
        document.querySelectorAll(
          "#retirementForm input, #retirementForm select, #retirementForm textarea"
        )
      );


    const values =
      controls
        .map(
          (el, index) => {

            const key =
              getFormControlKey(
                el,
                index
              );

            if (!key) {
              return null;
            }

            return {
              key,
              id:
                el.id || "",
              name:
                el.name || "",
              value:
                el.value,
              type:
                el.type ||
                el.tagName
                  .toLowerCase(),
              checked:
                Boolean(
                  el.checked
                )
            };
          }
        )
        .filter(Boolean);


    return {
      currency: TERRA_CURRENCY,
      values,
      ui: {
        lumpSumEntryCount,
        savingPlanCount,
        oneOffInvestmentEntryCount,
        investmentTopUpEnabled,
        withdrawalMode,
        withdrawalOrder:
          [
            ...withdrawalOrder
          ],
        retirementScenario,
        acceptedExpenseAuto
      }
    };
  }


  function rebuildDynamicPlannerInputs(
    state
  ) {

    const ui =
      state?.ui || {};


    lumpSumEntryCount =
      Math.max(
        1,
        Math.min(
          Number(
            ui.lumpSumEntryCount
          ) || 1,
          5
        )
      );


    savingPlanCount =
      Math.max(
        1,
        Math.min(
          Number(
            ui.savingPlanCount
          ) || 1,
          3
        )
      );


    oneOffInvestmentEntryCount =
      Math.max(
        1,
        Math.min(
          Number(
            ui.oneOffInvestmentEntryCount
          ) || 1,
          5
        )
      );


    investmentTopUpEnabled =
      Boolean(
        ui.investmentTopUpEnabled
      );


    withdrawalMode =
      ui.withdrawalMode ||
      "custom";


    if (
      Array.isArray(
        ui.withdrawalOrder
      ) &&
      ui.withdrawalOrder.length
    ) {

      withdrawalOrder =
        [
          ...ui.withdrawalOrder
        ];
    }


    retirementScenario =
      ui.retirementScenario ||
      "conservative";


    acceptedExpenseAuto =
      ui.acceptedExpenseAuto !==
        false;


    renderLumpSumEntries();

    renderSavingPlanEntries();

    renderOneOffInvestmentEntries();

    syncInvestmentPlanUI();
  }


  function restorePlannerState(
    state
  ) {

    if (!state) {
      return;
    }


    rebuildDynamicPlannerInputs(
      state
    );


    const controls =
      Array.from(
        document.querySelectorAll(
          "#retirementForm input, #retirementForm select, #retirementForm textarea"
        )
      );


    const entries =
      Array.isArray(
        state.values
      )
        ? state.values
        : [];


    for (const id of terraNewFields) {
      const el = document.getElementById(id);
      if (el) el.value = el.tagName === "SELECT" ? el.options[0].value : el.defaultValue;
    }

    entries.forEach(
      saved => {

        let el = null;


        if (saved.id) {

          el =
            document.getElementById(
              saved.id
            );
        }


        if (
          !el &&
          saved.name
        ) {

          const candidates =
            Array.from(
              document.querySelectorAll(
                `[name="${saved.name}"]`
              )
            );


          el =
            candidates.find(
              candidate =>
                candidate.value ===
                saved.value
            ) ||
            candidates[0] ||
            null;
        }


        if (!el) {
          return;
        }


        if (
          saved.type ===
            "radio" ||
          saved.type ===
            "checkbox"
        ) {

          el.checked =
            Boolean(
              saved.checked
            );

        } else {

          el.value =
            saved.value ?? "";
        }
      }
    );


    syncSemiRetirementUI();

    updateExpenseSplitPreview();

    updateSuggestedAndAccepted();

    updateGovernmentSupport();

    updateRetirementIncomeSummary();

    calculateMPF();

    syncWithdrawalModeUI();

    renderWithdrawalOrder();

    syncRetirementReturnUI();

    updateStep7Results();

    updateGapResult();
  }


  function getCurrentCaseName() {

    const info =
      getClientInfo();

    return info.clientName !== "—"
      ? info.clientName
      : "";
  }


  function saveCurrentCase(options = {}) {

    const name = getCurrentCaseName();

    if (!name) {
      alert("請先輸入客戶姓名，再儲存個案。");
      return false;
    }

    const cases = readStoredCases();
    const currentRecord = currentCaseId
      ? cases.find(item => item.id === currentCaseId)
      : null;

    const id = currentRecord ? currentRecord.id : createCaseId("case");
    const rootCaseId = currentRecord?.rootCaseId || currentRecord?.id || id;

    const payload = {
      ...(currentRecord || {}),
      id,
      rootCaseId,
      caseType: currentRecord?.caseType || "initial",
      status: options.completed ? "completed" : (currentRecord?.status || "saved"),
      name,
      planningDate: document.getElementById("planningDate")?.value || "",
      reviewDate: currentRecord?.reviewDate || "",
      savedAt: new Date().toISOString(),
      completedAt: options.completed ? new Date().toISOString() : (currentRecord?.completedAt || ""),
      state: capturePlannerState()
    };

    const existingIndex = cases.findIndex(item => item.id === payload.id);
    if (existingIndex >= 0) cases[existingIndex] = payload;
    else cases.unshift(payload);

    writeStoredCases(cases);
    currentCaseId = payload.id;

    if (!options.silent) {
      alert(options.completed
        ? `「${name}」的退休規劃已完成並儲存。`
        : `已儲存「${name}」個案。`);
    }

    return true;
  }

  function saveCompletedCase() {

    const saved =
      saveCurrentCase({
        completed: true,
        silent: true
      });


    if (!saved) {
      return false;
    }


    const name =
      getCurrentCaseName();


    showSaveSuccessModal(
      "恭喜完成退休規劃",
      `「${name}」的退休規劃已完成並儲存於目前裝置。`
    );


    return true;
  }

  function saveReviewSnapshot() {

    const name = getCurrentCaseName();

    if (!name) {
      alert("請先輸入客戶姓名。");
      return false;
    }

    const source = getCurrentStoredCase();

    if (!source) {
      alert("覆檢個案需要先載入客戶之前的個案，才可以建立新的覆檢紀錄。");
      return false;
    }

    const cases = readStoredCases();
    const rootCaseId = source.rootCaseId || source.id;
    const reviewCount = cases.filter(
      item => item.caseType === "review" &&
      (item.rootCaseId || item.parentCaseId) === rootCaseId
    ).length;

    const reviewDate = getTodayLocalDate();

    const payload = {
      id: createCaseId("review"),
      rootCaseId,
      parentCaseId: source.id,
      caseType: "review",
      reviewNumber: reviewCount + 1,
      status: "completed",
      name,
      planningDate: document.getElementById("planningDate")?.value || "",
      reviewDate,
      savedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      state: capturePlannerState()
    };

    cases.unshift(payload);
    writeStoredCases(cases);
    currentCaseId = payload.id;

    showSaveSuccessModal(
      "覆檢個案已另存",
      `「${name}」第 ${payload.reviewNumber} 次覆檢已儲存（${formatDateHK(reviewDate)}）。舊個案已保留。`
    );

    return true;
  }


  function startNewCase() {

    const confirmed =
      window.confirm(
        "開始新個案？目前未儲存的修改將不會保留。"
      );


    if (!confirmed) {
      return;
    }


    currentCaseId = null;


    const form =
      document.getElementById(
        "retirementForm"
      );


    if (form) {
      form.reset();
    }


    acceptedExpenseAuto = true;

    lumpSumEntryCount = 1;

    savingPlanCount = 1;

    oneOffInvestmentEntryCount = 1;

    investmentTopUpEnabled =
      false;

    withdrawalMode =
      "custom";

    withdrawalOrder = [
      "mpf",
      "stock",
      "fund",
      "fixed",
      "insurance",
      "cash"
    ];

    retirementScenario =
      "conservative";


    setDefaultPlanningDate();

    renderLumpSumEntries();

    renderSavingPlanEntries();

    renderOneOffInvestmentEntries();

    syncInvestmentPlanUI();

    syncSemiRetirementUI();

    updateExpenseSplitPreview();

    updateSuggestedAndAccepted();

    updateGovernmentSupport();

    updateRetirementIncomeSummary();

    calculateMPF();

    syncWithdrawalModeUI();

    renderWithdrawalOrder();

    syncRetirementReturnUI();

    showStep(1);
  }


  function openCaseManager() {

    renderSavedCaseList();


    const modal =
      document.getElementById(
        "terraCaseModal"
      );


    if (modal) {

      modal.hidden = false;

      modal.style.display =
        "flex";
    }
  }


  function closeCaseManager() {

    const modal =
      document.getElementById(
        "terraCaseModal"
      );


    if (modal) {

      modal.hidden = true;

      modal.style.display =
        "none";
    }
  }


  function escapeHtml(value) {

    return String(
      value ?? ""
    )
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }


  function renderSavedCaseList() {

    const container =
      document.getElementById(
        "terraCaseList"
      );


    if (!container) {
      return;
    }


    const cases =
      readStoredCases()
        .sort(
          (a, b) =>
            String(
              b.savedAt || ""
            )
              .localeCompare(
                String(
                  a.savedAt || ""
                )
              )
        );


    if (!cases.length) {

      container.innerHTML = `
        <div
          style="
            padding:22px;
            border:1px dashed #d7a922;
            border-radius:14px;
            background:#ffffff;
            color:#687386;
            text-align:center;
            font-size:11px;
          "
        >
          尚未儲存任何個案
        </div>
      `;

      return;
    }


    container.innerHTML =
      cases
        .map(
          item => {

            const savedAt =
              item.savedAt
                ? new Date(
                    item.savedAt
                  )
                    .toLocaleString(
                      "zh-HK"
                    )
                : "";


            return `
              <div
                style="
                  display:grid;
                  grid-template-columns:minmax(0,1fr) auto;
                  gap:12px;
                  align-items:center;
                  padding:12px 14px;
                  border:1px solid #eadfcd;
                  border-radius:13px;
                  background:#ffffff;
                "
              >

                <div>

                  <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
                    <strong style="display:block;color:#122f57;font-size:14px;">${escapeHtml(item.name || "未命名個案")}</strong>
                    <span style="display:inline-block;padding:2px 7px;border-radius:999px;background:${item.caseType === "review" ? "#fff0f2" : "#fff9e8"};color:${item.caseType === "review" ? "#7f1020" : "#122f57"};border:1px solid ${item.caseType === "review" ? "#7f1020" : "#d7a922"};font-size:8px;font-weight:900;">
                      ${item.caseType === "review" ? `第 ${item.reviewNumber || 1} 次覆檢` : "退休規劃"}
                    </span>
                  </div>
                  <span style="display:block;margin-top:4px;color:#687386;font-size:9px;">
                    ${
                      item.caseType === "review" && item.reviewDate
                        ? `覆檢日期 ${formatDateHK(item.reviewDate)} · `
                        : (item.planningDate ? `規劃日期 ${formatDateHK(item.planningDate)} · ` : "")
                    }
                    最後儲存 ${escapeHtml(savedAt)}
                  </span>

                </div>


                <div
                  style="
                    display:flex;
                    gap:6px;
                  "
                >

                  <button
                    type="button"
                    data-load-case="${escapeHtml(item.id)}"
                    style="
                      padding:8px 11px;
                      border:2px solid #d7a922;
                      border-radius:8px;
                      background:#122f57;
                      color:#ffffff;
                      font-size:9px;
                      font-weight:900;
                      cursor:pointer;
                    "
                  >
                    載入
                  </button>

                  <button
                    type="button"
                    data-delete-case="${escapeHtml(item.id)}"
                    style="
                      padding:8px 10px;
                      border:1px solid #eadfcd;
                      border-radius:8px;
                      background:#ffffff;
                      color:#7f1020;
                      font-size:9px;
                      font-weight:800;
                      cursor:pointer;
                    "
                  >
                    刪除
                  </button>

                </div>

              </div>
            `;
          }
        )
        .join("");
  }


  function loadCaseById(
    caseId
  ) {

    const item =
      readStoredCases()
        .find(
          entry =>
            entry.id ===
            caseId
        );


    if (!item) {
      return;
    }


    currentCaseId =
      item.id;


    restorePlannerState(
      item.state
    );


    closeCaseManager();

    showStep(1);
  }


  function deleteCaseById(
    caseId
  ) {

    const cases =
      readStoredCases();


    const target =
      cases.find(
        item =>
          item.id ===
          caseId
      );


    if (!target) {
      return;
    }


    const confirmed =
      window.confirm(
        `刪除「${target.name}」個案？`
      );


    if (!confirmed) {
      return;
    }


    writeStoredCases(
      cases.filter(
        item =>
          item.id !==
          caseId
      )
    );


    if (
      currentCaseId ===
      caseId
    ) {

      currentCaseId =
        null;
    }


    renderSavedCaseList();
  }


  function exportCaseBackup() {

    const cases =
      readStoredCases();


    const payload = {
      app:
        "TERRA Retirement Planning",
      version: 2,
      currency: TERRA_CURRENCY,
      exportedAt:
        new Date()
          .toISOString(),
      cases
    };


    const blob =
      new Blob(
        [
          JSON.stringify(
            payload,
            null,
            2
          )
        ],
        {
          type:
            "application/json"
        }
      );


    const url =
      URL.createObjectURL(
        blob
      );


    const link =
      document.createElement(
        "a"
      );


    link.href =
      url;

    link.download =
      `TERRA-retirement-cases-${new Date().toISOString().slice(0,10)}.json`;


    document.body
      .appendChild(
        link
      );


    link.click();

    link.remove();


    URL.revokeObjectURL(
      url
    );
  }


  function importCaseBackup(
    file
  ) {

    if (!file) {
      return;
    }


    const reader =
      new FileReader();


    reader.onload =
      () => {

        try {

          const parsed =
            JSON.parse(
              String(
                reader.result || ""
              )
            );


          if (parsed?.currency && parsed.currency !== TERRA_CURRENCY) {
            alert("備份金額並非 HK$（港幣），請先確認及換算為港幣，未匯入任何個案。");
            return;
          }

          const importedCases =
            Array.isArray(parsed)
              ? parsed
              : parsed.cases;


          if (
            !Array.isArray(
              importedCases
            )
          ) {

            throw new Error(
              "Invalid backup file"
            );
          }


          if (importedCases.some(item => (item?.currency && item.currency !== TERRA_CURRENCY) || (item?.state?.currency && item.state.currency !== TERRA_CURRENCY))) {
            alert("備份包含非 HK$（港幣）個案，請先確認及換算，未匯入任何個案。");
            return;
          }
          // Untagged legacy backups were produced by the same HKD-only planner; never rescale their amounts.
          const merged =
            new Map();


          [
            ...readStoredCases(),
            ...importedCases
          ]
            .forEach(
              item => {

                if (
                  item &&
                  item.id
                ) {

                  merged.set(
                    item.id,
                    item
                  );
                }
              }
            );


          writeStoredCases(
            Array.from(
              merged.values()
            )
          );


          renderSavedCaseList();


          alert(
            "個案備份已匯入。"
          );

        } catch (error) {

          alert(
            "未能讀取此備份檔案。"
          );
        }
      };


    reader.readAsText(
      file
    );
  }


  const saveCaseBtn =
    document.getElementById(
      "saveCaseBtn"
    );

  const loadCaseBtn =
    document.getElementById(
      "loadCaseBtn"
    );

  const newCaseBtn =
    document.getElementById(
      "newCaseBtn"
    );

  const closeCaseModalBtn =
    document.getElementById(
      "closeCaseModalBtn"
    );

  const caseModal =
    document.getElementById(
      "terraCaseModal"
    );

  const caseList =
    document.getElementById(
      "terraCaseList"
    );

  const exportCasesBtn =
    document.getElementById(
      "exportCasesBtn"
    );

  const importCasesBtn =
    document.getElementById(
      "importCasesBtn"
    );

  const importCasesFile =
    document.getElementById(
      "importCasesFile"
    );

  const saveStep8CaseBtn = document.getElementById("saveStep8CaseBtn");
  const reviewCaseBtn = document.getElementById("reviewCaseBtn");

  const saveSuccessModal =
    document.getElementById(
      "terraSaveSuccessModal"
    );

  const saveSuccessOkBtn =
    document.getElementById(
      "terraSaveSuccessOkBtn"
    );


  if (saveCaseBtn) {

    saveCaseBtn.addEventListener(
      "click",
      saveCurrentCase
    );
  }


  if (loadCaseBtn) {

    loadCaseBtn.addEventListener(
      "click",
      openCaseManager
    );
  }

  if (saveStep8CaseBtn) {

    saveStep8CaseBtn.addEventListener(
      "click",
      () => {

        const saved =
          saveCurrentCase({
            silent: true
          });


        if (!saved) {
          return;
        }


        const name =
          getCurrentCaseName();


        showSaveSuccessModal(
          "個案已成功儲存",
          `「${name}」的退休解決方案已保存於目前裝置。`
        );
      }
    );
  }


  if (newCaseBtn) {

    newCaseBtn.addEventListener(
      "click",
      startNewCase
    );
  }

  if (reviewCaseBtn) {

    reviewCaseBtn.addEventListener(
      "click",
      () => {
        saveReviewSnapshot();
      }
    );
  }


  if (saveSuccessOkBtn) {

    saveSuccessOkBtn.addEventListener(
      "click",
      closeSaveSuccessModal
    );
  }


  if (saveSuccessModal) {

    saveSuccessModal.addEventListener(
      "click",
      event => {

        if (
          event.target ===
          saveSuccessModal
        ) {

          closeSaveSuccessModal();
        }
      }
    );
  }


  if (closeCaseModalBtn) {

    closeCaseModalBtn
      .addEventListener(
        "click",
        closeCaseManager
      );
  }


  if (caseModal) {

    caseModal.addEventListener(
      "click",
      event => {

        if (
          event.target ===
          caseModal
        ) {

          closeCaseManager();
        }
      }
    );
  }


  if (caseList) {

    caseList.addEventListener(
      "click",
      event => {

        const loadButton =
          event.target.closest(
            "[data-load-case]"
          );


        if (loadButton) {

          loadCaseById(
            loadButton.dataset
              .loadCase
          );

          return;
        }


        const deleteButton =
          event.target.closest(
            "[data-delete-case]"
          );


        if (deleteButton) {

          deleteCaseById(
            deleteButton.dataset
              .deleteCase
          );
        }
      }
    );
  }


  if (exportCasesBtn) {

    exportCasesBtn
      .addEventListener(
        "click",
        exportCaseBackup
      );
  }


  if (
    importCasesBtn &&
    importCasesFile
  ) {

    importCasesBtn.addEventListener(
      "click",
      () => {

        importCasesFile.click();
      }
    );


    importCasesFile.addEventListener(
      "change",
      () => {

        importCaseBackup(
          importCasesFile
            .files?.[0]
        );


        importCasesFile.value =
          "";
      }
    );
  }


  /* =================================
     頁面導航
  ================================= */

  function showStep(step) {

    currentStep =
      Math.min(
        Math.max(
          step,
          1
        ),
        steps.length
      );


    steps.forEach(
      (
        section,
        index
      ) => {

        section.style.display =
          index ===
          currentStep - 1

            ? "block"

            : "none";
      }
    );


    if (stepLabel) {

      stepLabel.textContent =
        `第 ${currentStep} 步，共 ${steps.length} 步`;
    }


    if (plannerMainTitle) {

      plannerMainTitle.textContent =
        currentStep === 9
          ? "時間價值分析"
          : "退休規劃";
    }


    if (progressBar) {

      progressBar.style.width =
        `${
          (
            currentStep /
            steps.length
          ) *
          100
        }%`;
    }


    if (prevBtn) {

      prevBtn.style.display =
        currentStep === 1
          ? "none"
          : "block";
    }


    if (nextBtn) {

      nextBtn.textContent =
        currentStep ===
        steps.length
          ? "恭喜完成退休規劃"
          : currentStep === 1
            ? "開始規劃"
            : "下一步";
    }


    if (reviewCaseBtn) {

      const isFinalStep =
        currentStep ===
        steps.length;


      if (isFinalStep) {

        reviewCaseBtn.removeAttribute(
          "hidden"
        );

        reviewCaseBtn.style.display =
          "block";

      } else {

        reviewCaseBtn.style.display =
          "none";
      }
    }


    const caseManagerActions =
      document.getElementById(
        "caseManagerActions"
      );


    if (caseManagerActions) {

      caseManagerActions.style.display =
        currentStep === 1
          ? "flex"
          : "none";
    }


    if (
      currentStep === 1
    ) {
      updateExpenseSplitPreview();
    }


    if (
      currentStep === 2
    ) {

      updateExpenseSummary();
    }


    if (
      currentStep === 3
    ) {

      updateAssetSummary();
    }


    if (
      currentStep === 4
    ) {

      calculateMPF();
    }
if (
  currentStep === 5
) {

  syncSemiRetirementUI();
  updateGovernmentSupport();
  updateRetirementIncomeSummary();
}

    if (
      currentStep === 6
    ) {

      updateGapResult();
      terraRefreshBaseline();
    }


    if (
      currentStep === 7
    ) {

      /*
        進入 第7步 時才重新建立一次動態輸入結構，
        以套用最新「距離退休年期」。
        之後打字只更新結果，不再重建 input。
      */

      renderLumpSumEntries();

      renderSavingPlanEntries();

      renderOneOffInvestmentEntries();

      syncInvestmentPlanUI();

      updateStep7Results();
    }


    if (
      currentStep === 8
    ) {

      updateActionPlan();
      terraRefreshReport();
    }


    if (
      currentStep === 9
    ) {

      updateDelayNoMore();
    }


    if (
      currentStep === 10
    ) {

      updateAnnualReview();
    }


    window.scrollTo({

      top: 0,

      behavior:
        "smooth"

    });
  }


  /* =================================
     Step 1 驗證
  ================================= */

  function validateStepOne() {

    const {
      currentAge,
      retirementAge,
      lifeExpectancy
    } = getBasicData();


    const clientInfo =
      getClientInfo();


    if (
      clientInfo.clientName === "—"
    ) {

      alert(
        "請輸入客戶姓名。"
      );

      return false;
    }


    if (
      !clientInfo.planningDate
    ) {

      alert(
        "請輸入規劃日期。"
      );

      return false;
    }


    if (!currentAge) {

      alert(
        "請輸入目前年齡。"
      );

      return false;
    }


    if (
      !retirementAge ||
      retirementAge <
        currentAge
    ) {

      alert(
        "退休年齡不得低於目前年齡。"
      );

      return false;
    }


    if (
      !lifeExpectancy ||
      lifeExpectancy <=
        retirementAge
    ) {

      alert(
        "預計壽命必須高於退休年齡。"
      );

      return false;
    }


    if (
      !number(
        "todayExpense"
      )
    ) {

      alert(
        "請輸入生活費，或選擇基本、舒適或豐裕生活模式。"
      );

      return false;
    }


    return true;
  }


  /* =================================
     下一步
  ================================= */

  if (nextBtn) {

    nextBtn.addEventListener(
      "click",
      () => {

        if (
          currentStep === 1 &&
          !validateStepOne()
        ) {

          return;
        }


        if (
          currentStep <
          steps.length
        ) {

          currentStep++;


          showStep(
            currentStep
          );

        } else {

          saveCompletedCase();
        }
      }
    );
  }


  /* =================================
     上一步
  ================================= */

  if (prevBtn) {

    prevBtn.addEventListener(
      "click",
      () => {

        if (
          currentStep > 1
        ) {

          currentStep--;


          showStep(
            currentStep
          );

        } else {

          window.location.href =
            "index.html";
        }
      }
    );
  }


  /* =================================
     第6步
     調整退休假設
  ================================= */

  const adjustRetirementAssumptionsBtn =
    document.getElementById(
      "adjustRetirementAssumptionsBtn"
    );


  if (
    adjustRetirementAssumptionsBtn
  ) {

    adjustRetirementAssumptionsBtn
      .addEventListener(
        "click",
        () => {

          /*
            保留所有已輸入資料，
            只直接返回 Step 1，
            讓顧問／客戶調高或調低
            退休年齡、生活費、壽命、
            通脹等核心假設。
          */

          showStep(1);

        }
      );
  }


  /* =================================
     Step 1 即時計算
  ================================= */

  [
    "currentAge",
    "retirementAge",
    "inflationRate"
  ].forEach(
    id => {

      const el =
        document.getElementById(
          id
        );


      if (el) {

        el.addEventListener(
          "input",
          updateSuggestedAndAccepted
        );


        el.addEventListener(
          "change",
          updateSuggestedAndAccepted
        );
      }
    }
  );


  /* =================================
     生活模式選擇
  ================================= */

  lifestyleCards
    .forEach(
      card => {

        card.addEventListener(
          "click",
          () => {

            lifestyleCards
              .forEach(
                item => {

                  item.classList.remove(
                    "selected"
                  );
                }
              );


            card.classList.add(
              "selected"
            );


            const expense =
              Number(
                card.dataset.expense
              ) || 0;


            if (
              todayExpenseInput
            ) {

              todayExpenseInput.value =
                expense;
            }

            const essentialPct =
              Number(card.dataset.essentialPct) || 70;

            const essentialInput =
              document.getElementById("essentialExpensePct");

            const enjoymentInput =
              document.getElementById("enjoymentExpensePct");

            if (essentialInput) essentialInput.value = essentialPct;
            if (enjoymentInput) enjoymentInput.value = Math.max(0, 100 - essentialPct);

            acceptedExpenseAuto =
              true;

            updateSuggestedAndAccepted();
            updateExpenseSplitPreview();
          }
        );
      }
    );


  /* =================================
     客戶自行修改今日生活費
  ================================= */

  if (
    todayExpenseInput
  ) {

    todayExpenseInput
      .addEventListener(
        "input",
        () => {

          lifestyleCards
            .forEach(
              item => {

                item.classList.remove(
                  "selected"
                );
              }
            );


          acceptedExpenseAuto =
            true;


          updateSuggestedAndAccepted();
          updateExpenseSplitPreview();
        }
      );
  }


  /* =================================
     客戶自行修改最終生活費
  ================================= */

  if (
    acceptedExpenseInput
  ) {

    acceptedExpenseInput
      .addEventListener(
        "input",
        () => {

          acceptedExpenseAuto =
            false;
          updateCashBufferTargetUI();
        }
      );
  }


  ["essentialExpensePct","enjoymentExpensePct"].forEach(
    id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", () => {
        const otherId = id === "essentialExpensePct" ? "enjoymentExpensePct" : "essentialExpensePct";
        const other = document.getElementById(otherId);
        const value = Math.max(0, Math.min(Number(el.value) || 0, 100));
        if (other) other.value = Math.max(0, 100 - value);
        updateExpenseSplitPreview();
      });
    }
  );


  /* =================================
     80歲後生活費選擇
  ================================= */

  age80Options
    .forEach(
      option => {

        option.addEventListener(
          "change",
          () => {

            updateExpenseSummary();
          }
        );
      }
    );


  /* =================================
     Step 3
     資產即時計算
  ================================= */

  [
    "cashBalance",
    "cashReturn",

    "fixedBalance",
    "fixedReturn",

    "insuranceBalance",
    "insuranceReturn",

    "stockBalance",
    "stockReturn",

    "fundBalance",
    "fundReturn"
  ].forEach(
    id => {

      const el =
        document.getElementById(
          id
        );


      if (el) {

        el.addEventListener(
          "input",
          () => {

            updateAssetSummary();
          }
        );


        el.addEventListener(
          "change",
          () => {

            updateAssetSummary();
          }
        );
      }
    }
  );


  /* =================================
     Step 4
     MPF 即時更新
  ================================= */

  [
    "mpfBalance",
    "mpfMonthly",
    "mpfReturn"
  ].forEach(
    id => {

      const el =
        document.getElementById(
          id
        );


      if (el) {

        el.addEventListener(
          "input",
          () => {

            calculateMPF();
          }
        );


        el.addEventListener(
          "change",
          () => {

            calculateMPF();
          }
        );
      }
    }
  );


  /* =================================
     Step 4
     MPF 投資取向按鈕
  ================================= */

  mpfProfileCards.forEach(
    card => {

      card.addEventListener(
        "click",
        () => {

          mpfProfileCards.forEach(
            item => {

              item.style.borderColor =
                "#eadfcd";

              item.style.background =
                "#fffdf8";

              item.style.boxShadow =
                "none";
            }
          );


          card.style.borderColor =
            "#d7a922";

          card.style.background =
            "#fff9e8";

          card.style.boxShadow =
            "0 8px 22px rgba(18,47,87,0.10)";


          const selectedReturn =
            Number(
              card.dataset.mpfReturn
            ) || 0;


          const mpfReturnInput =
            document.getElementById(
              "mpfReturn"
            );


          if (mpfReturnInput) {

            mpfReturnInput.value =
              selectedReturn;
          }


          calculateMPF();
        }
      );
    }
  );


  /* =================================
     預設第一步
  ================================= */
/* =================================
   Step 5
   退休固定收入及其他支援
================================= */

const governmentSupportSelect =
  document.getElementById(
    "governmentSupportSelect"
  );


const governmentSupportInput =
  document.getElementById(
    "governmentSupport"
  );


const terraInfoToggles =
  document.querySelectorAll(
    ".terra-info-toggle"
  );


/* =================================
   Step 5
   資料說明 ? 開關
================================= */

terraInfoToggles.forEach(
  button => {

    button.addEventListener(
      "click",
      () => {

        const targetId =
          button.dataset.target;


        const panel =
          document.getElementById(
            targetId
          );


        if (!panel) {

          return;
        }


        const isOpen =
          !panel.hidden;


        panel.hidden =
          isOpen;


        button.setAttribute(
          "aria-expanded",
          String(!isOpen)
        );


        /*
          TERRA style：
          展開時轉金色
        */

        if (!isOpen) {

          button.style.background =
            "#d7a922";

          button.style.color =
            "#122f57";

          button.style.transform =
            "scale(1.06)";

        } else {

          button.style.background =
            "#122f57";

          button.style.color =
            "#ffffff";

          button.style.transform =
            "scale(1)";
        }

      }
    );

  }
);


/* =================================
   Step 5
   政府津貼選擇
================================= */

function updateGovernmentSupport() {

  if (
    !governmentSupportSelect ||
    !governmentSupportInput
  ) {

    return;
  }


  const amount =
    Number(
      governmentSupportSelect.value
    ) || 0;


  governmentSupportInput.value =
    amount;


  updateRetirementIncomeSummary();
}


if (governmentSupportSelect) {

  governmentSupportSelect
    .addEventListener(
      "change",
      updateGovernmentSupport
    );
}


/* =================================
   Step 5
   每月收入總覽
================================= */

function updateRetirementIncomeSummary() {

  const government =
    number(
      "governmentSupport"
    );


  const family =
    number(
      "familySupport"
    );


  const rental =
    number(
      "rentalIncome"
    );


  const annuity =
    number(
      "hkAnnuity"
    );


  const reverseMortgage =
    number(
      "reverseMortgage"
    );


  const other =
    number(
      "otherIncome"
    );

  const semiRetirement =
    getSemiRetirementData();

  const semiIncome =
    semiRetirement.enabled
      ? semiRetirement.income
      : 0;


  const total =
    government +
    family +
    rental +
    annuity +
    reverseMortgage +
    other +
    semiIncome;


  const previewMap = {

    incomeGovernmentPreview:
      government,

    incomeFamilyPreview:
      family,

    incomeRentalPreview:
      rental,

    incomeAnnuityPreview:
      annuity,

    incomeReverseMortgagePreview:
      reverseMortgage,

    incomeSemiRetirementPreview:
      semiIncome,

    incomeOtherPreview:
      other,

    monthlyRetirementIncomeTotal:
      total
  };


  Object.entries(
    previewMap
  ).forEach(
    ([id, value]) => {

      const el =
        document.getElementById(id);


      if (el) {

        el.textContent =
          money(value);
      }

    }
  );
}


/* =================================
   Step 5
   所有收入即時更新
================================= */

[
  "familySupport",
  "rentalIncome",
  "hkAnnuity",
  "reverseMortgage",
  "otherIncome"
].forEach(
  id => {

    const el =
      document.getElementById(id);


    if (!el) {

      return;
    }


    el.addEventListener(
      "input",
      updateRetirementIncomeSummary
    );


    el.addEventListener(
      "change",
      updateRetirementIncomeSummary
    );

  }
);


const semiRetirementEnabled =
  document.getElementById("semiRetirementEnabled");

if (semiRetirementEnabled) {
  semiRetirementEnabled.addEventListener("change", () => {
    const basic = getBasicData();
    const start = document.getElementById("semiRetirementStartAge");
    const end = document.getElementById("semiRetirementEndAge");
    if (semiRetirementEnabled.checked) {
      if (start && !start.value) start.value = basic.retirementAge || "";
      if (end && !end.value) end.value = Math.min(getMpfAccessAge(), basic.lifeExpectancy || getMpfAccessAge());
    }
    syncSemiRetirementUI();
    updateRetirementIncomeSummary();
  });
}

["semiRetirementIncome","semiRetirementStartAge","semiRetirementEndAge"].forEach(
  id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", () => {
      syncSemiRetirementUI();
      updateRetirementIncomeSummary();
    });
    el.addEventListener("change", () => {
      syncSemiRetirementUI();
      updateRetirementIncomeSummary();
    });
  }
);

document.querySelectorAll('input[name="mpfAccessAge"]').forEach(
  input => {
    input.addEventListener("change", () => {
      updateRetirementIncomeSummary();
      if (currentStep === 6) updateGapResult();
    });
  }
);


/* =================================
   Step 5
   初次載入
================================= */

syncSemiRetirementUI();
updateGovernmentSupport();
updateRetirementIncomeSummary();
  /* =========================================
   STEP 6 DASHBOARD UPGRADE
   iPad Landscape / 退休資產可持續性分析
========================================= */


/* =========================================
   資產名稱及預設提款次序
========================================= */

const sustainabilityAssetLabels = {
  mpf: "MPF",
  stock: "股票",
  fund: "基金",
  fixed: "定息",
  insurance: "保險",
  cash: "銀行活期"
};


let withdrawalOrder = [
  "mpf",
  "stock",
  "fund",
  "fixed",
  "insurance",
  "cash"
];


let retirementScenario =
  "conservative";


/*
  第6步 提款策略與回報假設分開。
  custom    = 使用顧問手動排序
  defensive = 優先低波動／高流動性資產
  harvest   = 優先較高增長資產作簡化收割情境
*/

let withdrawalMode =
  "custom";


const defensiveWithdrawalOrder = [
  "cash",
  "fixed",
  "insurance",
  "fund",
  "stock",
  "mpf"
];


const harvestWithdrawalOrder = [
  "stock",
  "fund",
  "mpf",
  "insurance",
  "fixed",
  "cash"
];



function getActiveWithdrawalOrder() {

  if (
    withdrawalMode ===
    "defensive"
  ) {

    return [
      ...defensiveWithdrawalOrder
    ];
  }


  if (
    withdrawalMode ===
    "harvest"
  ) {

    return [
      ...harvestWithdrawalOrder
    ];
  }


  return [
    ...withdrawalOrder
  ];
}

function getCashBufferTarget() {
  return Math.max(getRetirementMonthlyExpense() * 12, 0);
}

function updateCashBufferTargetUI() {
  const el = document.getElementById("cashBufferTarget");
  if (el) el.textContent = money(getCashBufferTarget());
}



function syncWithdrawalModeUI() {

  document
    .querySelectorAll(
      "[data-withdrawal-mode]"
    )
    .forEach(
      button => {

        const selected =
          button.dataset
            .withdrawalMode ===
          withdrawalMode;


        button.style.border =
          selected
            ? "2px solid #d7a922"
            : "1px solid #eadfcd";


        button.style.background =
          selected
            ? "#fff4cf"
            : "#ffffff";

      }
    );


  const note =
    document.getElementById(
      "withdrawalModeNote"
    );


  if (note) {

    if (
      withdrawalMode ===
      "defensive"
    ) {

      note.textContent =
        "流動性優先：先使用銀行活期、定息及較低波動資產。上方「現金安全網」只作應急儲備提醒，不會改變本策略的提款次序。";

    } else if (
      withdrawalMode ===
      "harvest"
    ) {

      note.textContent =
        "資產整理優先：較早處理股票、基金及需要較多管理的資產；銀行活期仍按本策略的既定次序處理。";

    } else {

      note.textContent =
        "自訂次序：按 ↑ ↓ 自行設定提款先後。現金安全網只作提醒，不會自動改變你設定的銀行活期次序。";
    }
  }

}


/* =========================================
   退休前回報率
========================================= */

function getPreRetirementReturnRates() {

  return {
    mpf:
      percentage("mpfReturn"),

    stock:
      percentage("stockReturn"),

    fund:
      percentage("fundReturn"),

    fixed:
      percentage("fixedReturn"),

    insurance:
      percentage("insuranceReturn"),

    cash:
      percentage("cashReturn")
  };
}


/* =========================================
   較穩健退休後規劃假設

   注意：
   這不是市場預測或保證回報。
   只是在退休可持續性分析中，
   避免無條件沿用高增長假設。

   規則：
   退休後回報不高於退休前設定，
   並加入以下規劃上限。
========================================= */

function getConservativeRetirementReturns() {

  const pre =
    getPreRetirementReturnRates();


  return {
    mpf:
      Math.min(
        pre.mpf,
        0.035
      ),

    stock:
      Math.min(
        pre.stock,
        0.04
      ),

    fund:
      Math.min(
        pre.fund,
        0.04
      ),

    fixed:
      Math.min(
        pre.fixed,
        0.03
      ),

    insurance:
      Math.min(
        pre.insurance,
        0.04
      ),

    cash:
      Math.min(
        pre.cash,
        0.01
      )
  };
}


/* =========================================
   自訂退休後回報率
========================================= */

function getCustomRetirementReturns() {

  return {
    mpf:
      percentage(
        "retirementReturnMpf"
      ),

    stock:
      percentage(
        "retirementReturnStock"
      ),

    fund:
      percentage(
        "retirementReturnFund"
      ),

    fixed:
      percentage(
        "retirementReturnFixed"
      ),

    insurance:
      percentage(
        "retirementReturnInsurance"
      ),

    cash:
      percentage(
        "retirementReturnCash"
      )
  };
}


/* =========================================
   目前 第6步 使用的退休後回報率
========================================= */

function getRetirementReturnRates() {

  if (
    retirementScenario ===
    "current"
  ) {

    return (
      getPreRetirementReturnRates()
    );
  }


  if (
    retirementScenario ===
    "custom"
  ) {

    return (
      getCustomRetirementReturns()
    );
  }


  return (
    getConservativeRetirementReturns()
  );
}


/* =========================================
   顯示退休前 / 退休後回報率
========================================= */

function syncRetirementReturnUI() {

  const pre =
    getPreRetirementReturnRates();


  let post;


  if (
    retirementScenario ===
    "current"
  ) {

    post = pre;

  } else if (
    retirementScenario ===
    "custom"
  ) {

    post =
      getCustomRetirementReturns();

  } else {

    post =
      getConservativeRetirementReturns();
  }


  const rows = {
    mpf: {
      preId:
        "preReturnMpf",
      postId:
        "retirementReturnMpf"
    },

    stock: {
      preId:
        "preReturnStock",
      postId:
        "retirementReturnStock"
    },

    fund: {
      preId:
        "preReturnFund",
      postId:
        "retirementReturnFund"
    },

    fixed: {
      preId:
        "preReturnFixed",
      postId:
        "retirementReturnFixed"
    },

    insurance: {
      preId:
        "preReturnInsurance",
      postId:
        "retirementReturnInsurance"
    },

    cash: {
      preId:
        "preReturnCash",
      postId:
        "retirementReturnCash"
    }
  };


  Object.entries(
    rows
  ).forEach(
    (
      [
        key,
        ids
      ]
    ) => {

      const preEl =
        document.getElementById(
          ids.preId
        );


      const postEl =
        document.getElementById(
          ids.postId
        );


      if (preEl) {

        preEl.textContent =
          (
            pre[key] *
            100
          )
            .toFixed(1) +
          "%";
      }


      if (
        postEl &&
        retirementScenario !==
          "custom"
      ) {

        postEl.value =
          (
            post[key] *
            100
          )
            .toFixed(1);
      }


      if (postEl) {

        postEl.disabled =
          retirementScenario !==
          "custom";


        postEl.style.background =
          retirementScenario ===
          "custom"
            ? "#ffffff"
            : "#f4f1e8";


        postEl.style.color =
          "#122f57";
      }

    }
  );


  const note =
    document.getElementById(
      "retirementScenarioNote"
    );


  if (note) {

    if (
      retirementScenario ===
      "conservative"
    ) {

      note.textContent =
        "較穩健：退休後回報不高於退休前設定，並使用 TERRA 規劃上限。此為規劃情境，不是回報保證。";

    } else if (
      retirementScenario ===
      "current"
    ) {

      note.textContent =
        "沿用目前：退休後仍使用 第3步／第4步 的回報率。若股票或基金回報假設偏高，退休需求可能被低估。";

    } else {

      note.textContent =
        "自行設定：你可以逐項輸入退休後回報率，右邊結果會即時更新。";
    }

  }


  document
    .querySelectorAll(
      "[data-retirement-scenario]"
    )
    .forEach(
      button => {

        const selected =
          button.dataset
            .retirementScenario ===
          retirementScenario;


        button.style.border =
          selected
            ? "2px solid #d7a922"
            : "1px solid #eadfcd";


        button.style.background =
          selected
            ? "#fff4cf"
            : "#ffffff";

      }
    );
}


/* =========================================
   政府收入按年齡開始
========================================= */

function getGovernmentSupportAtAge(
  age
) {

  const select =
    document.getElementById(
      "governmentSupportSelect"
    );


  if (!select) {

    return 0;
  }


  const selectedOption =
    select.options[
      select.selectedIndex
    ];


  if (!selectedOption) {

    return 0;
  }


  const type =
    selectedOption.dataset
      .supportType;


  const amount =
    Number(
      select.value
    ) || 0;


  if (
    type === "oaa"
  ) {

    return age >= 70
      ? amount
      : 0;
  }


  if (
    type === "oala"
  ) {

    return age >= 65
      ? amount
      : 0;
  }


  return 0;
}


/* =========================================
   指定年齡固定退休收入
========================================= */

function getFixedIncomeAtAge(
  age
) {

  return (
    getGovernmentSupportAtAge(
      age
    ) +

    number(
      "familySupport"
    ) +

    number(
      "rentalIncome"
    ) +

    number(
      "hkAnnuity"
    ) +

    number(
      "reverseMortgage"
    ) +

    number(
      "otherIncome"
    ) +

    getSemiRetirementIncomeAtAge(
      age
    )
  );
}


/* =========================================
   升級退休固定收入計算
========================================= */

calculateRetirementIncome =
  function() {

    const {
      retirementAge,
      retirementYears
    } = getBasicData();


    const rows = [];

    let totalIncome = 0;


    for (
      let year = 0;
      year < retirementYears;
      year++
    ) {

      const age =
        retirementAge +
        year;


      const monthlyIncome =
        getFixedIncomeAtAge(
          age
        );


      const annualIncome =
        monthlyIncome *
        12;


      totalIncome +=
        annualIncome;


      rows.push({
        age,
        year:
          year + 1,
        monthlyIncome,
        annualIncome
      });
    }


    return {
      monthlyIncome:
        getFixedIncomeAtAge(
          retirementAge
        ),

      totalIncome,

      rows
    };

  };


/* =========================================
   資產總和
========================================= */

function sumSustainabilityAssets(
  balances
) {

  return Object
    .values(
      balances
    )
    .reduce(
      (
        total,
        value
      ) =>
        total +
        (
          Number(value) ||
          0
        ),
      0
    );
}


/* =========================================
   建立資產使用統計
========================================= */

function createAssetUsageStats(
  balances
) {

  const stats = {};


  Object.keys(
    balances
  ).forEach(
    key => {

      stats[key] = {
        initialBalance:
          balances[key] || 0,

        firstWithdrawalAge:
          null,

        lastWithdrawalAge:
          null,

        depletedAge:
          null,

        balanceAtFirstWithdrawal:
          null,

        totalWithdrawn:
          0
      };

    }
  );


  return stats;
}


/* =========================================
   退休資產年度模擬
========================================= */

function simulateRetirementSustainability(
  options = {}
) {

  const basic =
    getBasicData();


  const expenses =
    calculateRetirementExpenses();


  const assets =
    calculateAssets();


  const mpf =
    calculateMPF();


  let balances = {
    mpf,
    stock:
      assets.stock,
    fund:
      assets.fund,
    fixed:
      assets.fixed,
    insurance:
      assets.insurance,
    cash:
      assets.cash
  };


  if (options.initialBalances) {
    balances = { ...balances, ...options.initialBalances };
  }

  const returns =
    options.returnRates ||
    getRetirementReturnRates();


  const order =
    options.withdrawalOrder ||
    getActiveWithdrawalOrder();


  const initialAssets =
    sumSustainabilityAssets(
      balances
    );


  const usageStats =
    createAssetUsageStats(
      balances
    );


  const rows = [];

  let fundingGap = 0;

  let firstShortfallAge =
    null;

  let totalGrowth = 0;

  let totalIncomeUsed = 0;

  let totalIncomeReceived = 0;

  let totalWithdrawals = 0;


  const growthByAsset = {
    mpf: 0,
    stock: 0,
    fund: 0,
    fixed: 0,
    insurance: 0,
    cash: 0
  };


  expenses.rows.forEach(
    expenseRow => {

      const age =
        expenseRow.age;


      const openingAssets =
        sumSustainabilityAssets(
          balances
        );


      const additionalIncome = Math.max(0, options.extraMonthlyIncome ? options.extraMonthlyIncome(age) : 0);
      const annualIncome = Math.max(0, getFixedIncomeAtAge(age) - (options.excludeGovernment ? getGovernmentSupportAtAge(age) : 0) + additionalIncome) * 12;


      const incomeUsed =
        Math.min(
          annualIncome,
          expenseRow.annualExpense
        );


      totalIncomeReceived +=
        annualIncome;


      totalIncomeUsed +=
        incomeUsed;


      const amountRequired =
        Math.max(
          expenseRow.annualExpense -
          incomeUsed,
          0
        );


      let remainingNeed =
        amountRequired;


      const withdrawals = {
        mpf: 0,
        stock: 0,
        fund: 0,
        fixed: 0,
        insurance: 0,
        cash: 0
      };


      order.forEach(
        assetKey => {

          if (
            remainingNeed <= 0
          ) {

            return;
          }


          /*
            一般退休情境：
            65歲前先不使用 MPF。
          */

          if (
            assetKey === "mpf" &&
            age < getMpfAccessAge()
          ) {

            return;
          }


          const rawAvailable =
            Math.max(
              balances[
                assetKey
              ] || 0,
              0
            );

          const available =
            rawAvailable;


          if (
            available <= 0
          ) {

            return;
          }


          if (
            usageStats[
              assetKey
            ]
              .firstWithdrawalAge ===
            null
          ) {

            usageStats[
              assetKey
            ]
              .firstWithdrawalAge =
              age;


            usageStats[
              assetKey
            ]
              .balanceAtFirstWithdrawal =
              available;
          }


          const take =
            Math.min(
              available,
              remainingNeed
            );


          balances[
            assetKey
          ] -=
            take;


          withdrawals[
            assetKey
          ] +=
            take;


          usageStats[
            assetKey
          ]
            .totalWithdrawn +=
            take;


          usageStats[
            assetKey
          ]
            .lastWithdrawalAge =
            age;


          remainingNeed -=
            take;


          if (
            balances[
              assetKey
            ] <= 0.01
          ) {

            balances[
              assetKey
            ] = 0;


            usageStats[
              assetKey
            ]
              .depletedAge =
              age;
          }

        }
      );


      const totalWithdrawal =
        Object
          .values(
            withdrawals
          )
          .reduce(
            (
              total,
              value
            ) =>
              total +
              value,
            0
          );


      totalWithdrawals +=
        totalWithdrawal;


      const unmetShortfall =
        Math.max(
          remainingNeed,
          0
        );


      if (
        unmetShortfall > 0
      ) {

        fundingGap +=
          unmetShortfall;


        if (
          firstShortfallAge ===
          null
        ) {

          firstShortfallAge =
            age;
        }

      }


      /*
        年末：
        未提款的餘額繼續按退休後回報增值。
      */

      let annualGrowth = 0;


      Object.keys(
        balances
      ).forEach(
        assetKey => {

          const currentBalance =
            balances[
              assetKey
            ] || 0;


          if (
            currentBalance <= 0
          ) {

            return;
          }


          const growth =
            currentBalance *
            (
              returns[
                assetKey
              ] || 0
            );


          balances[
            assetKey
          ] +=
            growth;


          annualGrowth +=
            growth;


          growthByAsset[
            assetKey
          ] +=
            growth;

        }
      );


      totalGrowth +=
        annualGrowth;

      // Retain unspent fixed income as cash at year end (no same-year interest).
      const annualSurplus = Math.max(annualIncome - expenseRow.annualExpense, 0);
      balances.cash += annualSurplus;

      const endingAssets =
        sumSustainabilityAssets(
          balances
        );


      rows.push({
        age,
        year:
          expenseRow.year,
        annualExpense:
          expenseRow.annualExpense,
        annualIncome,
        annualSurplus,
        additionalIncome,
        incomeUsed,
        amountRequired,
        totalWithdrawal,
        unmetShortfall,
        openingAssets,
        annualGrowth,
        endingAssets,
        withdrawals,
        balances:
          {
            ...balances
          }
      });

    }
  );


  const endingAssets =
    sumSustainabilityAssets(
      balances
    );


  Object.keys(
    usageStats
  ).forEach(
    key => {

      usageStats[
        key
      ].endingBalance =
        balances[
          key
        ] || 0;


      const first =
        usageStats[
          key
        ].firstWithdrawalAge;


      const last =
        usageStats[
          key
        ].lastWithdrawalAge;


      usageStats[key].yearsUsed = rows.filter(row => (row.withdrawals[key] || 0) > 0.01).length;

    }
  );


  const mpfAccessAge =
    getMpfAccessAge();

  const bridgeRows =
    rows.filter(
      row =>
        row.age < mpfAccessAge
    );

  const bridgeFundingNeed =
    bridgeRows.reduce(
      (total, row) =>
        total + row.amountRequired,
      0
    );

  const bridgeSemiIncome =
    bridgeRows.reduce(
      (total, row) =>
        total +
        getSemiRetirementIncomeAtAge(row.age) * 12,
      0
    );


  return {
    initialAssets,
    endingAssets,
    fundingGap,
    firstShortfallAge,
    sustainableToLifeExpectancy:
      fundingGap <= 0,
    mpfAccessAge,
    bridgeFundingNeed,
    bridgeSemiIncome,
    rows,
    finalBalances:
      {
        ...balances
      },
    retirementAge:
      basic.retirementAge,
    lifeExpectancy:
      basic.lifeExpectancy,
    returnRates:
      {
        ...returns
      },
    usageStats,
    totalGrowth,
    growthByAsset,
    totalIncomeUsed,
    totalIncomeReceived,
    totalWithdrawals
  };
}


/* =========================================
   升級 calculateGap
========================================= */

calculateGap =
  function() {

    const expense =
      calculateRetirementExpenses();


    const assets =
      calculateAssets();


    const mpf =
      calculateMPF();


    const income =
      calculateRetirementIncome();


    const simulation =
      simulateRetirementSustainability();


    return {
      expense,
      assets,
      mpf,
      income,
      totalAssets:
        simulation.initialAssets,
      gap:
        simulation.fundingGap,
      simulation
    };

  };


/* =========================================
   Scenario 顯示文字
========================================= */

function describeSimulationResult(
  simulation
) {

  if (
    simulation.fundingGap > 0
  ) {

    return (
      `${simulation.firstShortfallAge}歲開始不足 · ` +
      `${money(simulation.fundingGap)}`
    );
  }


  return (
    `可支持至${simulation.lifeExpectancy}歲 · ` +
    `餘 ${money(simulation.endingAssets)}`
  );
}


/* =========================================
   Sustainability Chart
========================================= */

function createSustainabilityChart(
  simulation
) {

  const rows =
    simulation.rows;


  if (
    !rows ||
    rows.length === 0
  ) {

    return "";
  }


  const width = 760;
  const height = 330;

  const left = 78;
  const right = 78;
  const top = 32;
  const bottom = 48;


  const chartWidth =
    width -
    left -
    right;


  const chartHeight =
    height -
    top -
    bottom;


  const maxAssets =
    Math.max(
      simulation.initialAssets,
      ...rows.map(
        row =>
          row.endingAssets
      ),
      1
    ) *
    1.08;


  const maxExpense =
    Math.max(
      ...rows.map(
        row =>
          row.annualExpense
      ),
      1
    ) *
    1.10;


  const points =
    rows.map(
      (
        row,
        index
      ) => {

        const x =
          left +
          (
            index /
            Math.max(
              rows.length - 1,
              1
            )
          ) *
          chartWidth;


        const assetY =
          top +
          chartHeight -
          (
            row.endingAssets /
            maxAssets
          ) *
          chartHeight;


        const expenseY =
          top +
          chartHeight -
          (
            row.annualExpense /
            maxExpense
          ) *
          chartHeight;


        return {
          ...row,
          x,
          assetY,
          expenseY
        };
      }
    );


  const assetLine =
    points
      .map(
        point =>
          `${point.x},${point.assetY}`
      )
      .join(" ");


  const expenseLine =
    points
      .map(
        point =>
          `${point.x},${point.expenseY}`
      )
      .join(" ");


  const gridLines = [];


  for (
    let i = 0;
    i <= 4;
    i++
  ) {

    const ratio =
      i / 4;


    const y =
      top +
      chartHeight -
      ratio *
      chartHeight;


    const assetValue =
      maxAssets *
      ratio;


    const expenseValue =
      maxExpense *
      ratio;


    gridLines.push(`

      <line
        x1="${left}"
        y1="${y}"
        x2="${left + chartWidth}"
        y2="${y}"
        stroke="#eadfcd"
        stroke-width="1"
      />

      <text
        x="${left - 10}"
        y="${y + 4}"
        text-anchor="end"
        font-size="10"
        fill="#687386"
      >
        ${compactMoney(assetValue)}
      </text>

      <text
        x="${left + chartWidth + 10}"
        y="${y + 4}"
        text-anchor="start"
        font-size="10"
        fill="#b38200"
      >
        ${compactMoney(expenseValue)}
      </text>

    `);
  }


  let shortfallMarker = "";


  if (
    simulation.firstShortfallAge
  ) {

    const point =
      points.find(
        item =>
          item.age ===
          simulation
            .firstShortfallAge
      );


    if (point) {

      shortfallMarker = `

        <line
          x1="${point.x}"
          y1="${top}"
          x2="${point.x}"
          y2="${top + chartHeight}"
          stroke="#9f1020"
          stroke-width="2"
          stroke-dasharray="6 6"
        />

        <text
          x="${point.x + 6}"
          y="${top + 15}"
          font-size="10"
          fill="#9f1020"
          font-weight="700"
        >
          ${point.age}歲不足
        </text>

      `;
    }
  }


  const startPoint =
    points[0];


  const middlePoint =
    points[
      Math.floor(
        points.length / 2
      )
    ];


  const endPoint =
    points[
      points.length - 1
    ];


  return `

    <div
      style="
        width:100%;
        overflow:hidden;
      "
    >

      <svg
        viewBox="0 0 ${width} ${height}"
        width="100%"
        style="
          display:block;
        "
      >

        ${gridLines.join("")}

        <polyline
          points="${assetLine}"
          fill="none"
          stroke="#122f57"
          stroke-width="5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <polyline
          points="${expenseLine}"
          fill="none"
          stroke="#d7a922"
          stroke-width="4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        ${shortfallMarker}

        <line
          x1="${left}"
          y1="${top + chartHeight}"
          x2="${left + chartWidth}"
          y2="${top + chartHeight}"
          stroke="#122f57"
          stroke-width="2"
        />

        <text
          x="${startPoint.x}"
          y="${height - 15}"
          text-anchor="start"
          font-size="11"
          fill="#687386"
        >
          ${startPoint.age}歲
        </text>

        <text
          x="${middlePoint.x}"
          y="${height - 15}"
          text-anchor="middle"
          font-size="11"
          fill="#687386"
        >
          ${middlePoint.age}歲
        </text>

        <text
          x="${endPoint.x}"
          y="${height - 15}"
          text-anchor="end"
          font-size="11"
          fill="#687386"
        >
          ${endPoint.age}歲
        </text>

      </svg>

    </div>

  `;
}


/* =========================================
   提款次序 UI
========================================= */

function renderWithdrawalOrder() {

  const container =
    document.getElementById(
      "withdrawalOrderList"
    );


  if (!container) {

    return;
  }


  const activeOrder =
    getActiveWithdrawalOrder();


  const allowManualEdit =
    withdrawalMode ===
    "custom";


  container.innerHTML =
    activeOrder
      .map(
        (
          assetKey,
          index
        ) => `

          <div
            style="
              display:grid;
              grid-template-columns:30px 1fr auto;
              gap:8px;
              align-items:center;
              padding:6px 8px;
              border:1px solid #eadfcd;
              border-radius:10px;
              background:#ffffff;
            "
          >

            <span
              style="
                display:flex;
                align-items:center;
                justify-content:center;
                width:26px;
                height:26px;
                border-radius:50%;
                background:#122f57;
                color:#ffffff;
                font-size:11px;
                font-weight:800;
              "
            >
              ${index + 1}
            </span>

            <strong
              style="
                color:#122f57;
                font-size:12px;
              "
            >
              ${
                sustainabilityAssetLabels[
                  assetKey
                ]
              }
            </strong>

            <div
              style="
                display:flex;
                gap:5px;
              "
            >

              <button
                type="button"
                data-order-direction="up"
                data-order-index="${index}"
                ${
                  !allowManualEdit ||
                  index === 0
                    ? "disabled"
                    : ""
                }
                style="
                  width:31px;
                  height:29px;
                  border:1px solid #eadfcd;
                  border-radius:7px;
                  background:#ffffff;
                  color:#122f57;
                  cursor:${allowManualEdit ? "pointer" : "default"};
                  opacity:${allowManualEdit ? "1" : ".35"};
                  font-size:14px;
                  padding:0;
                "
              >
                ↑
              </button>

              <button
                type="button"
                data-order-direction="down"
                data-order-index="${index}"
                ${
                  !allowManualEdit ||
                  index ===
                  activeOrder.length -
                  1
                    ? "disabled"
                    : ""
                }
                style="
                  width:31px;
                  height:29px;
                  border:1px solid #eadfcd;
                  border-radius:7px;
                  background:#ffffff;
                  color:#122f57;
                  cursor:${allowManualEdit ? "pointer" : "default"};
                  opacity:${allowManualEdit ? "1" : ".35"};
                  font-size:14px;
                  padding:0;
                "
              >
                ↓
              </button>

            </div>

          </div>

        `
      )
      .join("");
}


/* =========================================
   各類資產使用年期
========================================= */

function createAssetUsageTable(
  simulation
) {

  const {
    retirementAge,
    lifeExpectancy
  } = simulation;


  const totalYears =
    Math.max(
      lifeExpectancy -
      retirementAge,
      1
    );


  const rows =
    getActiveWithdrawalOrder().map(
      assetKey => {

        const stat =
          simulation
            .usageStats[
              assetKey
            ];


        const initial =
          stat.initialBalance;


        let periodText =
          "未需要使用";


        let yearsText =
          "—";


        let firstAmountText =
          "—";


        if (
          initial <= 0
        ) {

          periodText =
            "沒有資產";

        } else if (
          stat.firstWithdrawalAge !==
          null
        ) {

          const endAge =
            stat.depletedAge !==
            null
              ? stat.depletedAge
              : lifeExpectancy;


          periodText =
            stat.depletedAge !==
            null
              ? `${stat.firstWithdrawalAge}–${endAge}歲`
              : `${stat.firstWithdrawalAge}歲開始，預計壽命時仍有餘額`;


          yearsText =
            stat.depletedAge !==
            null
              ? `約 ${stat.yearsUsed} 年`
              : "仍未用完";


          firstAmountText =
            money(
              stat
                .balanceAtFirstWithdrawal ||
              0
            );
        }


        const startAge =
          stat.firstWithdrawalAge;


        const endAge =
          stat.depletedAge !== null
            ? stat.depletedAge
            : (
                startAge !== null
                  ? lifeExpectancy
                  : retirementAge
              );


        const leftPct =
          startAge !== null
            ? Math.max(
                0,
                Math.min(
                  100,
                  (
                    (
                      startAge -
                      retirementAge
                    ) /
                    totalYears
                  ) *
                  100
                )
              )
            : 0;


        const widthPct =
          startAge !== null
            ? Math.max(
                2,
                Math.min(
                  100 -
                  leftPct,
                  (
                    (
                      endAge -
                      startAge +
                      1
                    ) /
                    totalYears
                  ) *
                  100
                )
              )
            : 0;


        return `

          <tr>

            <td
              style="
                padding:10px 8px;
                border-bottom:1px solid #f0ebe1;
                font-weight:800;
                color:#122f57;
                white-space:nowrap;
              "
            >
              ${
                sustainabilityAssetLabels[
                  assetKey
                ]
              }
            </td>

            <td
              style="
                padding:10px 8px;
                border-bottom:1px solid #f0ebe1;
                white-space:nowrap;
              "
            >
              ${money(initial)}
            </td>

            <td
              style="
                padding:10px 8px;
                border-bottom:1px solid #f0ebe1;
                white-space:nowrap;
              "
            >
              ${firstAmountText}
            </td>

            <td
              style="
                padding:10px 8px;
                border-bottom:1px solid #f0ebe1;
                min-width:250px;
              "
            >

              <div
                style="
                  margin-bottom:5px;
                  font-size:11px;
                  color:#687386;
                "
              >
                ${periodText}
              </div>

              <div
                style="
                  position:relative;
                  height:8px;
                  border-radius:999px;
                  background:#eee7da;
                  overflow:hidden;
                "
              >

                ${
                  startAge !== null
                    ? `
                      <div
                        style="
                          position:absolute;
                          left:${leftPct}%;
                          width:${widthPct}%;
                          height:100%;
                          border-radius:999px;
                          background:#d7a922;
                        "
                      ></div>
                    `
                    : ""
                }

              </div>

            </td>

            <td
              style="
                padding:10px 8px;
                border-bottom:1px solid #f0ebe1;
                font-weight:800;
                color:#7f1020;
                white-space:nowrap;
              "
            >
              ${yearsText}
            </td>

            <td
              style="
                padding:10px 8px;
                border-bottom:1px solid #f0ebe1;
                white-space:nowrap;
              "
            >
              ${money(
                stat.endingBalance ||
                0
              )}
            </td>

          </tr>

        `;
      }
    )
      .join("");


  return `

    <div
      style="
        border:1px solid #eadfcd;
        border-radius:16px;
        background:#fffdf8;
        overflow:hidden;
      "
    >

      <table
        style="
          width:100%;
          border-collapse:collapse;
          font-size:12px;
        "
      >

        <thead
          style="
            background:#122f57;
            color:#ffffff;
          "
        >

          <tr>

            <th style="padding:10px 8px;text-align:left;">
              資產
            </th>

            <th style="padding:10px 8px;text-align:left;">
              退休時金額
            </th>

            <th style="padding:10px 8px;text-align:left;">
              開始提款時金額
            </th>

            <th style="padding:10px 8px;text-align:left;">
              使用時間線
            </th>

            <th style="padding:10px 8px;text-align:left;">
              可用年期
            </th>

            <th style="padding:10px 8px;text-align:left;">
              預計壽命時餘額
            </th>

          </tr>

        </thead>

        <tbody>
          ${rows}
        </tbody>

      </table>

    </div>

  `;
}


/* =========================================
   第6步 主畫面更新
========================================= */

updateGapResult =
  function() {

    syncRetirementReturnUI();

    updateCashBufferTargetUI();

    const data =
      calculateGap();


    const simulation =
      data.simulation;


    /*
      比較：
      沿用退休前回報
    */

    const baselineSimulation =
      simulateRetirementSustainability({
        returnRates:
          getPreRetirementReturnRates(),
        withdrawalOrder:
          getActiveWithdrawalOrder()
      });


    const totalExpense =
      document.getElementById(
        "totalExpenseResult"
      );


    const totalAssets =
      document.getElementById(
        "totalAssetsResult"
      );


    const income =
      document.getElementById(
        "incomeValueResult"
      );


    const growth =
      document.getElementById(
        "retirementGrowthResult"
      );


    const gap =
      document.getElementById(
        "retirementGapResult"
      );


    const gapLabel =
      document.getElementById(
        "retirementGapLabel"
      );


    const gapDescription =
      document.getElementById(
        "retirementGapDescription"
      );


    const gapCard =
      document.getElementById(
        "retirementGapCard"
      );


    const shortfallAge =
      document.getElementById(
        "shortfallAgeResult"
      );


    const endingAssets =
      document.getElementById(
        "endingAssetsResult"
      );


    const status =
      document.getElementById(
        "sustainabilityStatus"
      );


    const chart =
      document.getElementById(
        "sustainabilityChart"
      );


    const baselineResult =
      document.getElementById(
        "baselineScenarioResult"
      );


    const activeResult =
      document.getElementById(
        "activeScenarioResult"
      );


    const activeLabel =
      document.getElementById(
        "activeScenarioLabel"
      );


    const usageTable =
      document.getElementById(
        "assetUsageTable"
      );


    const reconciliation =
      document.getElementById(
        "retirementReconciliation"
      );


    const initialAssetsLabel =
      document.getElementById(
        "initialAssetsLabel"
      );


    if (totalExpense) {

      totalExpense.textContent =
        money(
          data.expense
            .totalExpense
        );
    }


    if (totalAssets) {

      totalAssets.textContent =
        money(
          simulation
            .initialAssets
        );
    }


    if (
      initialAssetsLabel
    ) {

      initialAssetsLabel.textContent =
        `${simulation.retirementAge}歲退休時起始可動用資產`;
    }


    if (income) {

      income.textContent =
        money(
          simulation
            .totalIncomeReceived
        );
    }


    if (growth) {

      growth.textContent =
        "+ " +
        money(
          simulation
            .totalGrowth
        );
    }


    if (endingAssets) {

      endingAssets.textContent =
        money(
          simulation
            .endingAssets
        );
    }


    const bridgeLabel = document.getElementById("bridgePeriodLabel");
    const bridgeNeed = document.getElementById("bridgeFundingNeed");
    const bridgeSemi = document.getElementById("bridgeSemiIncome");
    const bridgeExplanation = document.getElementById("bridgeExplanation");

    if (bridgeLabel) {
      bridgeLabel.textContent =
        simulation.retirementAge < simulation.mpfAccessAge
          ? `${simulation.retirementAge}–${simulation.mpfAccessAge}歲`
          : "沒有退休過渡期";
    }

    if (bridgeNeed) {
      bridgeNeed.textContent =
        simulation.retirementAge < simulation.mpfAccessAge
          ? money(simulation.bridgeFundingNeed)
          : "HK$ 0";
    }

    if (bridgeSemi) {
      bridgeSemi.textContent =
        money(simulation.bridgeSemiIncome);
    }

    if (bridgeExplanation) {
      bridgeExplanation.textContent =
        simulation.retirementAge < simulation.mpfAccessAge
          ? `由 ${simulation.retirementAge} 歲退休至 ${simulation.mpfAccessAge} 歲 MPF 預計開始動用前，生活費先由半退休收入、固定收入及其他可動用資產支援。`
          : "退休年齡已達 MPF 預計開始動用年齡，沒有退休過渡期。";
    }


    if (
      simulation.fundingGap > 0
    ) {

      if (gapLabel) {

        gapLabel.textContent =
          "退休資金缺口（退休期累積）";
      }


      if (gap) {

        gap.textContent =
          money(
            simulation
              .fundingGap
          );
      }


      if (
        shortfallAge
      ) {

        shortfallAge.textContent =
          `${simulation.firstShortfallAge} 歲`;
      }


      if (
        gapDescription
      ) {

        gapDescription.textContent =
          `這不是退休開始時需要一次過準備的金額，而是逐年模擬後，由 ${simulation.firstShortfallAge} 歲開始至預計壽命期間仍未能支付的累積金額。`;
      }


      if (gapCard) {

        gapCard.style.background =
          "#7f1020";
      }


      if (status) {

        status.textContent =
          `${simulation.firstShortfallAge}歲開始資金不足`;
      }

    } else {

      if (gapLabel) {

        gapLabel.textContent =
          "退休資金缺口（退休期累積）";
      }


      if (gap) {

        gap.textContent =
          "HK$ 0";
      }


      if (
        shortfallAge
      ) {

        shortfallAge.textContent =
          "沒有";
      }


      if (
        gapDescription
      ) {

        gapDescription.textContent =
          `按目前假設，退休資產可支持至預計壽命 ${simulation.lifeExpectancy} 歲。`;
      }


      if (gapCard) {

        gapCard.style.background =
          "#122f57";
      }


      if (status) {

        status.textContent =
          `可支持至${simulation.lifeExpectancy}歲`;
      }

    }


    if (chart) {

      chart.innerHTML =
        createSustainabilityChart(
          simulation
        );
    }


    if (
      baselineResult
    ) {

      baselineResult.textContent =
        describeSimulationResult(
          baselineSimulation
        );
    }


    if (
      activeResult
    ) {

      activeResult.textContent =
        describeSimulationResult(
          simulation
        );
    }


    if (
      activeLabel
    ) {

      const labels = {
        conservative:
          "較穩健退休後回報",
        current:
          "沿用目前回報",
        custom:
          "自行設定退休後回報"
      };


      const modeLabels = {
        custom:
          "自訂次序",
        defensive:
          "流動性優先",
        harvest:
          "資產整理優先"
      };


      activeLabel.textContent =
        (
          labels[
            retirementScenario
          ] ||
          "目前情境"
        ) +
        " · " +
        (
          modeLabels[
            withdrawalMode
          ] ||
          "自訂次序"
        );
    }


    if (
      usageTable
    ) {

      usageTable.innerHTML =
        createAssetUsageTable(
          simulation
        );
    }


    if (
      reconciliation
    ) {

      const difference =
        simulation
          .initialAssets +
        simulation
          .totalGrowth +
        simulation
          .totalIncomeUsed -
        data.expense
          .totalExpense;


      if (
        difference >= 0
      ) {

        reconciliation.innerHTML =
          `<strong>${simulation.retirementAge}歲起始資產</strong> ${money(simulation.initialAssets)}
           ＋ <strong>退休期間資產增值</strong> ${money(simulation.totalGrowth)}
           ＋ <strong>實際用作生活費的固定收入</strong> ${money(simulation.totalIncomeUsed)}
           － <strong>退休總支出</strong> ${money(data.expense.totalExpense)}
           ＝ 預計仍有 <strong>${money(simulation.endingAssets)}</strong> 資產。`;

      } else {

        reconciliation.innerHTML =
          `<strong>${simulation.retirementAge}歲起始資產</strong> ${money(simulation.initialAssets)}
           ＋ <strong>退休期間資產增值</strong> ${money(simulation.totalGrowth)}
           ＋ <strong>實際用作生活費的固定收入</strong> ${money(simulation.totalIncomeUsed)}
           仍不足以支付 <strong>退休總支出 ${money(data.expense.totalExpense)}</strong>，
           因此退休期累積未能支付金額為 <strong>${money(simulation.fundingGap)}</strong>。`;
      }

    }

  };


/* =========================================
   Scenario Buttons
========================================= */

document
  .querySelectorAll(
    "[data-retirement-scenario]"
  )
  .forEach(
    button => {

      button.addEventListener(
        "click",
        () => {

          const nextScenario =
            button.dataset
              .retirementScenario;


          /*
            由非 custom 轉入 custom：
            先保留當前畫面回報率，
            再開放輸入。
          */

          if (
            nextScenario ===
              "custom" &&
            retirementScenario !==
              "custom"
          ) {

            const currentRates =
              getRetirementReturnRates();


            const map = {
              retirementReturnMpf:
                currentRates.mpf,
              retirementReturnStock:
                currentRates.stock,
              retirementReturnFund:
                currentRates.fund,
              retirementReturnFixed:
                currentRates.fixed,
              retirementReturnInsurance:
                currentRates.insurance,
              retirementReturnCash:
                currentRates.cash
            };


            Object.entries(
              map
            ).forEach(
              (
                [
                  id,
                  value
                ]
              ) => {

                const el =
                  document.getElementById(
                    id
                  );


                if (el) {

                  el.value =
                    (
                      value *
                      100
                    )
                      .toFixed(1);
                }

              }
            );

          }


          retirementScenario =
            nextScenario;


          updateGapResult();

        }
      );

    }
  );



/* =========================================
   提款策略模式按鈕
========================================= */

document
  .querySelectorAll(
    "[data-withdrawal-mode]"
  )
  .forEach(
    button => {

      button.addEventListener(
        "click",
        () => {

          withdrawalMode =
            button.dataset
              .withdrawalMode ||
            "custom";


          syncWithdrawalModeUI();

          renderWithdrawalOrder();

          updateGapResult();

        }
      );

    }
  );


/* =========================================
   自訂退休後回報：即時更新
========================================= */

[
  "retirementReturnMpf",
  "retirementReturnStock",
  "retirementReturnFund",
  "retirementReturnFixed",
  "retirementReturnInsurance",
  "retirementReturnCash"
].forEach(
  id => {

    const el =
      document.getElementById(
        id
      );


    if (!el) {

      return;
    }


    el.addEventListener(
      "input",
      () => {

        if (
          retirementScenario ===
          "custom"
        ) {

          updateGapResult();
        }

      }
    );


    el.addEventListener(
      "change",
      () => {

        if (
          retirementScenario ===
          "custom"
        ) {

          updateGapResult();
        }

      }
    );

  }
);


/* =========================================
   提款次序按鈕：即時更新
========================================= */

const withdrawalOrderContainer =
  document.getElementById(
    "withdrawalOrderList"
  );


if (
  withdrawalOrderContainer
) {

  withdrawalOrderContainer
    .addEventListener(
      "click",
      event => {

        const button =
          event.target.closest(
            "button[data-order-direction]"
          );


        if (!button) {

          return;
        }


        if (
          withdrawalMode !==
          "custom"
        ) {

          return;
        }


        const index =
          Number(
            button.dataset.orderIndex
          );


        const direction =
          button.dataset
            .orderDirection;


        const targetIndex =
          direction === "up"
            ? index - 1
            : index + 1;


        if (
          targetIndex < 0 ||
          targetIndex >=
            withdrawalOrder.length
        ) {

          return;
        }


        [
          withdrawalOrder[
            index
          ],
          withdrawalOrder[
            targetIndex
          ]
        ] = [
          withdrawalOrder[
            targetIndex
          ],
          withdrawalOrder[
            index
          ]
        ];


        renderWithdrawalOrder();


        updateGapResult();

      }
    );

}



/* =========================================
   STEP 7
   填補退休缺口 / Solution Dashboard
========================================= */

let lumpSumEntryCount = 1;
let savingPlanCount = 1;
let investmentTopUpEnabled = false;
let oneOffInvestmentEntryCount = 1;


/* =========================================
   通用：按年供款的退休時未來價值

   contributionYear:
   第幾年年末作出供款，1 = 第1年年末
========================================= */

function futureValueAtRetirement(
  amount,
  annualRate,
  contributionYear,
  yearsToRetire
) {

  const yearsGrowing =
    Math.max(
      yearsToRetire -
      contributionYear,
      0
    );


  return (
    amount *
    Math.pow(
      1 + annualRate,
      yearsGrowing
    )
  );
}


/* =========================================
   通用：連續每年供款
========================================= */

function futureValueOfAnnualContributions(
  annualAmount,
  annualRate,
  startYear,
  numberOfYears,
  yearsToRetire
) {

  let total = 0;


  for (
    let i = 1;
    i <= numberOfYears;
    i++
  ) {

    const contributionYear =
      startYear +
      i;


    if (
      contributionYear >
      yearsToRetire
    ) {

      break;
    }


    total +=
      futureValueAtRetirement(
        annualAmount,
        annualRate,
        contributionYear,
        yearsToRetire
      );
  }


  return total;
}


/* =========================================
   第7步 Target Gap
========================================= */

function getStep7TargetGap() {

  const data =
    calculateGap();


  return Math.max(
    data.gap || 0,
    0
  );
}


/* =========================================
   靈活整筆投入方案 UI
========================================= */

function renderLumpSumEntries() {

  const container =
    document.getElementById(
      "lumpSumEntries"
    );


  if (!container) {

    return;
  }


  const {
    yearsToRetire
  } = getBasicData();


  let html = "";


  for (
    let i = 1;
    i <= lumpSumEntryCount;
    i++
  ) {

    const existingYear =
      document.getElementById(
        `lumpSumYear${i}`
      )?.value;


    const existingAmount =
      document.getElementById(
        `lumpSumAmount${i}`
      )?.value;


    const defaultYear =
      i === 1
        ? 0
        : Math.min(
            i - 1,
            yearsToRetire
          );


    html += `

      <div
        style="
          padding:9px;
          border:1px solid #eadfcd;
          border-radius:11px;
          background:#ffffff;
        "
      >

        <div
          style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:8px;
            margin-bottom:6px;
          "
        >

          <strong
            style="
              color:#122f57;
              font-size:12px;
            "
          >
            第 ${i} 筆投入
          </strong>

          <div
            style="
              display:flex;
              align-items:center;
              gap:6px;
            "
          >

            <span
              style="
                color:#687386;
                font-size:9px;
              "
            >
              0 = 現在
            </span>

            ${
              i > 1
                ? `
                  <button
                    type="button"
                    data-remove-lump-index="${i}"
                    style="
                      border:1px solid #d7a922;
                      border-radius:8px;
                      background:#7f1020;
                      color:#ffffff;
                      font-size:9px;
                      font-weight:800;
                      padding:4px 7px;
                      cursor:pointer;
                      white-space:nowrap;
                    "
                  >
                    － 移除此筆
                  </button>
                `
                : ""
            }

          </div>

        </div>


        <div
          style="
            display:grid;
            grid-template-columns:.8fr 1.2fr;
            gap:7px;
          "
        >

          <div>

            <label
              for="lumpSumYear${i}"
              style="
                display:block;
                color:#687386;
                font-size:9px;
                margin-bottom:4px;
              "
            >
              第幾年投入
            </label>

            <input
              type="number"
              id="lumpSumYear${i}"
              min="0"
              max="${yearsToRetire}"
              value="${
                existingYear !== undefined
                  ? existingYear
                  : defaultYear
              }"
              style="
                width:100%;
                padding:8px;
              "
            >

          </div>


          <div>

            <label
              for="lumpSumAmount${i}"
              style="
                display:block;
                color:#687386;
                font-size:9px;
                margin-bottom:4px;
              "
            >
              投入金額（HK$）
            </label>

            <input
              type="number"
              id="lumpSumAmount${i}"
              min="0"
              value="${
                existingAmount !== undefined
                  ? existingAmount
                  : 0
              }"
              style="
                width:100%;
                padding:8px;
              "
            >

          </div>

        </div>

      </div>

    `;
  }


  container.innerHTML =
    html;


  container
    .querySelectorAll("input")
    .forEach(
      input => {

        input.addEventListener(
          "input",
          updateStep7Results
        );


        input.addEventListener(
          "change",
          updateStep7Results
        );

      }
    );


  container
    .querySelectorAll(
      "[data-remove-lump-index]"
    )
    .forEach(
      button => {

        button.addEventListener(
          "click",
          () => {

            const removeIndex =
              Number(
                button.dataset
                  .removeLumpIndex
              );


            if (
              removeIndex <= 1 ||
              removeIndex >
                lumpSumEntryCount
            ) {

              return;
            }


            for (
              let i = removeIndex;
              i < lumpSumEntryCount;
              i++
            ) {

              const nextYear =
                document.getElementById(
                  `lumpSumYear${i + 1}`
                )?.value ?? 0;


              const nextAmount =
                document.getElementById(
                  `lumpSumAmount${i + 1}`
                )?.value ?? 0;


              const currentYear =
                document.getElementById(
                  `lumpSumYear${i}`
                );


              const currentAmount =
                document.getElementById(
                  `lumpSumAmount${i}`
                );


              if (currentYear) {

                currentYear.value =
                  nextYear;
              }


              if (currentAmount) {

                currentAmount.value =
                  nextAmount;
              }

            }


            lumpSumEntryCount--;


            renderLumpSumEntries();

            updateStep7Results();
          }
        );

      }
    );


  const addBtn =
    document.getElementById(
      "addLumpSumBtn"
    );


  if (addBtn) {

    addBtn.disabled =
      lumpSumEntryCount >= 5;


    addBtn.style.opacity =
      lumpSumEntryCount >= 5
        ? ".45"
        : "1";


    addBtn.textContent =
      lumpSumEntryCount >= 5
        ? "已達最多5筆投入"
        : "＋ 新增下一筆投入";
  }
}


/* =========================================
   五年儲蓄計劃 UI
========================================= */

function getMaxSavingPlanCount() {

  const {
    yearsToRetire
  } = getBasicData();


  if (
    yearsToRetire >= 15
  ) {

    return 3;
  }


  if (
    yearsToRetire >= 10
  ) {

    return 2;
  }


  if (
    yearsToRetire >= 5
  ) {

    return 1;
  }


  return 0;
}


function renderSavingPlanEntries() {

  const container =
    document.getElementById(
      "savingPlanEntries"
    );


  if (!container) {

    return;
  }


  const maxCount =
    getMaxSavingPlanCount();


  savingPlanCount =
    Math.max(
      1,
      Math.min(
        savingPlanCount,
        Math.max(
          maxCount,
          1
        )
      )
    );


  if (
    maxCount === 0
  ) {

    container.innerHTML = `

      <div
        style="
          padding:11px;
          border:1px solid #eadfcd;
          border-radius:11px;
          background:#fff8f7;
          color:#7f1020;
          font-size:11px;
          line-height:1.55;
        "
      >
        距離退休不足5年，未能完成一個完整5年儲蓄階段。
      </div>

    `;

  } else {

    let html = "";


    for (
      let i = 1;
      i <= savingPlanCount;
      i++
    ) {

      const existingAmount =
        document.getElementById(
          `savingPlan${i}`
        )?.value;


      const startYear =
        (i - 1) *
        5 +
        1;


      const endYear =
        i *
        5;


      html += `

        <div
          style="
            padding:9px;
            border:1px solid #eadfcd;
            border-radius:11px;
            background:#ffffff;
          "
        >

          <div
            style="
              display:flex;
              justify-content:space-between;
              align-items:center;
              gap:8px;
              margin-bottom:6px;
            "
          >

            <strong
              style="
                color:#122f57;
                font-size:12px;
              "
            >
              第 ${i} 個5年方案
            </strong>

            <div
              style="
                display:flex;
                align-items:center;
                gap:6px;
              "
            >

              <span
                style="
                  color:#687386;
                  font-size:9px;
                "
              >
                第${startYear}–${endYear}年
              </span>

              ${
                i === savingPlanCount &&
                i > 1
                  ? `
                    <button
                      type="button"
                      data-remove-saving-plan="${i}"
                      style="
                        border:1px solid #d7a922;
                        border-radius:8px;
                        background:#7f1020;
                        color:#ffffff;
                        font-size:9px;
                        font-weight:800;
                        padding:4px 7px;
                        cursor:pointer;
                        white-space:nowrap;
                      "
                    >
                      － 移除此段
                    </button>
                  `
                  : ""
              }

            </div>

          </div>


          <label
            for="savingPlan${i}"
            style="
              display:block;
              color:#687386;
              font-size:9px;
              margin-bottom:4px;
            "
          >
            每年供款（HK$）
          </label>

          <input
            type="number"
            id="savingPlan${i}"
            min="0"
            value="${
              existingAmount !== undefined
                ? existingAmount
                : 0
            }"
            style="
              width:100%;
              padding:8px;
            "
          >

        </div>

      `;
    }


    container.innerHTML =
      html;


    container
      .querySelectorAll("input")
      .forEach(
        input => {

          input.addEventListener(
            "input",
            updateStep7Results
          );


          input.addEventListener(
            "change",
            updateStep7Results
          );

        }
      );
  }


  container
    .querySelectorAll(
      "[data-remove-saving-plan]"
    )
    .forEach(
      button => {

        button.addEventListener(
          "click",
          () => {

            if (
              savingPlanCount <= 1
            ) {

              return;
            }


            savingPlanCount--;


            renderSavingPlanEntries();

            updateStep7Results();
          }
        );

      }
    );


  const addBtn =
    document.getElementById(
      "addSavingPlanBtn"
    );


  if (addBtn) {

    const canAdd =
      maxCount > 0 &&
      savingPlanCount <
        maxCount;


    addBtn.disabled =
      !canAdd;


    addBtn.style.opacity =
      canAdd
        ? "1"
        : ".45";


    if (
      maxCount === 0
    ) {

      addBtn.textContent =
        "距離退休不足5年";

    } else if (
      savingPlanCount >=
      maxCount
    ) {

      addBtn.textContent =
        maxCount >= 3
          ? "已達最多3個5年方案"
          : "退休前未有足夠時間再加下一段";

    } else {

      addBtn.textContent =
        "＋ 增加下一個5年方案";
    }
  }


  const note =
    document.getElementById(
      "savingPlanAvailabilityNote"
    );


  if (note) {

    if (
      maxCount === 0
    ) {

      note.textContent =
        "可考慮使用靈活整筆投入方案。";

    } else {

      note.textContent =
        `按目前距離退休年期，可完整安排最多 ${maxCount} 個5年接力階段。`;
    }
  }
}


/* =========================================
   一次性投資方案 UI
========================================= */

function renderOneOffInvestmentEntries() {

  const container =
    document.getElementById(
      "oneOffInvestmentEntries"
    );

  if (!container) {
    return;
  }

  const {
    yearsToRetire
  } = getBasicData();

  let html = "";

  for (
    let i = 1;
    i <= oneOffInvestmentEntryCount;
    i++
  ) {

    const existingYear =
      document.getElementById(
        `oneOffInvestmentYear${i}`
      )?.value;

    const existingAmount =
      document.getElementById(
        `oneOffInvestmentAmount${i}`
      )?.value;

    const defaultYear =
      i === 1
        ? 0
        : Math.min(
            i - 1,
            yearsToRetire
          );

    html += `
      <div style="padding:8px;border:1px solid #eadfcd;border-radius:10px;background:#ffffff;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:7px;margin-bottom:5px;">
          <strong style="color:#122f57;font-size:10px;">第 ${i} 筆一次性投資</strong>
          ${
            i > 1
              ? `<button type="button" data-remove-one-off-index="${i}" style="border:1px solid #d7a922;border-radius:7px;background:#7f1020;color:#ffffff;font-size:8px;font-weight:800;padding:3px 6px;cursor:pointer;">－ 移除</button>`
              : `<span style="color:#687386;font-size:8px;">0 = 現在</span>`
          }
        </div>
        <div style="display:grid;grid-template-columns:.8fr 1.2fr;gap:6px;">
          <div>
            <label for="oneOffInvestmentYear${i}" style="display:block;color:#687386;font-size:8px;margin-bottom:3px;">第幾年投入</label>
            <input type="number" id="oneOffInvestmentYear${i}" min="0" max="${yearsToRetire}" value="${existingYear !== undefined ? existingYear : defaultYear}" style="width:100%;padding:7px;">
          </div>
          <div>
            <label for="oneOffInvestmentAmount${i}" style="display:block;color:#687386;font-size:8px;margin-bottom:3px;">投入金額（HK$）</label>
            <input type="number" id="oneOffInvestmentAmount${i}" min="0" value="${existingAmount !== undefined ? existingAmount : 0}" style="width:100%;padding:7px;">
          </div>
        </div>
      </div>
    `;
  }

  container.innerHTML = html;

  container
    .querySelectorAll("input")
    .forEach(
      input => {
        input.addEventListener(
          "input",
          updateStep7Results
        );
        input.addEventListener(
          "change",
          updateStep7Results
        );
      }
    );

  container
    .querySelectorAll(
      "[data-remove-one-off-index]"
    )
    .forEach(
      button => {
        button.addEventListener(
          "click",
          () => {

            const removeIndex =
              Number(
                button.dataset
                  .removeOneOffIndex
              );

            if (
              removeIndex <= 1 ||
              removeIndex > oneOffInvestmentEntryCount
            ) {
              return;
            }

            for (
              let i = removeIndex;
              i < oneOffInvestmentEntryCount;
              i++
            ) {

              const nextYear =
                document.getElementById(
                  `oneOffInvestmentYear${i + 1}`
                )?.value ?? 0;

              const nextAmount =
                document.getElementById(
                  `oneOffInvestmentAmount${i + 1}`
                )?.value ?? 0;

              const currentYear =
                document.getElementById(
                  `oneOffInvestmentYear${i}`
                );

              const currentAmount =
                document.getElementById(
                  `oneOffInvestmentAmount${i}`
                );

              if (currentYear) {
                currentYear.value = nextYear;
              }

              if (currentAmount) {
                currentAmount.value = nextAmount;
              }
            }

            oneOffInvestmentEntryCount--;

            renderOneOffInvestmentEntries();
            updateStep7Results();
          }
        );
      }
    );

  const addBtn =
    document.getElementById(
      "addOneOffInvestmentBtn"
    );

  if (addBtn) {
    addBtn.disabled =
      oneOffInvestmentEntryCount >= 5;
    addBtn.style.opacity =
      oneOffInvestmentEntryCount >= 5
        ? ".45"
        : "1";
    addBtn.textContent =
      oneOffInvestmentEntryCount >= 5
        ? "已達最多5筆一次性投資"
        : "＋ 新增下一筆投資";
  }
}


/* =========================================
   十年投資計劃 UI
========================================= */

function syncInvestmentPlanUI() {

  const {
    yearsToRetire
  } = getBasicData();


  const mainInput =
    document.getElementById(
      "investmentContribution"
    );


  const returnInput =
    document.getElementById(
      "futureInvestmentReturn"
    );


  const addBtn =
    document.getElementById(
      "addInvestmentTopUpBtn"
    );


  const wrap =
    document.getElementById(
      "investmentTopUpWrap"
    );


  const note =
    document.getElementById(
      "investmentAvailabilityNote"
    );


  const canRunFirst =
    yearsToRetire >= 10;


  const canRunSecond =
    yearsToRetire >= 20;


  if (mainInput) {

    mainInput.disabled =
      !canRunFirst;
  }


  if (returnInput) {

    returnInput.disabled =
      !canRunFirst;
  }


  if (
    !canRunSecond
  ) {

    investmentTopUpEnabled =
      false;
  }


  if (wrap) {

    wrap.hidden =
      !investmentTopUpEnabled;
  }


  if (addBtn) {

    addBtn.disabled =
      !canRunSecond;


    addBtn.style.opacity =
      canRunSecond
        ? "1"
        : ".45";


    if (
      !canRunFirst
    ) {

      addBtn.textContent =
        "距離退休不足10年";

      addBtn.style.background =
        "#9aa8b8";

    } else if (
      !canRunSecond
    ) {

      addBtn.textContent =
        "退休前未有足夠時間加入第2個10年";

      addBtn.style.background =
        "#9aa8b8";

    } else if (
      investmentTopUpEnabled
    ) {

      addBtn.textContent =
        "－ 移除第2個10年 追加投資";

      addBtn.style.background =
        "#7f1020";

    } else {

      addBtn.textContent =
        "＋ 加入第2個10年 追加投資";

      addBtn.style.background =
        "#122f57";
    }


    addBtn.style.color =
      "#ffffff";
  }


  if (note) {

    if (
      !canRunFirst
    ) {

      note.textContent =
        "距離退休不足10年，未能完成一個完整10年投資階段。";

    } else if (
      !canRunSecond
    ) {

      note.textContent =
        "可完成第一個10年階段；退休前時間不足以再完成第二個10年 追加投資。";

    } else {

      note.textContent =
        "可先完成第一個10年，再按需要加入第二個10年 追加投資。";
    }
  }
}


/* =========================================
   第7步 計算
========================================= */

function calculateStep7Solutions() {

  const {
    yearsToRetire
  } = getBasicData();

  const targetGap =
    getStep7TargetGap();

  /* 靈活整筆投入 */
  const lumpRate =
    percentage("lumpSumReturn");

  let lumpFuture = 0;

  for (
    let i = 1;
    i <= lumpSumEntryCount;
    i++
  ) {
    const year =
      Math.max(
        0,
        Math.min(
          number(`lumpSumYear${i}`),
          yearsToRetire
        )
      );

    const amount =
      number(`lumpSumAmount${i}`);

    const lumpGrowthYears =
      Math.max(
        yearsToRetire -
        year -
        4,
        0
      );

    lumpFuture +=
      amount *
      Math.pow(
        1 + lumpRate,
        lumpGrowthYears
      );
  }

  /* 五年儲蓄 */
  const savingRate =
    percentage("savingPlanReturn");

  const maxSavingCount =
    getMaxSavingPlanCount();

  let savingFuture = 0;

  if (maxSavingCount > 0) {
    for (
      let i = 1;
      i <= Math.min(
        savingPlanCount,
        maxSavingCount
      );
      i++
    ) {
      const annualAmount =
        number(`savingPlan${i}`);

      const startYear =
        (i - 1) * 5;

      const savingPrincipal =
        annualAmount * 5;

      const savingGrowthYears =
        Math.max(
          yearsToRetire -
          startYear -
          7,
          0
        );

      savingFuture +=
        savingPrincipal *
        Math.pow(
          1 + savingRate,
          savingGrowthYears
        );
    }
  }

  /* 一次性投資方案：由實際投入年份開始增值，沒有回本等待期 */
  const oneOffInvestmentRate =
    percentage(
      "oneOffInvestmentReturn"
    );

  let oneOffInvestmentFuture = 0;

  for (
    let i = 1;
    i <= oneOffInvestmentEntryCount;
    i++
  ) {
    const year =
      Math.max(
        0,
        Math.min(
          number(
            `oneOffInvestmentYear${i}`
          ),
          yearsToRetire
        )
      );

    const amount =
      number(
        `oneOffInvestmentAmount${i}`
      );

    const growthYears =
      Math.max(
        yearsToRetire - year,
        0
      );

    oneOffInvestmentFuture +=
      amount *
      Math.pow(
        1 + oneOffInvestmentRate,
        growthYears
      );
  }

  /* 原有十年投資計劃 */
  const investmentRate =
    percentage(
      "futureInvestmentReturn"
    );

  let tenYearInvestmentFuture = 0;

  if (yearsToRetire >= 10) {
    tenYearInvestmentFuture +=
      futureValueOfAnnualContributions(
        number(
          "investmentContribution"
        ),
        investmentRate,
        0,
        10,
        yearsToRetire
      );
  }

  if (
    investmentTopUpEnabled &&
    yearsToRetire >= 20
  ) {
    tenYearInvestmentFuture +=
      futureValueOfAnnualContributions(
        number(
          "investmentTopUp"
        ),
        investmentRate,
        10,
        10,
        yearsToRetire
      );
  }

  const investmentFuture =
    oneOffInvestmentFuture +
    tenYearInvestmentFuture;

  const totalFuture =
    lumpFuture +
    savingFuture +
    investmentFuture;

  const coverage =
    targetGap > 0
      ? (
          totalFuture /
          targetGap
        ) * 100
      : 100;

  const remainingGap =
    Math.max(
      targetGap -
      totalFuture,
      0
    );

  const surplus =
    Math.max(
      totalFuture -
      targetGap,
      0
    );

  return {
    targetGap,
    yearsToRetire,
    lumpFuture,
    savingFuture,
    oneOffInvestmentFuture,
    tenYearInvestmentFuture,
    investmentFuture,
    totalFuture,
    coverage,
    remainingGap,
    surplus
  };
}


/* =========================================
   第7步 Live Results
========================================= */

function updateStep7Results() {

  /*
    只更新計算結果，不重新建立輸入框。
    這樣在 iPad / 電腦輸入連續數字時，
    focus 不會因 DOM 重建而消失。
  */

  syncInvestmentPlanUI();


  const data =
    calculateStep7Solutions();


  const setText =
    (
      id,
      value
    ) => {

      const el =
        document.getElementById(id);


      if (el) {

        el.textContent =
          value;
      }
    };


  setText(
    "step7TargetGap",
    money(
      data.targetGap
    )
  );


  setText(
    "step7SummaryGap",
    money(
      data.targetGap
    )
  );


  setText(
    "step7YearsToRetire",
    `${data.yearsToRetire} 年`
  );


  setText(
    "lumpSumFutureValue",
    money(
      data.lumpFuture
    )
  );


  setText(
    "savingPlanFutureValue",
    money(
      data.savingFuture
    )
  );


  setText(
    "investmentFutureValue",
    money(
      data.investmentFuture
    )
  );


  setText(
    "oneOffInvestmentFutureValue",
    money(
      data.oneOffInvestmentFuture
    )
  );

  const fourPercentPreview =
    document.getElementById(
      "oneOffFourPercentPreview"
    );

  const useFourPercent =
    getOneOffWithdrawalMode() ===
      "fourPercent" &&
    data.oneOffInvestmentFuture > 0;

  if (fourPercentPreview) {
    fourPercentPreview.hidden =
      !useFourPercent;

    if (useFourPercent) {
      const projection =
        calculateOneOffFourPercentProjection(
          data.oneOffInvestmentFuture,
          percentage(
            "oneOffInvestmentReturn"
          )
        );

      fourPercentPreview.textContent =
        `4%參考：每年 ${money(projection.annualWithdrawal)} ｜ 每月約 ${money(projection.monthlyWithdrawal)} ｜ 預計壽命時尚餘 ${money(projection.endingAssets)}`;
    }
  }


  setText(
    "step7TotalFutureValue",
    money(
      data.totalFuture
    )
  );


  const displayCoverage =
    Math.max(
      data.coverage,
      0
    );


  const coverageText =
    `${displayCoverage.toFixed(0)}%`;


  setText(
    "step7HeroCoverage",
    coverageText
  );


  setText(
    "step7CoverageRate",
    coverageText
  );


  const individualCoverage =
    (
      value
    ) =>
      data.targetGap > 0
        ? Math.min(
            (
              value /
              data.targetGap
            ) *
            100,
            999
          )
        : 100;


  setText(
    "lumpSumCoverage",
    `覆蓋缺口 ${individualCoverage(data.lumpFuture).toFixed(0)}%`
  );


  setText(
    "savingPlanCoverage",
    `覆蓋缺口 ${individualCoverage(data.savingFuture).toFixed(0)}%`
  );


  setText(
    "investmentCoverage",
    `覆蓋缺口 ${individualCoverage(data.investmentFuture).toFixed(0)}%`
  );


  const balanceLabel =
    document.getElementById(
      "step7BalanceLabel"
    );


  const resultMessage =
    document.getElementById(
      "step7ResultMessage"
    );


  const combined =
    document.getElementById(
      "step7CombinedResult"
    );


  if (
    data.targetGap <= 0
  ) {

    if (balanceLabel) {

      balanceLabel.textContent =
        "目前沒有退休資金缺口";
    }


    setText(
      "step7RemainingGap",
      "HK$ 0"
    );


    if (resultMessage) {

      resultMessage.textContent =
        "按第6步目前假設，退休資產已可支持至預計壽命；本頁方案可作額外退休儲備參考。";
    }


    if (combined) {

      combined.style.background =
        "#122f57";
    }

  } else if (
    data.remainingGap > 0
  ) {

    if (balanceLabel) {

      balanceLabel.textContent =
        "尚餘缺口";
    }


    setText(
      "step7RemainingGap",
      money(
        data.remainingGap
      )
    );


    if (resultMessage) {

      resultMessage.textContent =
        `按目前輸入，方案預計可填補約 ${Math.min(data.coverage,999).toFixed(0)}% 的退休資金缺口，仍可按需要調整投入金額或回報假設。`;
    }


    if (combined) {

      combined.style.background =
        "#7f1020";
    }

  } else {

    if (balanceLabel) {

      balanceLabel.textContent =
        "預計退休盈餘 / 傳承";
    }


    setText(
      "step7RemainingGap",
      money(
        data.surplus
      )
    );


    if (resultMessage) {

      resultMessage.textContent =
        "按目前假設，建議方案的退休時預計價值已可覆蓋退休資金缺口；顯示的盈餘／傳承為規劃情境下的參考差額。";
    }


    if (combined) {

      combined.style.background =
        "#122f57";
    }
  }


  const bar =
    document.getElementById(
      "step7CoverageBar"
    );


  if (bar) {

    bar.style.width =
      `${Math.min(
        Math.max(
          data.coverage,
          0
        ),
        100
      )}%`;
  }


  const hero =
    document.getElementById(
      "step7GapHero"
    );


  if (hero) {

    hero.style.background =
      data.targetGap > 0
        ? "#7f1020"
        : "#122f57";
  }
}


/* =========================================
   第7步 Button Events
========================================= */

const addLumpSumBtn =
  document.getElementById(
    "addLumpSumBtn"
  );


if (addLumpSumBtn) {

  addLumpSumBtn.addEventListener(
    "click",
    () => {

      if (
        lumpSumEntryCount < 5
      ) {

        lumpSumEntryCount++;

        renderLumpSumEntries();

        updateStep7Results();
      }

    }
  );
}


const addOneOffInvestmentBtn =
  document.getElementById(
    "addOneOffInvestmentBtn"
  );


if (addOneOffInvestmentBtn) {
  addOneOffInvestmentBtn.addEventListener(
    "click",
    () => {
      if (
        oneOffInvestmentEntryCount < 5
      ) {
        oneOffInvestmentEntryCount++;
        renderOneOffInvestmentEntries();
        updateStep7Results();
      }
    }
  );
}


const addSavingPlanBtn =
  document.getElementById(
    "addSavingPlanBtn"
  );


if (addSavingPlanBtn) {

  addSavingPlanBtn.addEventListener(
    "click",
    () => {

      const maxCount =
        getMaxSavingPlanCount();


      if (
        savingPlanCount <
        maxCount
      ) {

        savingPlanCount++;

        renderSavingPlanEntries();

        updateStep7Results();
      }

    }
  );
}


const addInvestmentTopUpBtn =
  document.getElementById(
    "addInvestmentTopUpBtn"
  );


if (
  addInvestmentTopUpBtn
) {

  addInvestmentTopUpBtn
    .addEventListener(
      "click",
      () => {

        const {
          yearsToRetire
        } = getBasicData();


        if (
          yearsToRetire < 20
        ) {

          return;
        }


        if (
          investmentTopUpEnabled
        ) {

          investmentTopUpEnabled =
            false;


          const topUpInput =
            document.getElementById(
              "investmentTopUp"
            );


          if (topUpInput) {

            topUpInput.value =
              0;
          }

        } else {

          investmentTopUpEnabled =
            true;
        }


        syncInvestmentPlanUI();

        updateStep7Results();

      }
    );
}


[
  "lumpSumReturn",
  "savingPlanReturn",
  "oneOffInvestmentReturn",
  "investmentContribution",
  "futureInvestmentReturn",
  "investmentTopUp"
].forEach(
  id => {

    const el =
      document.getElementById(id);


    if (!el) {

      return;
    }


    el.addEventListener(
      "input",
      updateStep7Results
    );


    el.addEventListener(
      "change",
      updateStep7Results
    );

  }
);


document
  .querySelectorAll(
    'input[name="oneOffWithdrawalMode"]'
  )
  .forEach(
    input => {
      input.addEventListener(
        "change",
        updateStep7Results
      );
    }
  );


const resetStep7Btn =
  document.getElementById(
    "resetStep7Btn"
  );


if (resetStep7Btn) {

  resetStep7Btn.addEventListener(
    "click",
    () => {

      lumpSumEntryCount = 1;

      savingPlanCount = 1;

      investmentTopUpEnabled =
        false;

      oneOffInvestmentEntryCount =
        1;


      const defaults = {
        lumpSumReturn: 4,
        savingPlanReturn: 4,
        oneOffInvestmentReturn: 6,
        investmentContribution: 0,
        futureInvestmentReturn: 6,
        investmentTopUp: 0
      };


      Object.entries(
        defaults
      ).forEach(
        (
          [
            id,
            value
          ]
        ) => {

          const el =
            document.getElementById(id);


          if (el) {

            el.value =
              value;
          }

        }
      );


      renderLumpSumEntries();

      renderSavingPlanEntries();

      renderOneOffInvestmentEntries();

      const normalWithdrawal =
        document.querySelector(
          'input[name="oneOffWithdrawalMode"][value="normal"]'
        );

      if (normalWithdrawal) {
        normalWithdrawal.checked = true;
      }

      syncInvestmentPlanUI();


      const firstLumpYear =
        document.getElementById(
          "lumpSumYear1"
        );


      const firstLumpAmount =
        document.getElementById(
          "lumpSumAmount1"
        );


      const firstSaving =
        document.getElementById(
          "savingPlan1"
        );


      const firstOneOffYear =
        document.getElementById(
          "oneOffInvestmentYear1"
        );


      const firstOneOffAmount =
        document.getElementById(
          "oneOffInvestmentAmount1"
        );


      if (firstLumpYear) {

        firstLumpYear.value =
          0;
      }


      if (firstLumpAmount) {

        firstLumpAmount.value =
          0;
      }


      if (firstSaving) {

        firstSaving.value =
          0;
      }


      if (firstOneOffYear) {
        firstOneOffYear.value = 0;
      }


      if (firstOneOffAmount) {
        firstOneOffAmount.value = 0;
      }


      updateStep7Results();

    }
  );
}



/* =========================================
   第8步 分享 / 列印
========================================= */

const printStep8Btn =
  document.getElementById(
    "printStep8Btn"
  );


if (printStep8Btn) {

  printStep8Btn.addEventListener(
    "click",
    () => {

      updateActionPlan();

      document.body
        .classList.add(
          "print-step8-only"
        );


      window.print();


      setTimeout(
        () => {

          document.body
            .classList.remove(
              "print-step8-only"
            );

        },
        300
      );

    }
  );
}


const shareWhatsAppBtn =
  document.getElementById(
    "shareWhatsAppBtn"
  );


if (shareWhatsAppBtn) {

  shareWhatsAppBtn.addEventListener(
    "click",
    () => {

      updateActionPlan();


      const text =
        getStep8ShareText();


      const url =
        "https://wa.me/?text=" +
        encodeURIComponent(
          text
        );


      window.open(
        url,
        "_blank"
      );

    }
  );
}


const shareEmailBtn =
  document.getElementById(
    "shareEmailBtn"
  );


if (shareEmailBtn) {

  shareEmailBtn.addEventListener(
    "click",
    () => {

      updateActionPlan();


      const clientInfo =
        getClientInfo();


      const subject =
        clientInfo.clientName !== "—"
          ? `TERRA 退休解決方案 - ${clientInfo.clientName}`
          : "TERRA 退休解決方案";


      const body =
        getStep8ShareText();


      window.location.href =
        "mailto:?subject=" +
        encodeURIComponent(
          subject
        ) +
        "&body=" +
        encodeURIComponent(
          body
        );

    }
  );
}


/* =========================================
   初始 第7步 UI
========================================= */

renderLumpSumEntries();

renderSavingPlanEntries();

renderOneOffInvestmentEntries();

syncInvestmentPlanUI();



/* =========================================
   Legacy Cashflow Table
   保留舊功能，現時 第9步 已改為時間價值分析。
========================================= */

createCashflowTable =
  function() {

    const container =
      document.getElementById(
        "cashflowTable"
      );


    if (!container) {

      return;
    }


    const data =
      calculateGap();


    const rows =
      data.simulation.rows;


    let html = `

      <div
        style="
          overflow-x:auto;
        "
      >

        <table
          style="
            width:100%;
            border-collapse:collapse;
            margin-top:20px;
          "
        >

          <thead>

            <tr>
              <th>年齡</th>
              <th>年度支出</th>
              <th>固定收入</th>
              <th>資產提款</th>
              <th>資產增值</th>
              <th>年末資產</th>
              <th>資金不足</th>
            </tr>

          </thead>

          <tbody>

    `;


    rows.forEach(
      row => {

        html += `

          <tr>

            <td>
              ${row.age}
            </td>

            <td>
              ${money(
                row.annualExpense
              )}
            </td>

            <td>
              ${money(
                row.annualIncome
              )}
            </td>

            <td>
              ${money(
                row.totalWithdrawal
              )}
            </td>

            <td>
              ${money(
                row.annualGrowth
              )}
            </td>

            <td>
              ${money(
                row.endingAssets
              )}
            </td>

            <td>
              ${
                row.unmetShortfall > 0
                  ? money(
                      row.unmetShortfall
                    )
                  : "—"
              }
            </td>

          </tr>

        `;

      }
    );


    html += `

          </tbody>

        </table>

      </div>

    `;


    container.innerHTML =
      html;

  };


/* =========================================
   初始 第6步 UI
========================================= */

syncWithdrawalModeUI();

renderWithdrawalOrder();

syncRetirementReturnUI();

updateCashBufferTargetUI();

setDefaultPlanningDate();

updateExpenseSplitPreview();

syncSemiRetirementUI();



/* TERRA report v2 | 2026-12-29
 * Same retirement model, actual annual withdrawals, customer report.
 * No internal insurer material or customer illustrations embedded.
 */
const terraLabels = {mpf:"強積金 MPF",stock:"股票",fund:"基金",fixed:"定期／儲蓄",insurance:"保單資產",cash:"現金",lump:"新增整筆儲備",saving:"新增儲蓄計劃",oneOff:"新增整筆投資",tenYear:"新增持續投資"};
const terraColors = ["#167d91","#6485b1","#d19d30","#a16c57","#7666a5","#4b977a","#a18b41","#397383","#bd784a","#657281","#a83f49"];
const terraReportVersion = "2026.12.29 · Report v2.1 HKD";
function terraCoverage(income,expense){return expense>0?(100*income/expense).toFixed(0)+"%":"—";}
let terraActiveReportPage=1;
function terraSelectReportPage(index){
  terraActiveReportPage=index;
  document.querySelectorAll("#terraReportResult .tr-report-page").forEach((el,i)=>el.classList.toggle("tr-screen-hidden",i!==index));
  document.querySelectorAll("#terraReportTabs button").forEach((el,i)=>{el.setAttribute("aria-pressed",String(i===index));});
}
const terraFormat = n => money(Math.max(0,Number(n)||0));
const terraEsc = v => escapeHtml(String(v??""));
const terraEl = id => document.getElementById(id);
const terraNewFields = ["terraPremium","terraGuarantee","terraProjected","terraDefer","terraMortgage","terraMortgageStart","terraMortgageTerm"];
const terraInitial = () => {
  const a = calculateAssets();
  return {mpf:calculateMPF(),stock:a.stock,fund:a.fund,fixed:a.fixed,insurance:a.insurance,cash:a.cash};
};
function terraPeriods(rows,get) {
  const used = rows.filter(r=>get(r)>0.01);
  const groups=[];
  for(const row of used){
    const last=groups[groups.length-1];
    if(last && row.age===last.end+1) last.end=row.age;
    else groups.push({start:row.age,end:row.age});
  }
  return {count:used.length,first:used[0]?.age??null,text:groups.map(g=>g.start===g.end?g.start+"歲":g.start+"–"+g.end+"歲").join("、")||"未使用",total:used.reduce((a,r)=>a+get(r),0)};
}
function terraOutcome(rows,gapKey) {
  const first=rows.findIndex(r=>(r[gapKey]||0)>0.01);
  return {years:first<0?rows.length:first,firstAge:first<0?null:rows[first].age,shortfall:rows.reduce((a,r)=>a+Math.max(0,r[gapKey]||0),0)};
}
function terraOutcomeText(rows,gapKey){
  const x=terraOutcome(rows,gapKey);const b=getBasicData();
  return x.firstAge===null?"支持至 "+b.lifeExpectancy+" 歲":x.years+" 個完整退休年度";
}
function terraMetric(label,value,sub="",cls=""){
  return '<div class="tr-metric '+cls+'"><span>'+terraEsc(label)+'</span><strong>'+terraEsc(value)+'</strong>'+(sub?'<small>'+terraEsc(sub)+'</small>':'')+'</div>';
}
function terraSourceList(rows,withSolutions,plan){
  const sources=[
    ["政府津貼（按已輸入資格）",r=>getGovernmentSupportAtAge(r.age)*12,"income"],
    ["家庭支援",()=>number("familySupport")*12,"income"],
    ["租金收入",()=>number("rentalIncome")*12,"income"],
    ["香港年金",()=>number("hkAnnuity")*12,"income"],
    ["原有安老按揭（貸款）",()=>number("reverseMortgage")*12,"income"],
    ["其他固定收入",()=>number("otherIncome")*12,"income"],
    ["半退休收入",r=>getSemiRetirementIncomeAtAge(r.age)*12,"income"]
  ];
  if(plan && plan.valid){
    sources.push(["新增優悅年金 · 保證",r=>plan.guaranteeAt(r.age)*12,"income"]);
    sources.push(["新增優悅年金 · 非保證",r=>plan.nonGuaranteeAt(r.age)*12,"income"]);
    sources.push(["新增安老按揭（貸款）",r=>plan.mortgageAt(r.age)*12,"income"]);
  }
  for(const key of getActiveWithdrawalOrder()) sources.push([terraLabels[key]||key,r=>r.withdrawals?.[key]||0,"asset"]);
  if(withSolutions) for(const key of ["oneOff","tenYear","lump","saving"]) sources.push([terraLabels[key],r=>r.solutionWithdrawals?.[key]||0,"asset"]);
  return sources.filter(x=>rows.some(r=>x[1](r)>0.01));
}
function terraTimeline(rows,gapKey,withSolutions=false,plan=null){
  if(!rows.length) return '<p>請先設定有效的退休年齡及規劃年期。</p>';
  const sources=terraSourceList(rows,withSolutions,plan);
  const withdrawals=sources.filter(s=>s[2]==="asset");
  const overlap=rows.filter(r=>withdrawals.filter(s=>s[1](r)>0.01).length>1).map(r=>r.age);
  const headings=rows.map(r=>'<th scope="col">'+r.age+'</th>').join("");
  const cells=(get,color)=>rows.map(r=>{
    const amount=get(r);return '<td class="tr-cell" style="'+(amount>0.01?'background:'+color+';color:#fff':'')+'" title="'+r.age+'歲：'+terraEsc(terraFormat(amount))+'" aria-label="'+r.age+'歲：'+terraEsc(terraFormat(amount))+'">'+(amount>0.01?"●":"")+'</td>';
  }).join("");
  const tracks=sources.map((s,i)=>'<tr><th scope="row">'+terraEsc(s[0])+'</th>'+cells(s[1],terraColors[i%terraColors.length])+'</tr>').join("");
  const gapRow='<tr><th scope="row">未填補缺口</th>'+cells(r=>r[gapKey]||0,"#a83f49")+'</tr>';
  const table=sources.map(s=>{
    let p=terraPeriods(rows,s[1]);return '<tr><td>'+terraEsc(s[0])+(s[2]==="income"?' <span class="tr-tag">入息</span>':' <span class="tr-tag asset">提款</span>')+'</td><td>'+terraEsc(p.text)+'</td><td>'+p.count+' 年</td><td>'+terraEsc(terraFormat(p.total))+'</td></tr>';
  }).join("");
  const firstUse=withdrawals.map(s=>({name:s[0],...terraPeriods(rows,s[1])})).sort((a,b)=>a.first-b.first);
  return '<div class="tr-hint">每格代表由該歲開始的一個退休年度；有色格＝該年度真正收到入息或使用資產。空白＝沒有使用。點按或滑鼠停留可看全年金額。</div>'+
    '<div class="tr-scroll"><table class="tr-timeline"><thead><tr><th scope="col">資金來源／年齡</th>'+headings+'</tr></thead><tbody>'+tracks+gapRow+'</tbody></table></div>'+
    '<p class="tr-note">'+(overlap.length?'同一年度有多項資產提款：'+terraEsc(overlap.join("、"))+' 歲。並非重複計算；每項提款均填補同一年度餘下支出。':'本情境沒有同一年多項資產提款。')+'</p>'+
    '<div class="tr-scroll"><table class="tr-table"><thead><tr><th>資金來源</th><th>實際使用年度</th><th>使用年數</th><th>累計金額</th></tr></thead><tbody>'+table+'</tbody></table></div>'+
    '<p class="tr-note">實際首次提款次序：'+(firstUse.length?firstUse.map(p=>terraEsc(p.name)+'（'+p.first+'歲）').join(" → "):"無需提款")+'。固定收入先用於生活費，超出支出部分年末存入現金。</p>';
}
function terraReadPlan(){
  const premium=Math.max(0,number("terraPremium"));
  const guarantee=Math.max(0,number("terraGuarantee"));
  const projected=Math.max(0,number("terraProjected"));
  const defer=terraEl("terraDefer").value==="5"?5:0;
  const mortgage=Math.max(0,number("terraMortgage"));
  const start=Math.max(0,number("terraMortgageStart"));
  const term=Math.max(0,number("terraMortgageTerm"));
  const basic=getBasicData();
  const balances=terraInitial();
  const errors=[];
  for(const id of terraNewFields.filter(x=>x!=="terraDefer")){const el=terraEl(id);if(el.value!==""&&(!Number.isFinite(Number(el.value))||Number(el.value)<0)) errors.push("請輸入有效的非負金額及年齡。");}
  const active=premium>0||guarantee>0||projected>0||mortgage>0;
  if((guarantee>0||projected>0)&&premium<=0) errors.push("新增年金須輸入實付保費。");
  if(premium>0&&guarantee<=0) errors.push("請按正式建議書填寫保證每月入息。");
  if(projected>0&&projected<guarantee) errors.push("第8年起預計總入息不得少於保證入息。");
  if(premium>balances.cash+0.01) errors.push("年金實付保費高於退休時可用現金；請先調整資產安排，不會從其他資產重複扣款。");
  if(mortgage>0&&number("reverseMortgage")>0) errors.push("第5步已輸入安老按揭；請勿重複計算同一筆貸款。");
  if(mortgage>0&&(!Number.isInteger(start)||start<basic.retirementAge||!Number.isInteger(term)||term<=0)) errors.push("新增安老按揭須指定退休後開始年齡及有效領取年數。");
  const valid=errors.length===0;
  const guaranteeAt=age=>age>=basic.retirementAge+defer?guarantee:0;
  const nonGuaranteeAt=age=>age>=basic.retirementAge+7?Math.max(0,projected-guarantee):0;
  const mortgageAt=age=>age>=start&&age<start+term?mortgage:0;
  return {premium,guarantee,projected,defer,mortgage,start,term,valid,active,errors,balances,guaranteeAt,nonGuaranteeAt,mortgageAt};
}
function terraScenario(plan,includeNonGuaranteed,excludeGovernment=false){
  const balances={...plan.balances,cash:Math.max(plan.balances.cash-plan.premium,0)};
  const sim=simulateRetirementSustainability({initialBalances:balances,excludeGovernment,extraMonthlyIncome:age=>plan.guaranteeAt(age)+plan.mortgageAt(age)+(includeNonGuaranteed?plan.nonGuaranteeAt(age):0)});
  return simulateFinalRetirementPicture({simulation:sim});
}
function terraMonthlyRows(picture){
  const rows=picture.rows;
  if(!rows.length)return "";
  return rows.map(r=>'<tr><td>'+r.age+'歲</td><td>'+terraFormat(r.annualExpense)+'</td><td>'+terraFormat(r.annualIncome)+'</td><td>'+terraFormat(r.totalWithdrawal)+'</td><td>'+terraFormat(r.solutionUsed)+'</td><td>'+terraFormat(r.annualSurplus)+'</td><td>'+terraFormat(r.remainingShortfall)+'</td><td>'+terraFormat(r.endingAssets+Object.values(r.solutionBalances||{}).reduce((a,b)=>a+b,0))+'</td></tr>').join("");
}
function terraRefreshBaseline(){
  if(!terraEl("terraBaseline"))return;
  const data=calculateGap(); const sim=data.simulation; const b=getBasicData();const out=terraOutcome(sim.rows,"unmetShortfall");
  terraEl("terraBaseline").innerHTML='<div class="tr-kicker">GAP · 現況分析</div><h2>如果現在不新增退休安排？</h2>'+
    '<div class="tr-hero"><span>現有退休方案預計可以維持</span><strong>'+terraEsc(terraOutcomeText(sim.rows,"unmetShortfall"))+'</strong><p>'+(out.firstAge===null?'全部規劃年度均可支付預計生活費。':'第一個出現未填補生活費缺口的年度：'+out.firstAge+'歲。')+'</p></div>'+
    '<div class="tr-grid three">'+terraMetric("退休首年月生活費",terraFormat(data.expense.firstMonthlyExpense))+terraMetric("退休時預計可動用資產",terraFormat(sim.initialAssets))+terraMetric("規劃期內累計未填補缺口",terraFormat(out.shortfall),"",out.shortfall>0.01?"warn":"")+'</div>'+
    '<h3>資金使用時間表</h3>'+terraTimeline(sim.rows,"unmetShortfall")+
    '<p class="tr-note">規劃至 '+b.lifeExpectancy+' 歲；以原有輸入的收入、預計回報及通脹作年度試算（不推算精確月份）。MPF 按已選可動用年齡；固定收入盈餘存入現金。政府津貼按顧問輸入情境，不代表已獲批或永遠符合資格。</p>';
}
function terraRefreshReport(){
  if(!terraEl("terraReportResult"))return;
  const base=calculateGap(),b=getBasicData(),sim=base.simulation;
  const plan=terraReadPlan();
  const usedPlan=plan.active&&plan.valid;
  // If additional programme fails validation, do not pretend it has been applied.
  terraEl("terraPlanError").textContent=plan.errors.join(" ");
  const regular=simulateFinalRetirementPicture();
  const projected=usedPlan?terraScenario(plan,true):regular;
  const conservative=usedPlan?terraScenario(plan,false):regular;
  const originalOutcome=terraOutcome(sim.rows,"unmetShortfall");
  const improvedOutcome=terraOutcome(projected.rows,"remainingShortfall");
  const worst=terraOutcome(conservative.rows,"remainingShortfall");
  const hasGovernment=sim.rows.some(r=>getGovernmentSupportAtAge(r.age)>0);
  const noConditional=hasGovernment?(usedPlan?terraScenario(plan,false,true):simulateFinalRetirementPicture({simulation:simulateRetirementSustainability({excludeGovernment:true})})):null;
  const conditionalGap=noConditional?terraOutcome(noConditional.rows,"remainingShortfall").shortfall:0;
  const afterEnding=projected.simulation.endingAssets+projected.endingSolutionAssets;
  const noNG=usedPlan?{...plan,nonGuaranteeAt:()=>0}:null;
  const phaseRows = projected.rows.map((r,i)=>({age:r.age,expense:r.annualExpense/12,base:(sim.rows[i]?.annualIncome||0)/12,after:r.annualIncome/12,draw:r.totalWithdrawal/12,additional:r.solutionUsed/12,shortfall:r.remainingShortfall/12}));
  const phaseBreaks=phaseRows.filter((r,i)=>i===0||r.base!==phaseRows[i-1].base||r.after!==phaseRows[i-1].after);
  const phaseTable=phaseBreaks.map((r,i)=>{
    const end=(phaseBreaks[i+1]?.age??b.lifeExpectancy)-1;return '<tr><td>'+r.age+'–'+end+'歲</td><td>'+terraFormat(r.expense)+'</td><td>'+terraFormat(r.base)+'</td><td>' +terraFormat(r.after)+'</td><td>'+terraCoverage(r.after,r.expense)+'</td><td>'+terraFormat(Math.max(0,r.expense-r.after))+'</td></tr>';
  }).join("");
  const ci=getClientInfo();
  const planInfo=usedPlan?'<p class="tr-note">新增年金實付 '+terraFormat(plan.premium)+' 從退休時現金扣除；保證入息 '+terraFormat(plan.guarantee)+'／月；第8年起預計總入息 '+terraFormat(Math.max(plan.projected,plan.guarantee))+'／月；'+(plan.defer===5?'第6個保單年度開始保證入息。':'第1個保單年度開始保證入息。')+(plan.mortgage?' 新增安老按揭（貸款）'+terraFormat(plan.mortgage)+'／月，由 '+plan.start+' 歲起 '+plan.term+' 年。':'')+'</p>':'<p class="tr-note">此比較只計入第7步已設定的新資金方案。'+(plan.active&&!plan.valid?'新增年金／安老按揭未通過輸入檢查，未計入。':'')+'</p>';
  const rates=Object.entries(sim.returnRates||{}).map(([k,v])=>terraEsc(terraLabels[k]||k)+' '+(Number(v)*100).toFixed(1)+'%').join("；");
  const recommendation=improvedOutcome.shortfall<=0.01?(worst.shortfall>0.01?"預計情境可填補規劃期內生活費，但新增非保證年金為零時仍有缺口；須檢視風險。":"按此預計情境，規劃期內沒有未填補生活費；需每年重估。"):"按此情境，仍有 "+terraFormat(improvedOutcome.shortfall)+" 累計生活費缺口，須再調整方案、支出或退休時間。";
  terraEl("terraReportResult").innerHTML=
    '<section class="tr-report-page"><div class="tr-brand">TERRA ACADEMY <span>退休規劃報告｜HK$（港幣）</span></div><div class="tr-kicker">DREAM · GAP</div><h2>退休現況及目標</h2><p class="tr-note">'+terraEsc(ci.clientName)+' ｜ '+terraEsc(formatDateHK(ci.planningDate))+' ｜ '+b.retirementAge+'歲退休，規劃至 '+b.lifeExpectancy+'歲</p>'+
    '<div class="tr-grid three">'+terraMetric("退休首年月生活費",terraFormat(base.expense.firstMonthlyExpense))+terraMetric("退休時預計可動用資產",terraFormat(sim.initialAssets))+terraMetric("規劃期預計總支出",terraFormat(base.expense.totalExpense))+'</div>'+
    '<div class="tr-hero"><span>不新增退休安排</span><strong>'+terraEsc(terraOutcomeText(sim.rows,"unmetShortfall"))+'</strong><p>'+(originalOutcome.firstAge===null?'現況全部規劃年度可支付生活費。':'第 '+(originalOutcome.years+1)+' 個退休年度（'+originalOutcome.firstAge+'歲）首次出現缺口。')+'</p></div>'+
    '<div class="tr-grid two">'+terraMetric("現況累計未填補缺口",terraFormat(originalOutcome.shortfall),"",originalOutcome.shortfall>0.01?"warn":"")+terraMetric("現況期末剩餘流動資產",terraFormat(sim.endingAssets))+'</div><h3>現有資金使用時間表</h3>'+terraTimeline(sim.rows,"unmetShortfall")+'</section>'+
    '<section class="tr-report-page"><div class="tr-brand">TERRA ACADEMY <span>整合退休方案｜HK$（港幣）</span></div><div class="tr-kicker">ACTION</div><h2>現況 + 解決方案</h2><div class="tr-grid two">'+terraMetric("現況",terraOutcomeText(sim.rows,"unmetShortfall"),"缺口 "+terraFormat(originalOutcome.shortfall),"warn")+terraMetric("加入方案後（預計）",terraOutcomeText(projected.rows,"remainingShortfall"),"缺口 "+terraFormat(improvedOutcome.shortfall),"good")+'</div>'+
    '<div class="tr-grid three">'+terraMetric("第7步新增儲備（預計）",terraFormat(projected.solution.totalFuture))+terraMetric("期末剩餘流動資產（預計）",terraFormat(afterEnding))+terraMetric("新增非保證年金為零情境",terraFormat(worst.shortfall),"累計未填補缺口",worst.shortfall>0.01?"warn":"")+'</div>'+
    '<div class="tr-result '+(improvedOutcome.shortfall>0.01?'warn':'good')+'">'+terraEsc(recommendation)+'</div>'+ (hasGovernment?'<div class="tr-metric '+(conditionalGap>0.01?'warn':'good')+'"><span>壓力情境：不領已輸入政府津貼，且新增非保證年金為零</span><strong>'+terraFormat(conditionalGap)+'</strong><small>累計未填補缺口；不假定津貼持續符合資格。</small></div>':'')+planInfo+
    '<h3>自製長糧｜每月現金流覆蓋（HK$）</h3><div class="tr-scroll"><table class="tr-table"><thead><tr><th>退休階段</th><th>階段首月生活費</th><th>現有入息</th><th>加入方案後定期現金流</th><th>生活費覆蓋比</th><th>階段首月待資產承擔</th></tr></thead><tbody>'+phaseTable+'</tbody></table></div><p class="tr-note">覆蓋比＝階段首年每月定期現金流（含已輸入的安老按揭貸款及條件津貼，如適用）÷每月生活費；不是投資回報率，亦不代表全屬保證收入。按現金流轉變劃分階段；支出及提款會隨每年假設改變，詳見年度表。</p>'+
    '<h3>整合資金使用時間表</h3>'+terraTimeline(projected.rows,"remainingShortfall",true,usedPlan?plan:null)+
    (usedPlan?'<details class="tr-extra"><summary>查看非保證入息為零的時間表</summary>'+terraTimeline(conservative.rows,"remainingShortfall",true,noNG)+'</details>':'')+'</section>'+
    '<section class="tr-report-page"><div class="tr-brand">TERRA ACADEMY <span>年度現金流及檢視｜HK$（港幣）</span></div><div class="tr-kicker">REVIEW</div><h2>逐年退休資金安排</h2><div class="tr-scroll"><table class="tr-table tr-annual"><thead><tr><th>年齡</th><th>全年支出</th><th>固定入息</th><th>原有資產提款</th><th>新增資產提款</th><th>入息盈餘</th><th>未填補缺口</th><th>年末流動資產</th></tr></thead><tbody>'+terraMonthlyRows(projected)+'</tbody></table></div>'+
    '<h3>每年檢視事項</h3><ul><li>確認實際生活費、醫療及照護支出，保留應急資金。</li><li>核對年金實際派發、MPF 動用資格、投資表現、貸款報價及政府津貼資格。</li><li>如有收入、健康、物業或家庭變化，重新試算，切勿把非保證收益視作承諾。</li></ul>'+
    '<h3>計算假設與限制</h3><p class="tr-note">年度模型；年初以固定收入及可動用資產支付全年開支，未用資產年末按假設回報計算；固定收入盈餘年末存入現金，不計該年利息。通脹 '+(b.inflation*100).toFixed(1)+'%；退休後資產回報：'+rates+'。第7步新增款項視為獨立新增資金，非由第3步資產轉出。新年金假設於退休當年投保、港元等值，依正式建議書手動輸入；不含退保、身故賠償、保單貸款及額外疾病入息。新安老按揭僅屬貸款現金流，不是投資收益；未計貸款利息、費用及物業剩餘價值。已輸入政府津貼屬條件情境，未動態審查資產與入息；不保證持續領取。所有財務金額以 HK$（港幣）計算；年金如以其他貨幣計價，輸入金額為按個案適用匯率換算的港幣等值，不代表原保單貨幣或保證兌換率。只作規劃情境模擬，不代替正式建議書、財務需要分析或貸款／津貼審批。版本 '+terraReportVersion+'。</p></section>';
  terraSelectReportPage(terraActiveReportPage);
}
const terraExamples=[
 {name:"HK$5,900,000 · 65歲單身女士",property:4000000,original:1900000,premium:1564368,reserve:335632,guarantee:6087,projected:9709,mortgage:11000,allowance:4345,expense:20000},
 {name:"HK$5,900,000 · 65歲單身男士",property:4000000,original:1900000,premium:1564368,reserve:335632,guarantee:6479,projected:10236,mortgage:11000,allowance:4345,expense:20000},
 {name:"HK$10,000,000 · 65歲夫婦（合計實付保費 HK$2,466,360）",property:7000000,original:3000000,premium:2466360,reserve:533640,guarantee:9799,projected:15554,mortgage:16940,allowance:8690,expense:33000},
 {name:"HK$10,000,000 · 65歲夫婦（合計實付保費 HK$2,321,280）",property:7000000,original:3000000,premium:2321280,reserve:678720,guarantee:9223,projected:14639,mortgage:16940,allowance:8690,expense:33000}
];
function terraCashMonths(balance,expense,mRate=0.02/12){
  let months=0;
  for(;months<1200;months++){balance*=1+mRate;if(balance+1e-7<expense)break;balance-=expense;}
  return months;
}
function terraRenderExample(){
  const e=terraExamples[Number(terraEl("terraExampleSelect").value)||0];
  const months=terraCashMonths(e.original,e.expense);
  const phase=(g,ng,a)=>g+ng+e.mortgage+a;
  const table=(period,g,ng)=>'<tr><td>'+period+'</td><td>'+terraFormat(g)+'</td><td>'+terraFormat(ng)+'</td><td>'+terraFormat(e.mortgage)+'</td><td>'+terraFormat(phase(g,ng,0))+'</td><td>'+terraEsc(money(phase(g,ng,0)-e.expense))+'</td><td>'+terraEsc(money(phase(g,ng,e.allowance)-e.expense))+'</td></tr>';
  const total=e.property+e.premium+e.reserve;
  terraEl("terraExampleResult").innerHTML='<div class="tr-grid three">'+terraMetric("自住物業",terraFormat(e.property))+terraMetric("實付年金保費",terraFormat(e.premium))+terraMetric("現金儲備",terraFormat(e.reserve))+'</div>'+
    '<div class="tr-allocation" aria-label="資產配置"><i style="width:'+(e.property/total*100)+'%;background:#122f57;"></i><i style="width:'+(e.premium/total*100)+'%;background:#d7a922;"></i><i style="width:'+(e.reserve/total*100)+'%;background:#c97062;"></i></div>'+
    '<div class="tr-grid two">'+terraMetric("只用現金（年息2%）",Math.floor(months/12)+"年"+months%12+"個月","第"+(months+1)+"個月不足以支付整月生活費。","warn")+terraMetric("月生活費",terraFormat(e.expense),"65–95歲示例，不假設通脹")+'</div>'+
    '<h4>自製長糧：每月現金流（HK$）</h4><div class="tr-scroll"><table class="tr-table"><thead><tr><th>階段</th><th>保證年金</th><th>非保證年金</th><th>安老按揭貸款</th><th>不含津貼總收入</th><th>不含津貼盈虧</th><th>如合資格領津貼盈虧</th></tr></thead><tbody>'+table("65–71歲",e.guarantee,0)+table("72–94歲（預計）",e.guarantee,e.projected-e.guarantee)+table("72–94歲（非保證=0）",e.guarantee,0)+'</tbody></table></div>'+
    '<p class="tr-note">津貼情境只按圖片中的 '+terraFormat(e.allowance)+'／月假設；並非確認資格。原圖金額屬2026年12月教學個案，不代表目前報價／優惠或未來收益。現金基準以每月計息、月末提款、無其他收入／通脹／費用計算，顯示完整可支付月數。案例只作參考，不會修改客戶數據，也不代表所有退休年度已無缺口。</p>';
}
function terraCreateDetails(section,title){
  const details=document.createElement("details");details.className="tr-extra tr-legacy";const summary=document.createElement("summary");summary.textContent=title;details.append(summary);
  const kids=Array.from(section.children);kids.forEach(child=>details.append(child));section.append(details);return details;
}
function terraInitReport(){
  const step6=document.querySelector('.planner-step[data-step="6"]'),step8=document.querySelector('.planner-step[data-step="8"]');
  if(!step6||!step8)return;
  const legacy6=terraCreateDetails(step6,"進階設定及原有詳細分析（提款次序、回報率、圖表）");
  const panel6=document.createElement("div");panel6.className="terra-report";panel6.id="terraBaseline";step6.insertBefore(panel6,legacy6);
  legacy6.addEventListener("input",()=>setTimeout(terraRefreshBaseline,0));legacy6.addEventListener("change",()=>setTimeout(terraRefreshBaseline,0));legacy6.addEventListener("click",()=>setTimeout(terraRefreshBaseline,0));
  const legacy8=terraCreateDetails(step8,"原有解決方案及分享工具（僅第7步方案，未包含下列新增年金／安老按揭）");
  const panel8=document.createElement("div");panel8.className="terra-report";panel8.id="terraReportPanel";
  panel8.innerHTML='<div class="tr-kicker">ACTION · REVIEW</div><h2>完整退休解決方案</h2><p>先確認現況，再比較新增方案，最後列印客戶報告。</p><details class="tr-extra tr-no-print" id="terraPlanEditor"><summary>新增自製長糧方案（選填）</summary><p class="tr-note">所有金額均輸入 HK$（港幣）。如正式建議書原幣不屬港幣，請按個別報價的適用匯率先換算；系統不會自行換匯。原保單幣種與匯率風險仍須核實。新年金以退休當年投保、保費由退休現金扣除計算；其他已列入第5步的收入不得重複輸入。</p><div class="tr-grid two"><label>年金實付保費（HK$）<input id="terraPremium" type="number" min="0" step="1" value="0"></label><label>保證每月入息（HK$）<input id="terraGuarantee" type="number" min="0" step="1" value="0"></label><label>第8年起預計總入息（HK$，含保證；0＝不預計非保證）<input id="terraProjected" type="number" min="0" step="1" value="0"></label><label>年金累積期<select id="terraDefer"><option value="0">0年 · 即期</option><option value="5">5年 · 延期</option></select></label><label>新增安老按揭（貸款）每月金額（HK$）<input id="terraMortgage" type="number" min="0" step="1" value="0"></label><label>貸款開始年齡<input id="terraMortgageStart" type="number" min="55" max="120" value="65"></label><label>貸款領取年數<input id="terraMortgageTerm" type="number" min="1" max="60" value="30"></label></div><p id="terraPlanError" class="tr-error" role="alert"></p><button type="button" id="terraApplyPlan" class="tr-button">更新方案及報告</button></details><div class="tr-actions tr-no-print"><button type="button" id="terraPrintReport" class="tr-button">列印／儲存完整 PDF 報告</button><button type="button" id="terraJumpExample" class="tr-button secondary">查看自製長糧案例</button></div><div class="tr-tabs tr-no-print" id="terraReportTabs" aria-label="報告分頁"><button type="button" aria-pressed="false">退休現況</button><button type="button" aria-pressed="true">方案比較</button><button type="button" aria-pressed="false">逐年現金流</button></div><div id="terraReportResult"></div><details class="tr-extra tr-no-print" id="terraExamples"><summary>自製長糧｜4個教學案例</summary><label>選擇案例<select id="terraExampleSelect">'+terraExamples.map((e,i)=>'<option value="'+i+'">'+terraEsc(e.name)+'</option>').join("")+'</select></label><div id="terraExampleResult"></div></details><p class="tr-note tr-no-print">版本 '+terraReportVersion+'</p>';
  step8.insertBefore(panel8,legacy8);
  // Inputs remain inside the existing planner form so legacy case save/restore captures them.
  terraNewFields.forEach(id=>{terraEl(id).addEventListener("input",terraRefreshReport);terraEl(id).addEventListener("change",terraRefreshReport);});
  terraEl("terraApplyPlan").addEventListener("click",terraRefreshReport);
  terraEl("terraReportTabs").querySelectorAll("button").forEach((el,i)=>el.addEventListener("click",()=>terraSelectReportPage(i)));
  terraEl("terraExampleSelect").addEventListener("change",terraRenderExample);terraRenderExample();
  terraEl("terraJumpExample").addEventListener("click",()=>{terraEl("terraExamples").open=true;terraEl("terraExamples").scrollIntoView({behavior:"smooth",block:"start"});});
  terraEl("terraPrintReport").addEventListener("click",()=>{
    terraRefreshReport();
    if(terraReadPlan().errors.length){terraEl("terraPlanEditor").open=true;terraEl("terraPlanError").scrollIntoView({block:"center"});return;}
    document.body.classList.add("terra-report-print");window.print();
  });
  window.addEventListener("afterprint",()=>document.body.classList.remove("terra-report-print"));
  const style=document.createElement("style");style.textContent=`
  .terra-report{--tr-navy:#122f57;--tr-gold:#d7a922;color:#172d49;font-size:15px;line-height:1.6}
  .terra-report h2{font-size:clamp(23px,3vw,31px);line-height:1.25;margin:6px 0 12px;color:var(--tr-navy)}
  .terra-report h3{font-size:20px;margin:24px 0 9px;color:var(--tr-navy)}
  .terra-report h4{font-size:16px;margin:16px 0 8px}
  .tr-kicker{font-size:12px;font-weight:800;color:#887020;letter-spacing:.05em}
  .tr-hero{padding:22px;border-radius:16px;background:#122f57;color:white;margin:14px 0;display:flex;flex-direction:column;gap:4px}
  .tr-hero span{font-size:15px;opacity:.94}.tr-hero strong{color:#ffe199;font-size:clamp(31px,5vw,52px);line-height:1.15}.tr-hero p{margin:7px 0 0}
  .tr-grid{display:grid;gap:10px;margin:10px 0}.tr-grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}.tr-grid.three{grid-template-columns:repeat(3,minmax(0,1fr))}
  .tr-metric{background:#fffdf8;border:1px solid #eadfcd;border-radius:12px;padding:13px;display:flex;flex-direction:column;gap:5px;min-width:0}
  .tr-metric span,.tr-metric small{font-size:12px;color:#556477}.tr-metric strong{font-size:clamp(17px,2.6vw,26px);color:var(--tr-navy);line-height:1.25;overflow-wrap:anywhere}
  .tr-metric.warn,.tr-result.warn{background:#fff5f2;border-color:#e7b9b1}.tr-metric.warn strong,.tr-result.warn{color:#972d38}
  .tr-metric.good,.tr-result.good{background:#edf7f1;border-color:#afcbbb}.tr-metric.good strong,.tr-result.good{color:#226147}
  .tr-result{border:1px solid;border-radius:12px;padding:14px;font-weight:700;margin:14px 0}.tr-note,.tr-hint{font-size:12px;color:#556477;line-height:1.65;margin:9px 0}
  .tr-scroll{overflow-x:auto;max-width:100%;border:1px solid #dce3eb;border-radius:10px;margin:10px 0}
  .tr-table,.tr-timeline{width:100%;border-collapse:collapse;font-size:13px;text-align:left;font-variant-numeric:tabular-nums}
  .tr-table th,.tr-table td{border-bottom:1px solid #e3e8ee;padding:9px 10px;vertical-align:top;min-width:85px}
  .tr-table th,.tr-timeline thead th{color:#122f57;background:#eaf0f6;font-weight:800}.tr-table th:first-child,.tr-table td:first-child{min-width:115px}
  .tr-timeline th,.tr-timeline td{border:1px solid #dce3eb;padding:5px;text-align:center}.tr-timeline th:first-child{min-width:125px;text-align:left;position:sticky;left:0;background:#f7f9fb;z-index:1}
  .tr-timeline td{min-width:26px;height:28px;background:#f3f6f9;border-color:#fff}.tr-timeline thead th{font-size:11px}.tr-tag{font-size:10px;color:#167d91}.tr-tag.asset{color:#8b651c}
  .tr-extra{border:1px solid #dce3eb;border-radius:12px;background:#fff;padding:13px;margin:15px 0}.tr-extra summary{cursor:pointer;font-weight:800;color:#122f57;line-height:1.4;margin:0}.tr-extra[open] summary{margin-bottom:13px}
  .tr-extra label{font-size:13px;display:flex;flex-direction:column;gap:5px;font-weight:700}
  .tr-extra input,.tr-extra select{min-width:0;width:100%;box-sizing:border-box;padding:9px;font-size:16px}
  .tr-error{color:#972d38;font-size:13px;font-weight:700}.tr-actions{display:flex;gap:9px;flex-wrap:wrap;margin:14px 0}
  .tr-button{background:#122f57;color:#fff;border:1px solid #122f57;border-radius:9px;padding:10px 15px;font-size:14px;font-weight:700;cursor:pointer}.tr-button.secondary{background:#fff;color:#122f57}
  .tr-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.tr-tabs button{border:1px solid #dce3eb;background:white;color:#122f57;padding:9px 14px;border-radius:8px;font-weight:700;cursor:pointer}.tr-tabs button[aria-pressed="true"]{background:#122f57;color:white}.tr-screen-hidden{display:none}
  .tr-report-page{border:1px solid #e0e6ec;border-radius:15px;padding:18px;margin:16px 0;background:white}
  .tr-brand{border-bottom:3px solid #d7a922;display:flex;justify-content:space-between;gap:10px;padding-bottom:7px;margin-bottom:12px;font-weight:900;color:#122f57;font-size:14px}.tr-brand span{font-weight:600;font-size:12px}
  .tr-allocation{display:flex;height:15px;border-radius:7px;overflow:hidden;margin:12px 0}.tr-allocation i{display:block}
  @media(max-width:650px){.tr-grid.three{grid-template-columns:1fr}.tr-grid.two{grid-template-columns:1fr}.tr-report-page{padding:11px}.tr-brand{flex-wrap:wrap}.tr-table{font-size:12px}}
  @media print{body.terra-report-print{background:white!important}body.terra-report-print>*:not(main){display:none!important}body.terra-report-print .planner-page,body.terra-report-print .planner-container,body.terra-report-print #retirementForm{display:block!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important}
  body.terra-report-print .planner-page *{print-color-adjust:exact;-webkit-print-color-adjust:exact}
  body.terra-report-print #terraCurrencyNotice,body.terra-report-print .planner-page h1,body.terra-report-print .planner-page .top-bar,body.terra-report-print .planner-page .back-link,body.terra-report-print .planner-page .progress,body.terra-report-print .planner-page .step-label,body.terra-report-print .planner-page .eyebrow,body.terra-report-print .planner-actions,body.terra-report-print .planner-step:not([data-step="8"]),body.terra-report-print .tr-no-print,body.terra-report-print .tr-legacy,body.terra-report-print #terraReportPanel>h2,body.terra-report-print #terraReportPanel>.tr-kicker,body.terra-report-print #terraReportPanel>p{display:none!important}
  body.terra-report-print .planner-step[data-step="8"]{display:block!important;margin:0!important;padding:0!important;background:#fff!important}
  body.terra-report-print .tr-report-page{display:block!important;border:0;padding:0;margin:0;break-before:page}
  body.terra-report-print .tr-report-page:first-child{break-before:auto}body.terra-report-print .tr-grid.three{grid-template-columns:repeat(3,minmax(0,1fr))}body.terra-report-print .tr-grid.two{grid-template-columns:repeat(2,minmax(0,1fr))}
  body.terra-report-print .tr-scroll{overflow:visible;border:0}body.terra-report-print .tr-timeline{table-layout:fixed;font-size:6px}body.terra-report-print .tr-timeline th:first-child{width:20%;min-width:0;position:static;font-size:8px}body.terra-report-print .tr-timeline td,body.terra-report-print .tr-timeline th{height:auto;min-width:0;padding:1px;font-size:6px}
  body.terra-report-print .tr-table{font-size:9px}body.terra-report-print .tr-table th,body.terra-report-print .tr-table td{min-width:0;padding:4px}body.terra-report-print tr,body.terra-report-print .tr-metric,body.terra-report-print .tr-hero{break-inside:avoid}body.terra-report-print thead{display:table-header-group}body.terra-report-print .tr-note,body.terra-report-print .tr-hint{font-size:9px}body.terra-report-print .tr-hero strong{font-size:28px}body.terra-report-print .tr-extra{display:none}}
  `;document.head.append(style);
}

  terraInitReport();
  showStep(1);

});
