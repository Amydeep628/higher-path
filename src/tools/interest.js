// Soft interest tracking. Tool results are kept on this device until the student submits a profile,
// then sent with the lead. After that, each new result is sent straight away.
const prefix = 'higher-path-interest:';
const empty = () => ({ results: {}, viewed: [], shortlist: [], prefill: {} });

export function readInterest(school) {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(prefix + school) || 'null') };
  } catch {
    return empty();
  }
}

function write(school, data) {
  try {
    localStorage.setItem(prefix + school, JSON.stringify(data));
  } catch {
    // Storage may be disabled. Results still reach the lead if the student submits in this visit.
  }
}

export function updateInterest(school, change) {
  const data = readInterest(school);
  change(data);
  write(school, data);
  return data;
}

// Signals in the shape the API accepts.
export function pendingSignals(school) {
  const data = readInterest(school);
  const signals = Object.entries(data.results).map(([tool, result]) => ({ tool, summary: result.summary }));
  if (data.viewed.length || data.shortlist.length) {
    signals.push({ tool: 'explorer', summary: {
      note: `Viewed ${data.viewed.join(', ') || 'none'}; shortlisted ${data.shortlist.join(', ') || 'none'}`,
      viewed: data.viewed.slice(0, 12), shortlist: data.shortlist.slice(0, 12)
    } });
  }
  return signals.slice(0, 20);
}
