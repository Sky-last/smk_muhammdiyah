// Test importing modules to check for any runtime syntax or initialization errors
import('./src/data/assets.js').then(() => {
  console.log('assets.js OK');
  return import('./src/data/schoolData.js');
}).then(() => {
  console.log('schoolData.js OK');
  return import('./src/context/ContentContext.jsx');
}).then(() => {
  console.log('ContentContext.jsx OK');
}).catch((err) => {
  console.error('ERROR DETECTED:', err);
});
