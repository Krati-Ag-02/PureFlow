const sharp = require('sharp');
const fs = require('fs');
const out = '/home/claude/pureflow-mobile/assets/products';
const NAVY = '#0B2545', TEAL = '#14B8A6';

const bg = (a, b) => `
<defs>
 <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
 <linearGradient id="sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
 <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5EEAD4"/><stop offset="1" stop-color="#0EA5A4"/></linearGradient>
</defs>
<rect width="800" height="800" fill="url(#bg)"/>
<circle cx="640" cy="150" r="190" fill="#fff" opacity=".35"/>
<circle cx="130" cy="680" r="140" fill="#fff" opacity=".25"/>
<ellipse cx="400" cy="705" rx="220" ry="24" fill="#0B2545" opacity=".14"/>`;

const panel = (x, y, c) => `<rect x="${x}" y="${y}" width="120" height="46" rx="12" fill="#06182E"/><circle cx="${x+26}" cy="${y+23}" r="8" fill="${c}"/><rect x="${x+46}" y="${y+16}" width="56" height="6" rx="3" fill="#fff" opacity=".8"/><rect x="${x+46}" y="${y+27}" width="36" height="5" rx="2.5" fill="#fff" opacity=".4"/>`;
const body = (x, y, w, h, c, r = 36) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#sh)"/>`;

const wallRO = (c, acc, uv) => `
 ${body(250, 130, 300, 520, c, 48)}
 <rect x="285" y="170" width="230" height="250" rx="28" fill="#fff" opacity=".18"/>
 <rect x="305" y="190" width="190" height="210" rx="22" fill="#06182E" opacity=".35"/>
 <rect x="325" y="215" width="150" height="14" rx="7" fill="${acc}"/>
 <rect x="325" y="245" width="110" height="10" rx="5" fill="#fff" opacity=".5"/>
 ${uv ? `<rect x="338" y="285" width="124" height="86" rx="14" fill="${acc}" opacity=".25"/><rect x="352" y="318" width="96" height="20" rx="10" fill="${acc}"/><rect x="362" y="322" width="76" height="6" rx="3" fill="#fff" opacity=".7"/>` : `<circle cx="400" cy="330" r="42" fill="${acc}" opacity=".25"/><path d="M400 298c18 22 28 36 28 50a28 28 0 0 1-56 0c0-14 10-28 28-50z" fill="${acc}"/>`}
 ${panel(340, 440, acc)}
 <rect x="372" y="520" width="56" height="14" rx="7" fill="#06182E" opacity=".3"/>
 <rect x="385" y="650" width="30" height="40" rx="8" fill="#06182E" opacity=".5"/>
 <path d="M400 690v26" stroke="url(#water)" stroke-width="10" stroke-linecap="round"/>`;

const underSink = (c, acc, tank) => `
 ${body(190, 330, 220, 320, c, 40)}
 ${body(430, 300, 120, 350, '#E6EEF5', 60)}
 <rect x="215" y="360" width="170" height="40" rx="14" fill="#06182E" opacity=".35"/>
 <rect x="232" y="373" width="90" height="12" rx="6" fill="${acc}"/>
 ${panel(215, 560, acc)}
 ${tank ? body(570, 250, 110, 400, NAVY, 52) + `<circle cx="625" cy="320" r="18" fill="${acc}"/>` : ''}
 <path d="M300 330v-90h-80" stroke="${NAVY}" stroke-width="14" fill="none" stroke-linecap="round"/>
 <path d="M490 300v-70h-60" stroke="${acc}" stroke-width="14" fill="none" stroke-linecap="round"/>`;

const countertop = (c, acc, big) => `
 ${body(big ? 230 : 270, big ? 110 : 190, big ? 340 : 260, big ? 560 : 480, c, 44)}
 <rect x="${big?260:300}" y="${big?140:220}" width="${big?280:200}" height="${big?150:120}" rx="24" fill="#06182E" opacity=".3"/>
 <rect x="${big?285:325}" y="${big?170:250}" width="${big?150:110}" height="12" rx="6" fill="${acc}"/>
 <circle cx="${big?500:470}" cy="${big?200:270}" r="14" fill="#FB7185"/>
 <circle cx="${big?500:470}" cy="${big?240:305}" r="14" fill="#38BDF8"/>
 <rect x="${big?330:350}" y="${big?380:350}" width="${big?140:100}" height="70" rx="12" fill="#06182E" opacity=".45"/>
 <rect x="${big?345:365}" y="${big?450:420}" width="${big?110:70}" height="12" rx="6" fill="${acc}"/>
 <rect x="${big?310:330}" y="${big?560:520}" width="${big?180:140}" height="80" rx="14" fill="#06182E" opacity=".18"/>
 <path d="M${big?400:400} ${big?462:432}v${big?60:50}" stroke="url(#water)" stroke-width="9" stroke-linecap="round"/>`;

