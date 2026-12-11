// M8: shared constants moved out of component files (fast-refresh rule).
export const formatInsightValue = (value, format, unit) => {  const formattedValue =
    format === "integer"
      ? value.toLocaleString()
      : value.toLocaleString(undefined, { maximumFractionDigits: 2 });

  return unit ? `${formattedValue} ${unit}` : formattedValue;
};
