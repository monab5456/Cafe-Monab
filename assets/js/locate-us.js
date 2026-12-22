// Open a map without supplying a place, coordinates, a query, or directions.
(() => {
  const userAgent = navigator.userAgent;
  const appleDevice = /iPad|iPhone|iPod|Macintosh/i.test(userAgent);
  // HTTPS also works without an installed map app; no location is preselected.
  const mapsUrl = appleDevice ? 'https://maps.apple.com/' : 'https://www.google.com/maps';
  document.querySelectorAll('[data-locate-us]').forEach(link => { link.href = mapsUrl; });
})();
