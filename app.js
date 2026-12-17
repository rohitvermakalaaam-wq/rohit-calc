
const $ = id => document.getElementById(id);

let expression = "";
let mode = "basic";
let history = JSON.parse(localStorage.getItem("calcHistory") || "[]");

const mathFunctions = {
  sin: x => Math.sin(x * Math.PI / 180),
  cos: x => Math.cos(x * Math.PI / 180),
  tan: x => Math.tan(x * Math.PI / 180),
  sqrt: x => Math.sqrt(x),
  log: x => Math.log10(x),
  ln: x => Math.log(x),
  abs: x => Math.abs(x),
  pi: Math.PI,
  e: Math.E
};

function calculate(input) {
  let exp = input
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/\^/g, "**")
    .replace(/π/g, "pi")
    .replace(/%/g, "/100");

  if (!exp.trim()) return 0;

  // Only allow calculator characters and approved functions.
  const allowed = /^[0-9+\-*/().\s,a-zA-Z*]+$/;
  if (!allowed.test(exp)) throw Error("Invalid expression");

  const names = Object.keys(mathFunctions);
  const identifiers = exp.match(/[a-zA-Z]+/g) || [];

  if (identifiers.some(name => !names.includes(name))) {
    throw Error("Invalid function");
  }

  // Ensure every function is called with parentheses.
  for (const name of identifiers) {
    if (typeof mathFunctions[name] === "function") {
      const pattern = new RegExp("\\b" + name + "\\s*\\(", "g");
      if (!pattern.test(exp)) throw Error("Invalid function");
    }
  }

  const values = names.map(name => mathFunctions[name]);
  const result = Function(...names, '"use strict"; return (' + exp + ')')(...values);

  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw Error("Math error");
  }

  return Number(result.toPrecision(12));
}

function format(value) {
  return Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: 10
  });
}

function updateDisplay() {
  $("expression").textContent = expression || "0";

  try {
    if (!expression) {
      $("result").textContent = "0";
      return;
    }
    $("result").textContent = format(calculate(expression));
  } catch {
    $("result").textContent = "—";
  }
}

function addValue(value) {
  if (expression === "Error") expression = "";

  const operators = ["+", "−", "×", "÷", "^"];

  if (operators.includes(value) && !expression && value !== "−") {
    return;
  }

  expression += value;
  updateDisplay();
}

function clearCalculator() {
  expression = "";
  updateDisplay();
}

function deleteLast() {
  expression = expression.slice(0, -1);
  updateDisplay();
}

function changeSign() {
  if (!expression) return;
  expression = "-(" + expression + ")";
  updateDisplay();
}

function saveHistory(exp, result) {
  history.unshift({
    expression: exp,
    result: result,
    date: new Date().toLocaleString()
  });

  history = history.slice(0, 100);
  localStorage.setItem("calcHistory", JSON.stringify(history));
  renderHistory();
}

function equals() {
  if (!expression) return;

  try {
    const oldExpression = expression;
    const answer = calculate(expression);

    saveHistory(oldExpression, answer);
    expression = String(answer);
    updateDisplay();
  } catch {
    $("result").textContent = "Error";
  }
}

// Calculator buttons
document.querySelectorAll(".key").forEach(button => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    const value = button.dataset.value;

    if (action === "clear") clearCalculator();
    else if (action === "delete") deleteLast();
    else if (action === "equals") equals();
    else if (action === "sign") changeSign();
    else if (value !== undefined) addValue(value);
  });
});

// Keyboard support
document.addEventListener("keydown", event => {
  if (/^[0-9.]$/.test(event.key)) addValue(event.key);
  else if (event.key === "+") addValue("+");
  else if (event.key === "-") addValue("−");
  else if (event.key === "*") addValue("×");
  else if (event.key === "/") {
    event.preventDefault();
    addValue("÷");
  }
  else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    equals();
  }
  else if (event.key === "Backspace") deleteLast();
  else if (event.key === "Escape") clearCalculator();
  else if (event.key === "(" || event.key === ")") addValue(event.key);
});

// Basic / Scientific mode
document.querySelectorAll(".mode").forEach(button => {
  button.addEventListener("click", () => {
    mode = button.dataset.mode;

    document.querySelectorAll(".mode").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    $("basicKeys").classList.toggle("hidden", mode !== "basic");
    $("scientificKeys").classList.toggle("hidden", mode !== "scientific");
    $("modeLabel").textContent =
      mode === "basic" ? "BASIC MODE" : "SCIENTIFIC MODE";
  });
});


// Tabs - Fixed Version
document.querySelectorAll(".tab").forEach(button => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;

    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    document.querySelectorAll(".page").forEach(section => {
      const isSelected = section.id === page;

      section.classList.toggle("active", isSelected);
      section.classList.toggle("hidden", !isSelected);
    });
  });
});


// Theme
$("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("light");

  const light = document.body.classList.contains("light");
  $("themeBtn").textContent = light ? "☾" : "☀";

  localStorage.setItem("calcTheme", light ? "light" : "dark");
});

if (localStorage.getItem("calcTheme") === "light") {
  document.body.classList.add("light");
  $("themeBtn").textContent = "☾";
}

