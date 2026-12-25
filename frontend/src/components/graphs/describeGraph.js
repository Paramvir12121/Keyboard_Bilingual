/** The graph in one sentence, for people who can't see it. */
export const describeGraph = (name, values, unit, goal) => {
  if (!values.length) return `Graph of your ${name}. There are no results yet.`;
  const results = values.length === 1 ? 'result' : `last ${values.length} results`;
  return `Graph of your ${name} in your ${results}. Lowest: ${Math.min(...values)}${unit}, `
    + `highest: ${Math.max(...values)}${unit}, latest: ${values.at(-1)}${unit}. Your goal is ${goal}${unit}.`;
};