const uvUnit = (c, acc, wall) => `
 ${body(wall?270:230, wall?150:300, wall?260:340, wall?480:180, c, 40)}
 <rect x="${wall?310:262}" y="${wall?200:340}" width="${wall?180:276}" height="${wall?40:50}" rx="25" fill="${acc}"/>
 <rect x="${wall?322:278}" y="${wall?212:352}" width="${wall?156:244}" height="10" rx="5" fill="#fff" opacity=".7"/>
 ${wall ? `<rect x="310" y="270" width="180" height="40" rx="20" fill="${acc}" opacity=".6"/><rect x="310" y="340" width="180" height="40" rx="20" fill="${acc}" opacity=".35"/>` : ''}
 ${panel(wall?340:340, wall?470:490, acc)}
 <circle cx="${wall?400:400}" cy="${wall?560:420}" r="${wall?24:0}" fill="${acc}" opacity=".5"/>`;

const gravity = (c, acc, tall) => `
 ${body(260, 90, 280, tall?260:220, '#E6F7F5', 40)}
 <rect x="285" y="125" width="230" height="${tall?170:130}" rx="26" fill="${acc}" opacity=".35"/>
 <rect x="285" y="${tall?235:195}" width="230" height="${tall?60:60}" rx="20" fill="${acc}" opacity=".6"/>
 <rect x="360" y="70" width="80" height="34" rx="12" fill="${c}"/>
 ${body(250, tall?370:330, 300, tall?250:290, c, 44)}
 <circle cx="400" cy="${tall?455:420}" r="34" fill="#fff" opacity=".2"/>
 <path d="M400 ${tall?432:398}c14 18 22 28 22 38a22 22 0 0 1-44 0c0-10 8-20 22-38z" fill="${acc}"/>
 <rect x="378" y="${tall?580:560}" width="44" height="30" rx="8" fill="#06182E" opacity=".5"/>`;

const commercial = (c, acc, n) => `
 ${body(150, 200, 500, 450, c, 28)}
 <rect x="185" y="235" width="250" height="150" rx="16" fill="#06182E" opacity=".4"/>
 <rect x="205" y="258" width="150" height="14" rx="7" fill="${acc}"/>
 <rect x="205" y="290" width="200" height="8" rx="4" fill="#fff" opacity=".4"/>
 <rect x="205" y="312" width="120" height="8" rx="4" fill="#fff" opacity=".4"/>
 ${[0,1,2].slice(0,n).map(i => `<rect x="${470+i*55}" y="235" width="40" height="${n===3?260:190}" rx="20" fill="${acc}" opacity="${.9-i*.2}"/>`).join('')}
 <circle cx="230" cy="470" r="38" fill="#06182E" opacity=".45"/><circle cx="230" cy="470" r="22" fill="${acc}"/>
 <circle cx="330" cy="470" r="38" fill="#06182E" opacity=".45"/><circle cx="330" cy="470" r="22" fill="#fff" opacity=".7"/>
 <rect x="190" y="545" width="420" height="22" rx="11" fill="#06182E" opacity=".25"/>
 <rect x="200" y="650" width="30" height="40" rx="6" fill="#06182E"/><rect x="570" y="650" width="30" height="40" rx="6" fill="#06182E"/>`;

const cartridge = (cols) => cols.map((col, i) => {
  const x = cols.length === 1 ? 335 : 215 + i * 150;
  return `<rect x="${x}" y="190" width="130" height="430" rx="26" fill="${col}"/><rect x="${x}" y="190" width="130" height="430" rx="26" fill="url(#sh)"/>
  <rect x="${x+25}" y="150" width="80" height="50" rx="12" fill="#06182E"/>
  <rect x="${x+14}" y="300" width="102" height="150" rx="12" fill="#fff" opacity=".9"/>
  <rect x="${x+26}" y="322" width="78" height="10" rx="5" fill="${NAVY}"/><rect x="${x+26}" y="346" width="52" height="8" rx="4" fill="${TEAL}"/><rect x="${x+26}" y="370" width="64" height="8" rx="4" fill="#94A3B8"/>`;
}).join('');

const membrane = () => `
 <rect x="170" y="330" width="460" height="150" rx="75" fill="#E6EEF5"/><rect x="170" y="330" width="460" height="150" rx="75" fill="url(#sh)"/>
 <rect x="150" y="355" width="60" height="100" rx="18" fill="${NAVY}"/><rect x="590" y="355" width="60" height="100" rx="18" fill="${NAVY}"/>
 <rect x="250" y="365" width="300" height="80" rx="40" fill="${TEAL}" opacity=".85"/>
 ${[0,1,2,3,4,5].map(i=>`<rect x="${275+i*42}" y="378" width="12" height="54" rx="6" fill="#fff" opacity=".55"/>`).join('')}`;