// History
function renderHistory() {
  const container = $("historyList");
  container.innerHTML = "";

  if (!history.length) {
    container.innerHTML = '<p class="empty">No calculations yet.</p>';
    return;
  }

  history.forEach(item => {
    const card = document.createElement("div");
    card.className = "history-item";

    const exp = document.createElement("div");
    exp.className = "old-expression";
    exp.textContent = item.expression;

    const result = document.createElement("div");
    result.className = "old-result";
    result.textContent = "= " + format(item.result);

    const date = document.createElement("small");
    date.textContent = item.date;
    date.style.color = "var(--muted)";

    card.append(exp, result, date);

    card.addEventListener("click", () => {
      expression = item.expression;
      updateDisplay();
      document.querySelector('[data-page="calculator"]').click();
    });

    container.appendChild(card);
  });
}

const clearHistoryModal = $("clearHistoryModal");
const closeClearHistoryModal = () => clearHistoryModal.classList.add("hidden");

$("clearHistory").addEventListener("click", () => {
  if (!history.length) return;
  clearHistoryModal.classList.remove("hidden");
});

$("cancelClearHistory").addEventListener("click", closeClearHistoryModal);
$("confirmClearHistory").addEventListener("click", () => {
  history = [];
  localStorage.removeItem("calcHistory");
  renderHistory();
  closeClearHistoryModal();
});
clearHistoryModal.addEventListener("click", event => {
  if (event.target === clearHistoryModal) closeClearHistoryModal();
});

renderHistory();

// Unit converter
const units = {
  length: {
    Meter: 1,
    Kilometer: 1000,
    Centimeter: 0.01,
    Millimeter: 0.001,
    Mile: 1609.344,
    Foot: 0.3048,
    Inch: 0.0254
  },
  weight: {
    Kilogram: 1,
    Gram: 0.001,
    Milligram: 0.000001,
    Pound: 0.45359237,
    Ounce: 0.028349523125,
    Tonne: 1000
  }
};

function loadUnits() {
  const type = $("unitType").value;
  const from = $("unitFrom");
  const to = $("unitTo");

  let options = Object.keys(
    units[type] || { Celsius: 1, Fahrenheit: 1, Kelvin: 1 }
  );

  from.innerHTML = "";
  to.innerHTML = "";

  options.forEach(unit => {
    from.add(new Option(unit, unit));
    to.add(new Option(unit, unit));
  });

  if (options.length > 1) to.selectedIndex = 1;
}

$("unitType").addEventListener("change", loadUnits);

$("convertUnit").addEventListener("click", () => {
  const value = Number($("unitInput").value);
  const type = $("unitType").value;
  const from = $("unitFrom").value;
  const to = $("unitTo").value;

  if (!Number.isFinite(value)) {
    $("unitResult").textContent = "Enter a valid number";
    return;
  }

  let result;

  if (type === "temperature") {
    let celsius;

    if (from === "Celsius") celsius = value;
    if (from === "Fahrenheit") celsius = (value - 32) * 5 / 9;
    if (from === "Kelvin") celsius = value - 273.15;

    if (to === "Celsius") result = celsius;
    if (to === "Fahrenheit") result = celsius * 9 / 5 + 32;
    if (to === "Kelvin") result = celsius + 273.15;
  } else {
    result = value * units[type][from] / units[type][to];
  }

  $("unitResult").textContent = format(result) + " " + to;
});

loadUnits();

// Live currency converter
$("convertCurrency").addEventListener("click", async () => {
  const amount = Number($("currencyAmount").value);
  const from = $("currencyFrom").value;
  const to = $("currencyTo").value;
  const result = $("currencyResult");

  if (!Number.isFinite(amount) || amount < 0) {
    result.textContent = "Enter a valid amount";
    return;
  }

  result.textContent = "Fetching live exchange rate...";
  $("currencyUpdated").textContent = "";

  try {
    const response = await fetch(
      "https://open.er-api.com/v6/latest/" + encodeURIComponent(from)
    );

    if (!response.ok) throw Error("Network error");

    const data = await response.json();

    if (data.result !== "success" || !data.rates[to]) {
      throw Error("Rate unavailable");
    }

    const converted = amount * data.rates[to];

    result.textContent = format(converted) + " " + to;
    $("currencyUpdated").textContent =
      "Rate date: " + data.time_last_update_utc;
  } catch {
    result.textContent = "Unable to get live rates. Check internet.";
  }
});


// Voice Calculator - Fixed
$("voiceBtn").addEventListener("click", () => {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Voice recognition is not supported in this browser.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  $("voiceBtn").textContent = "⏳";

  recognition.onresult = event => {
    let spoken = event.results[0][0].transcript.toLowerCase();

    const words = {
      "zero": "0", "one": "1", "two": "2",
      "three": "3", "four": "4", "five": "5",
      "six": "6", "seven": "7", "eight": "8",
      "nine": "9", "ten": "10",
      "plus": "+", "minus": "-",
      "times": "*", "multiplied by": "*",
      "divided by": "/", "divide by": "/",
      "into": "*", "point": "."
    };

    Object.entries(words).forEach(([word, symbol]) => {
      spoken = spoken.replaceAll(word, symbol);
    });

    spoken = spoken.replace(/\s+/g, "");

    if (!/^[0-9+\-*/().]+$/.test(spoken)) {
      alert("Please speak a simple calculation.");
      return;
    }

    expression = spoken
      .replace(/\*/g, "×")
      .replace(/\//g, "÷")
      .replace(/-/g, "−");

    updateDisplay();
  };

  recognition.onerror = event => {
    alert("Voice error: " + event.error);
  };

  recognition.onend = () => {
    $("voiceBtn").textContent = "🎙";
  };

  try {
    recognition.start();
  } catch (error) {
    $("voiceBtn").textContent = "🎙";
    alert("Unable to start voice recognition.");
  }
});

updateDisplay();