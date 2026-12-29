const compare = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

// The body of "## <version>" in the changelog, or null.
export function notesFor(changelog, version) {
  const lines = changelog.split('\n');
  const start = lines.indexOf(`## ${version}`);
  if (start < 0) return null;
  const length = lines.slice(start + 1).findIndex((line) => line.startsWith('## '));
  return lines.slice(start + 1, length < 0 ? undefined : start + 1 + length).join('\n').trim() || null;
}

export function checkRelease({ manifest, pkg, changelog, tags }) {
  const problems = [];
  if (!/^\d+\.\d+\.\d+$/.test(manifest)) problems.push(`"${manifest}" is not a x.y.z version`);
  if (manifest !== pkg) problems.push(`manifest.json says ${manifest}, package.json says ${pkg}`);
  if (!notesFor(changelog, manifest)) problems.push(`CHANGELOG.md has no "## ${manifest}" section`);
  const released = tags.filter((tag) => /^v\d+\.\d+\.\d+$/.test(tag)).map((tag) => tag.slice(1));
  const latest = released.sort(compare).at(-1);
  if (latest && compare(manifest, latest) <= 0) problems.push(`${manifest} must be newer than ${latest}, already released`);
  return problems;
}
