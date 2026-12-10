/**
 * 姓名：何良辰 | 学号：24001010908 | 时间：2026-12-10 | 大模型：GPT-6
 */
function he_check(he_condition, he_message, he_status = 400) {
  if (!he_condition) throw Object.assign(new Error(he_message), { he_status });
}

function he_integer(he_value, he_name, he_min = 1) {
  const he_number = typeof he_value === 'string' && /^-?\d+$/.test(he_value) ? Number(he_value) : he_value;
  he_check(Number.isSafeInteger(he_number) && he_number >= he_min, `${he_name} 必须是大于等于 ${he_min} 的整数`);
  return he_number;
}

function he_flag(he_value, he_name) {
  he_check([0, 1, true, false].includes(he_value), `${he_name} 必须为 0 或 1`);
  return Number(he_value);
}

function he_text(he_value, he_name, he_allowEmpty = false) {
  he_check(typeof he_value === 'string' && (he_allowEmpty || he_value.trim()), `${he_name} 格式错误`);
  return he_value.trim();
}

function he_choice(he_value, he_options, he_name) {
  he_check(he_options.includes(he_value), `${he_name} 可选值为 ${he_options.join('、')}`);
  return he_value;
}

module.exports = { he_check, he_integer, he_flag, he_text, he_choice };