const tds = () => `
 ${body(300, 150, 200, 500, NAVY, 56)}
 <rect x="325" y="190" width="150" height="130" rx="20" fill="#CFFAF4"/>
 <text x="400" y="278" font-family="Arial" font-weight="700" font-size="64" text-anchor="middle" fill="${NAVY}">42</text>
 <text x="400" y="304" font-family="Arial" font-size="18" text-anchor="middle" fill="#0F766E">ppm</text>
 <circle cx="400" cy="420" r="38" fill="${TEAL}"/><circle cx="400" cy="420" r="18" fill="#06182E" opacity=".4"/>
 <rect x="360" y="500" width="80" height="12" rx="6" fill="#fff" opacity=".4"/>
 <rect x="385" y="650" width="30" height="46" rx="10" fill="#94A3B8"/>`;

const faucet = () => `
 <rect x="330" y="470" width="140" height="190" rx="30" fill="#E6EEF5"/><rect x="330" y="470" width="140" height="190" rx="30" fill="url(#sh)"/>
 <path d="M400 480V260a110 110 0 0 1 220 0v70" stroke="${NAVY}" stroke-width="56" fill="none" stroke-linecap="round"/>
 <path d="M400 480V260a110 110 0 0 1 220 0v70" stroke="#fff" stroke-opacity=".25" stroke-width="14" fill="none" stroke-linecap="round" transform="translate(-10 -8)"/>
 <rect x="590" y="320" width="60" height="38" rx="14" fill="#06182E"/>
 <path d="M620 365v70" stroke="url(#water)" stroke-width="10" stroke-linecap="round"/>
 <circle cx="400" cy="560" r="26" fill="${TEAL}"/>`;

const items = [
 ['p01', ['#E8F1FA','#CFE3F5'], wallRO(NAVY, TEAL, false)],
 ['p02', ['#E6F7F5','#CDEEEA'], wallRO('#F4F8FB', TEAL, false)],
 ['p03', ['#EEF1F5','#D9DEE6'], wallRO('#2B3A4F', '#5EEAD4', false)],
 ['p04', ['#E8F1FA','#D6E9F7'], wallRO('#0F5C63', '#99F6E4', true)],
 ['p05', ['#EEF3F7','#DCE6EE'], underSink('#F4F8FB', TEAL, false)],
 ['p06', ['#E6F7F5','#D3F0EC'], underSink('#1F4E79', '#5EEAD4', true)],
 ['p07', ['#E8F1FA','#CFE3F5'], countertop(NAVY, TEAL, true)],
 ['p08', ['#EEF3F7','#DDE7EF'], countertop('#F4F8FB', '#0EA5A4', false)],
 ['p09', ['#E6F7F5','#CDEEEA'], uvUnit('#F4F8FB', '#14B8A6', true)],
 ['p10', ['#EEF1F5','#DAE0E8'], uvUnit(NAVY, '#5EEAD4', false)],
 ['p11', ['#E6F7F5','#D5F1ED'], gravity('#0F5C63', TEAL, false)],
 ['p12', ['#E8F1FA','#D3E5F5'], gravity(NAVY, '#5EEAD4', true)],
 ['p13', ['#EEF1F5','#D9DFE7'], commercial('#E6EEF5', TEAL, 1)],
 ['p14', ['#E8F1FA','#CFE3F5'], commercial('#1F4E79', '#5EEAD4', 2)],
 ['p15', ['#E6F7F5','#CDEEEA'], commercial(NAVY, '#99F6E4', 3)],
 ['p16', ['#EEF3F7','#DCE6EE'], cartridge(['#E6EEF5'])],
 ['p17', ['#E6F7F5','#D3F0EC'], membrane()],
 ['p18', ['#E8F1FA','#D3E5F5'], cartridge(['#E6EEF5', '#2B3A4F', TEAL])],
 ['p19', ['#E6F7F5','#CDEEEA'], tds()],
 ['p20', ['#EEF1F5','#DAE0E8'], faucet()],
];

(async () => {
  for (const [id, [a, b], art] of items) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">${bg(a, b)}${art}</svg>`;
    fs.writeFileSync(`/home/claude/tools/${id}.svg`, svg);
    await sharp(Buffer.from(svg)).resize(640, 640).png({ compressionLevel: 9, palette: true }).toFile(`${out}/${id}.png`);
  }
  console.log('done', fs.readdirSync(out).length);
})();
