// Условные коэффициенты только для демонстрационной модели интерфейса.
const demoBuildingLoads = Object.freeze({
  bath: 6, frame: 8, cabin: 4, wood: 10, masonry: 15, terrace: 3,
});
// Условные коэффициенты грунта в сотых долях: 100 означает 1,00.
const demoSoilFactors = Object.freeze({
  sand: 100, "sandy-loam": 95, loam: 90, clay: 85,
});

// Проверяем исходные данные и возвращаем условную оценку количества свай.
function calculateDemoPileCount({ area, building, soil, length, size }) {
  const areaTenths = Math.round(area * 10);
  const lengthTenths = Math.round(length * 10);
  const load = demoBuildingLoads[building];
  const factor = demoSoilFactors[soil];
  // Допустимые диапазоны заданы для демонстрационной модели.
  const valid = Number.isFinite(area) && area >= 1 && area <= 10000 &&
    Math.abs(area * 10 - areaTenths) < 1e-8 &&
    Number.isFinite(length) && length >= 1 && length <= 24 &&
    Math.abs(length * 10 - lengthTenths) < 1e-8 &&
    Number.isInteger(size) && size >= 100 && size <= 600 &&
    Object.hasOwn(demoBuildingLoads, building) &&
    Object.hasOwn(demoSoilFactors, soil);

  if (!valid) return null;

  // Условная нагрузка здания и условная нагрузка на одну сваю.
  const totalLoad = area * load;
  const capacity = 40 * (length / 3) * (size / 200) * (factor / 100);
  // Целые множители сохраняют точную границу округления при вводе десятых долей.
  const numerator = areaTenths * load * 3 * 200 * 100;
  const denominator = 40 * lengthTenths * size * factor;
  const loadCount = Math.ceil(numerator / denominator);
  return { totalLoad, capacity, loadCount, count: Math.max(4, loadCount), load, factor: factor / 100 };
}

// Экспорт позволяет запустить автоматические тесты в Node.js.
if (typeof module !== "undefined") module.exports = { calculateDemoPileCount };

// В браузере связываем расчёт с полями страницы и результатом.
if (typeof document !== "undefined") {
  const form = document.querySelector("#pile-calculator");

  if (form) {
    const area = document.querySelector("#calc-area");
    const building = document.querySelector("#calc-building");
    const soil = document.querySelector("#calc-soil");
    const shape = document.querySelector("#calc-shape");
    const length = document.querySelector("#calc-length");
    const size = document.querySelector("#calc-size");
    const sizeLabel = document.querySelector("#calc-size-label");
    const result = document.querySelector("#calc-result");
    const summary = document.querySelector("#calc-summary");
    const metrics = document.querySelector("#calc-metrics");
    const request = document.querySelector("#calc-request");
    const numberFormat = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });

    // Пересчитываем результат и формируем ссылку на запрос специалисту.
    function calculate() {
      sizeLabel.textContent = shape.value === "round" ? "Диаметр сваи, мм" : "Сторона сечения, мм";
      const values = { area: area.valueAsNumber, building: building.value, soil: soil.value, length: length.valueAsNumber, size: size.valueAsNumber };
      const estimate = calculateDemoPileCount(values);
      const link = new URL("contacts.html?service=installation#request", location.href);
      const parameters = `${area.value} м², ${building.selectedOptions[0].textContent}, грунт — ${soil.selectedOptions[0].textContent}, свая ${length.value} м, ${shape.selectedOptions[0].textContent.toLowerCase()} ${size.value} мм.`;

      if (!estimate) {
        result.textContent = "—";
        metrics.hidden = true;
        summary.textContent = soil.value === "unknown" ? "Для выбранного грунта нужны дополнительные данные. Обратитесь за индивидуальным инженерным расчётом." : "Введите параметры в указанных диапазонах.";
        if (soil.value === "unknown" && form.checkValidity()) {
          link.searchParams.set("calculation", `Параметры объекта: ${parameters} Требуется индивидуальный инженерный расчёт.`);
        }
        request.href = link.href;
        return;
      }

      result.textContent = numberFormat.format(estimate.count);
      summary.textContent = `По условным данным: ${building.selectedOptions[0].textContent.toLowerCase()}, ${soil.selectedOptions[0].textContent.toLowerCase()}. q = ${estimate.load} кН/м², k = ${numberFormat.format(estimate.factor)}.`;
      document.querySelector("#calc-total-load").textContent = `${numberFormat.format(estimate.totalLoad)} кН`;
      document.querySelector("#calc-capacity").textContent = `${numberFormat.format(estimate.capacity)} кН`;
      document.querySelector("#calc-division").textContent = `${numberFormat.format(estimate.loadCount)} шт. (округление вверх)`;
      metrics.hidden = false;

      link.searchParams.set("quantity", String(estimate.count));
      link.searchParams.set("calculation", `Демонстрационная оценка: ${parameters} Условное количество: ${estimate.count} шт. Прошу выполнить инженерный расчёт.`);
      request.href = link.href;
    }

    // Пересчитываем при изменении полей, отправке формы и сбросе.
    form.addEventListener("input", calculate);
    form.addEventListener("change", calculate);
    form.addEventListener("submit", event => {
      event.preventDefault();
      calculate();
      if (window.matchMedia("(max-width: 1020px)").matches) {
        document.querySelector(".calculator-result").scrollIntoView({ block: "start" });
      }
    });
    form.addEventListener("reset", () => queueMicrotask(calculate));
    calculate();
  }
}
