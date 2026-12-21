const assert = require("node:assert/strict");
const test = require("node:test");
const { calculateDemoPileCount } = require("../site/assets/pile-calculator.js");

const example = { area: 60, building: "frame", soil: "sand", length: 3, size: 200 };
const count = (changes = {}) => calculateDemoPileCount({ ...example, ...changes }).count;

test("Демонстрационный пример: 60 м², каркасный дом, песок, 3 м, 200 мм", () => {
  const result = calculateDemoPileCount(example);
  assert.equal(result.totalLoad, 480);
  assert.equal(result.capacity, 40);
  assert.equal(result.count, 12);
  assert.equal(count({ area: 60.1 }), 13);
});

test("Площадь, тип строения, грунт, длина и размер меняют демонстрационный результат", () => {
  assert.equal(count({ area: 120 }), 24);
  assert.equal(count({ building: "cabin" }), 6);
  assert.equal(count({ soil: "clay" }), 15);
  assert.equal(count({ length: 6 }), 6);
  assert.equal(count({ size: 400 }), 6);
  assert.equal(count({ area: 1 }), 4);
});

test("Неподдерживаемый грунт, неизвестные параметры и некорректный ввод не дают числового результата", () => {
  for (const changes of [
    { soil: "unknown" }, { soil: "__proto__" }, { building: "unknown" },
    { area: 0 }, { area: Infinity }, { area: 60.01 },
    { length: 0 }, { length: 25 }, { size: 99 }, { size: 250.5 },
  ]) {
    assert.equal(calculateDemoPileCount({ ...example, ...changes }), null);
  }
});
