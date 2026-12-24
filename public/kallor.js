// Var kartor, väder och fakta kommer ifrån. Visas under Källor på kartan och på sidan Om Flyt.
{ const a = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
window.KALLOR = [
  ['Karta, vatten, namn, hus, vägar, hinder, uthyrare och parkeringar', `${a('https://www.openstreetmap.org/copyright', '© OpenStreetMap')} och alla som bidrar till kartan (ODbL). Kartplattor från ${a('https://openfreemap.org', 'OpenFreeMap')}, ${a('https://openmaptiles.org/', '© OpenMapTiles')}. Landsfil från Geofabrik.`],
  ['Satellitbild', `Powered by ${a('https://www.esri.com', 'Esri')}. Bilder: Esri, Maxar, Earthstar Geographics, Lantmäteriet med flera och GIS User Community.`],
  ['Terrängkarta', `Kartdata: © OpenStreetMap-bidragare, SRTM. Kartstil: © ${a('https://opentopomap.org', 'OpenTopoMap')} (CC BY-SA).`],
  ['Skyddad natur', `${a('https://www.naturvardsverket.se', 'Naturvårdsverket')}, Naturvårdsregistret (CC0).`],
  ['Väder och havets temperatur', `${a('https://open-meteo.com/', 'Open-Meteo.com')} (CC BY 4.0).`],
  ['Eldningsförbud', `${a('https://www.mcf.se', 'Myndigheten för civilt försvar')}, tjänsten Brandrisk Ute.`],
  ['Höjddata', `${a('https://github.com/tilezen/joerd/blob/master/docs/attribution.md', 'Terrain Tiles')}. Producerat med Copernicus-data och information finansierad av EU (EU-DEM). © Kartverket. © Environment Agency copyright and/or database right 2015, all rights reserved. SRTM och GMTED2010: U.S. Geological Survey.`],
  ['Landsgränser', 'Natural Earth.'], ['Sjöfakta', 'Wikidata (CC0) och Wikipedia.'], ['Typsnitt', 'Overpass (SIL Open Font License).']]; }
