const fs = require('fs');
const path = require('path');
const files = [
  'src/pages/DashboardSiswa.jsx',
  'src/pages/DashboardGuru.jsx',
];
for (const f of files) {
  const s = fs.readFileSync(path.join(__dirname, f), 'utf8');
  const set = new Set();
  const re = /className=(?:\{?[`'"])([^`'"]+)/g;
  let m;
  while ((m = re.exec(s))) {
    m[1].split(/\s+|\$\{/).forEach((t) => {
      t = t.trim();
      if (t && !t.includes('?') && !t.includes(':') && !t.includes('(') && !t.includes('}')) set.add(t);
    });
  }
  console.log('=== ' + f);
  console.log([...set].sort().join(' '));
  console.log('');
}
